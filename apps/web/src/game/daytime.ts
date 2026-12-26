import { type createAnimator, isCalm } from './effects'
import { clock, windowParts } from './furniture'
import { createLamps } from './lamps'
import { type Daylight, daylightAt, wayOf, WINDOW } from './light'
import { createPacer } from './pace'
import type { Vector } from './parts'
import type { Veil } from './renderer'
import type { Season } from './seasons/season'
import type { Stage } from './stage'

// How long a day takes when the visitor lets one go by, and the sun to come up on arrival.
const LAPSE = 9000
const SUNRISE = 1900

const FADE = 0.6

const SWITCHED = ['lamp', 'desk-lamp', 'screen', 'tv-picture']

const NO_VEIL: Veil = [0, 0, 0, 0]

const ease = (t: number) => t * t * (3 - 2 * t)

const hourOf = (date: Date) => date.getHours() + date.getMinutes() / 60

const between = (low: number, high: number) =>
  low + Math.random() * (high - low)

type Lighting = {
  dark: number
  daylight: Daylight
  lamps: readonly number[]
  levelOf: (id: string) => number | null
  veil: Veil
}

// What time it is in the room, and all the light that comes with it. The theme says whether it is night, the visitor's clock where the sun stands.
export function createDaytime(
  stage: Stage,
  { animate }: ReturnType<typeof createAnimator>,
  season: Season,
  isDark: () => boolean,
) {
  const lamps = createLamps(isDark())
  // In turns of the sun, then of the moon, while a day goes by.
  let ahead = 0
  let isPassing = false
  let rise = isCalm() ? 1 : 0
  let isNight = isDark()
  let dark = isNight ? 1 : 0
  let painted = -1
  // How dark a post wants it, whatever the visitor has chosen, and whether that is still to be seen.
  let held: number | null = null
  let isHeld = false

  const turns = () => wayOf(hourOf(new Date())) + ahead

  const daylight = () => daylightAt(turns() % 1, dark)

  // The hands of the clock, and the sun in the window.
  function tellTime() {
    const hour = hourOf(new Date()) + ahead * 12
    const minute = Math.floor(hour * (isPassing ? 6 : 60))
    if (minute === painted) return
    painted = minute
    stage.repaint('clock', clock(hour))
    stage.repaint('window', windowParts(season, turns() % 1))
  }

  // The page keeps its own sky: the other one is drawn over it.
  function veil(): Veil {
    if (!isPassing && !isHeld) return NO_VEIL
    const [r, g, b] = dark > 0.5 ? [0.04, 0.05, 0.14] : [0.56, 0.7, 0.92]
    const cover = Math.abs(dark - (isDark() ? 1 : 0)) * 0.94
    return [r * cover, g * cover, b * cover, cover]
  }

  return {
    toggleLamp: lamps.toggle,
    daylight,
    // 0 by day, 1 by night.
    dark: () => dark,

    hold(night: number | null) {
      held = night
      if (night !== null) isHeld = true
    },

    async open(report: (progress: number) => void) {
      const pace = createPacer()
      tellTime()
      await pace()
      await stage.lightUp(daylight().sun, report)
      void animate(SUNRISE, (t) => {
        rise = 1 - (1 - t) ** 3
      })
    },

    async passDay() {
      if (isPassing || isCalm()) return
      isPassing = true
      await animate(LAPSE, (t) => {
        ahead = ease(t) * 2
      })
      ahead = 0
      isPassing = false
    },

    // Answers whether the light is changing.
    update(seconds: number) {
      tellTime()
      const isOther = Math.floor(turns()) % 2 === 1
      const isWanted = held === null ? isDark() !== isOther : held > 0.5
      if (isNight !== isWanted) {
        isNight = !isNight
        lamps.nightfall(isNight)
      }
      const isSwitching = lamps.update(seconds)
      const target = held ?? (isNight ? 1 : 0)
      if (dark === target) {
        isHeld = held !== null
        return isSwitching
      }
      const step = isCalm() ? 1 : seconds / FADE
      dark =
        dark < target
          ? Math.min(target, dark + step)
          : Math.max(target, dark - step)
      return true
    },

    beat(count: number, isRadioPlaying: boolean) {
      lamps.beat(count)
      lamps.set('radio', isRadioPlaying)
    },

    // Somewhere on the way of the light, from the window to the floor.
    sunlit(): Vector {
      const [across, , up] = daylight().sun
      const [x, z] = [
        between(WINDOW.x0, WINDOW.x1),
        between(WINDOW.z0, WINDOW.z1),
      ]
      const y = between(12, z / up - 4)
      return [x - across * y, y, z - up * y]
    },

    lighting(): Lighting {
      stage.follow(daylight().sun)
      return {
        dark,
        daylight: daylightAt((turns() % 1) * rise, dark),
        lamps: lamps.powers(dark),
        levelOf: (id) => (SWITCHED.includes(id) ? lamps.level(id) : null),
        veil: veil(),
      }
    },
  }
}
