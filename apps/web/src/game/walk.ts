import type { Shape } from '@/lib/shape'

import { blend, type Pose } from './camera'
import { OVERVIEW } from './room'

type Stop = {
  // The Signs that hang there, the most important first.
  spots: readonly string[]
  tall: Pose
  side: Pose
}

const look = (
  [x, y, z]: readonly [x: number, y: number, z: number],
  yaw: number,
  pitch: number,
  span: number,
  fov: number,
): Pose => ({ x, y, z, yaw, pitch, span, fov })

// Along the walls, from left to right, seen from inside the room.
const STOPS: readonly Stop[] = [
  {
    spots: ['/talks', '/experiences', '/games'],
    tall: look([20, 160, 60], 12, 14, 126, 45),
    side: look([20, 152, 66], 14, 13, 150, 40),
  },
  {
    spots: ['/blog'],
    tall: look([16, 60, 60], 27, 14, 122, 45),
    side: look([16, 72, 58], 24, 13, 142, 40),
  },
  {
    spots: ['/blog', '/projects', 'radio', '/talks', '/contact'],
    tall: look([88, 84, 46], 45, 25, 196, 52),
    side: look([100, 86, 50], 45, 24, 186, 40),
  },
  {
    spots: ['/projects', '/styleguide'],
    tall: look([86, 16, 62], 68, 14, 124, 45),
    side: look([88, 16, 72], 66, 13, 160, 40),
  },
  {
    spots: ['/contact', '/sky', 'radio'],
    tall: look([194, 6, 56], 84, 13, 126, 45),
    side: look([184, 6, 56], 80, 12, 142, 40),
  },
]

const START = 2

const LAST = STOPS.length - 1

const spotsOf = (stops: readonly Stop[]) => [
  ...new Set(stops.flatMap(({ spots }) => spots)),
]

// On a large screen they all hang at once.
export const ALL_SPOTS = spotsOf(STOPS)

// In the order of the walls, for a swipe from one page to the next.
export const PAGES_ON_THE_WAY = spotsOf(
  STOPS.filter((_, index) => index !== START),
).filter((spot) => spot !== 'radio' && spot !== '/styleguide')

const clamp = (stop: number) => Math.min(LAST, Math.max(0, stop))

// How much of the way to the next stop a drag has to cover to go there.
const ENOUGH = 0.16

const ease = (t: number) => t * t * (3 - 2 * t)

// Where the visitor stands on the home page, from one stop to the next.
export function createWalk() {
  let stop = START
  // How far a finger has pulled away from it, in stops.
  let pull = 0

  const poseOf = (index: number, shape: Shape) => {
    if (shape === 'wide' && index === START) return OVERVIEW
    return STOPS[index][shape === 'tall' ? 'tall' : 'side']
  }

  const go = (next: number) => {
    const before = stop
    stop = clamp(next)
    pull = 0
    return stop !== before
  }

  return {
    stop: () => stop,
    spots: () => STOPS[stop].spots,
    // Which of the two buttons lead nowhere.
    ends: () => ({ 'walk-back': stop === 0, 'walk-on': stop === LAST }),
    pull(share: number) {
      pull += share
    },
    // Answers whether it leads somewhere else.
    release: () =>
      go(
        stop +
          (Math.abs(pull) < ENOUGH
            ? 0
            : Math.ceil(Math.abs(pull) - ENOUGH) * Math.sign(pull)),
      ),
    by: (steps: number) => go(stop + steps),
    // The stop whose first Signs are the closest to being about this one.
    to(spot: string) {
      const rank = (index: number) => {
        const found = STOPS[index].spots.indexOf(spot)
        return found < 0 || index === START ? Infinity : found
      }
      const [best] = STOPS.map((_, index) => index).sort(
        (a, b) => rank(a) - rank(b),
      )
      return rank(best) < Infinity && go(best)
    },
    reset: () => go(START),
    pose(shape: Shape): Pose {
      const next = stop + Math.sign(pull)
      // Past the first and the last place, the room only gives a little.
      const isEnd = next !== clamp(next)
      const here = poseOf(stop, shape)
      if (isEnd) return { ...here, yaw: here.yaw + pull * 14 }
      return blend(here, poseOf(next, shape), ease(Math.min(1, Math.abs(pull))))
    },
  }
}
