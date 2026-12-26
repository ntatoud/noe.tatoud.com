import type { Pose } from '@/game/camera'
import { blend } from '@/game/camera'
import { blendDials, type Dials, WHOLE } from '@/game/dials'
import { isCalm } from '@/game/effects'
import type { Direction, Game } from '@/game/game'
import { OVERVIEW, STATIONS } from '@/game/room'

type Scene = Partial<Dials> & { at: string; look?: string }

// The camera goes from one to the other while the section is read.
type View = readonly [from: Pose, to: Pose]

const around = (pose: Pose, angle: number): View => [
  { ...pose, yaw: pose.yaw - angle },
  { ...pose, yaw: pose.yaw + angle },
]

// Over the textures, once they are unrolled.
const SHEET: Pose = {
  x: -250,
  y: 40,
  z: 0,
  yaw: 90,
  pitch: 58,
  span: 250,
  fov: 34,
}

const VIEWS: Readonly<Record<string, View | undefined>> = {
  room: around(OVERVIEW, 14),
  sheet: [SHEET, { ...SHEET, x: 420 }],
}

function viewOf(look: string): View {
  const station = STATIONS[look]
  return VIEWS[look] ?? around(station?.pose ?? OVERVIEW, 7)
}

// Down what shows of the text: the scene of a section begins when its heading is at the first, and is complete at the second.
const BEGIN = 0.92
const COMPLETE = 0.45

const ease = (t: number) => t * t * (3 - 2 * t)

const clamp = (value: number) => Math.min(1, Math.max(0, value))

// The room follows the thumb: everything here is worked out from where the headings are, both ways.
export function openScenes(
  text: HTMLElement,
  scroller: Element,
  game: Game,
  isDark: () => boolean,
) {
  const scenes = (JSON.parse(text.dataset.scenes ?? '[]') as Scene[]).flatMap(
    ({ at, look = 'room', ...dials }) => {
      const heading = document.getElementById(at)
      return heading
        ? [{ heading, look, dials: { ...WHOLE, ...dials } as Dials }]
        : []
    },
  )

  // How far the thumb is from the start of the text, where each scene begins and where it is complete.
  function measure() {
    const { top, height } = scroller.getBoundingClientRect()
    const done = scroller.scrollTop / height
    const most = scroller.scrollHeight / height - 1
    const marks = scenes.map(({ heading }) => {
      const place = (heading.getBoundingClientRect().top - top) / height + done
      // A heading may show from the start, or never climb that high.
      const complete = Math.min(most, Math.max(0.25, place - COMPLETE))
      return {
        begin: Math.min(complete - 0.2, Math.max(0, place - BEGIN)),
        complete,
      }
    })
    return { done, most, marks }
  }

  function follow() {
    const { done, most, marks } = measure()
    const look = ([from, to]: View, start: number, end = most) =>
      blend(
        from,
        to,
        isCalm() ? 0.5 : clamp((done - start) / (end - start || 1)),
      )
    let direction: Direction = {
      pose: look([OVERVIEW, viewOf('room')[1]], 0, marks[0]?.begin),
      dials: WHOLE,
      place: '/',
    }
    for (const [index, scene] of scenes.entries()) {
      const { begin, complete } = marks[index]
      const way = clamp((done - begin) / (complete - begin))
      const share = isCalm() ? Math.round(way) : ease(way)
      if (share === 0) break
      const pose = look(viewOf(scene.look), complete, marks[index + 1]?.begin)
      direction = {
        pose: blend(direction.pose, pose, share),
        dials: blendDials(direction.dials, scene.dials, share, isDark()),
        place: share > 0.5 ? scene.look : direction.place,
      }
    }
    game.direct(direction)
  }

  follow()
  return follow
}
