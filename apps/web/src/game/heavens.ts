import type { Star } from '@ntatoud/sky/star'

import type { Shape } from '@/lib/shape'

import type { Lens, Pose, Rect } from './camera'
import { isCalm } from './effects'
import { skyArea } from './free-area'
import type { Vector } from './parts'
import type { Falling, Mark, SkyView } from './sky'
import { ROOM } from './space'
import type { Stage } from './stage'

// How long a star takes to come down, in seconds.
const FALL = 1.7

// How far from a star a finger still means it, in pixels of the page. Birds do not stay in their place.
const NIGHT_REACH = 16
const DAY_REACH = 30

// How far away the dog looks when a star falls.
const AFAR = 700

const CORNERS = [0, ROOM.x].flatMap((x) =>
  [0, ROOM.y].flatMap((y) => [0, ROOM.z].map((z): Vector => [x, y, z])),
)

const middleOf = (values: readonly number[]) =>
  (Math.min(...values) + Math.max(...values)) / 2

const halfOf = (values: readonly number[]) =>
  (Math.max(...values) - Math.min(...values)) / 2

const isIn = (share: number) => share >= 0 && share <= 1

// The stars of the visitors, and how the sky is stretched over what the room leaves of the screen.
export function createHeavens(stage: Stage, canvas: HTMLCanvasElement) {
  let stars: readonly Star[] = []
  let here: ReadonlySet<string> = new Set()
  let mark: Mark | null = null
  let falling: Falling[] = []
  let goal: Rect = { x: 0, y: 0, width: innerWidth, height: innerHeight }
  let area = goal

  function show() {
    const names = new Set(falling.map(({ star }) => star.name))
    const hung = stars.filter(({ name }) => !names.has(name))
    stage.fall(falling)
    return stage.hang(hung, here, mark)
  }

  const toPage = ({ x, y }: Pick<Star, 'x' | 'y'>) => ({
    x: area.x + x * area.width,
    y: area.y + y * area.height,
  })

  return {
    // Where the camera is going, and what covers the screen there.
    aim(shape: Shape, lens: Lens, isUpThere: boolean) {
      goal = skyArea(shape, lens, isUpThere)
    },

    // As much of the way as the camera goes in the same frame.
    follow(share: number) {
      const between = (from: number, to: number) => from + (to - from) * share
      area = {
        x: between(area.x, goal.x),
        y: between(area.y, goal.y),
        width: between(area.width, goal.width),
        height: between(area.height, goal.height),
      }
    },

    hang(next: readonly Star[], present: ReadonlySet<string>) {
      stars = next
      here = present
      return show()
    },

    mark(next: Mark | null) {
      mark = next
      void show()
    },

    // Answers the way to look at it, once it is there.
    drop(star: Star, lens: Lens): Vector {
      if (!isCalm()) falling.push({ star, share: 0 })
      void show()
      const { x, y } = toPage(star)
      const { from, along } = lens.rayAt(x, y)
      return from.map((value, axis) => value + along[axis] * AFAR) as Vector
    },

    // Answers whether a star is falling.
    update(seconds: number) {
      if (falling.length === 0) return false
      falling = falling
        .map(({ star, share }) => ({ star, share: share + seconds / FALL }))
        .filter(({ share }) => share < 1)
      if (falling.length === 0) void show()
      else stage.fall(falling)
      return true
    },

    // What a finger points at up there: a place, and the star that is already in it.
    at(point: { x: number; y: number }, dark: number) {
      const x = (point.x - area.x) / area.width
      const y = (point.y - area.y) / area.height
      if (!isIn(x) || !isIn(y)) return null
      const away = (star: Star) => {
        const at = toPage(star)
        return Math.hypot(at.x - point.x, at.y - point.y)
      }
      const closest = stars.reduce<Star | null>(
        (best, star) => (!best || away(star) < away(best) ? star : best),
        null,
      )
      const reach = dark > 0.5 ? NIGHT_REACH : DAY_REACH
      const star = closest && away(closest) < reach ? closest : null
      return { x, y, star }
    },

    // In pixels of the room. It sways a little as the camera turns, and always comes back.
    view(pose: Pose, lens: Lens, time: number, hasHole: boolean): SkyView {
      const scale = canvas.width / innerWidth
      const sway = hasHole ? Math.sin((pose.yaw - 45) / 57) * 16 : 0
      const corners = hasHole ? CORNERS.map(lens.toScreen) : []
      const [xs, ys] = [corners.map(({ x }) => x), corners.map(({ y }) => y)]
      return {
        rect: {
          x: area.x * scale - sway,
          y: area.y * scale,
          width: area.width * scale,
          height: area.height * scale,
        },
        hole: hasHole
          ? {
              x: middleOf(xs) * scale,
              y: middleOf(ys) * scale,
              width: halfOf(xs) * scale,
              height: halfOf(ys) * scale,
            }
          : null,
        time,
      }
    },
  }
}
