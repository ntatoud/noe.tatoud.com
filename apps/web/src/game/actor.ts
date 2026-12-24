import type { Part, Vector } from './parts'
import type { Ball, Mat4 } from './renderer'

export type Actor = {
  id: string
  parts: readonly Part[]
  x: number
  y: number
  z: number
  // Quarter turns.
  turn: number
  // Lets light through, as a lampshade does.
  sheer: boolean
  // For the outer walls: which way is out. They vanish when they stand in the way.
  outward: Vector | null
  hidden: boolean
  // Hangs in the air, and never quite still.
  floats: boolean
  fade: number
  // Passing offsets from the resting place, for jumps and slides.
  lift: number
  slide: Vector
  squash: number
  scale: number
  // Where it is and how it is turned, for a bone: it replaces all of the above.
  matrix: Mat4 | null
  // The shadow it throws, simpler than itself and in its own axes.
  casts: readonly Ball[] | null
}

type Place = Partial<
  Pick<
    Actor,
    | 'x'
    | 'y'
    | 'z'
    | 'turn'
    | 'outward'
    | 'sheer'
    | 'hidden'
    | 'floats'
    | 'matrix'
    | 'casts'
  >
>

export const fixture = (
  id: string,
  parts: readonly Part[],
  place: Place = {},
): Actor => ({
  id,
  parts,
  x: 0,
  y: 0,
  z: 0,
  turn: 0,
  sheer: false,
  outward: null,
  hidden: false,
  floats: false,
  fade: 1,
  lift: 0,
  slide: [0, 0, 0],
  squash: 1,
  scale: 1,
  matrix: null,
  casts: null,
  ...place,
})
