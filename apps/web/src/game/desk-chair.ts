import { INK, shade } from './paint'
import { ball, box, drum, type Part, slab, tilted, X, Z } from './parts'

const FRAME = INK.mist
const JOINT = INK.silver
const MESH = 0x474268

const weave = (_: number, u: number, v: number) =>
  (u + v) % 2 ? MESH : shade(MESH, 1.12)

const cushion = (_: number, u: number, v: number) =>
  u % 4 === 0 || v % 4 === 0 ? shade(MESH, 0.92) : MESH

type Corner = readonly [x: number, z: number]

// Half of an outline, from its foot to its top, and the same on the other side.
const mirrored = (half: readonly Corner[]): Corner[] => [
  ...half,
  ...half.map(([x, z]) => [-x, z] as const).reverse(),
]

// A mesh stretched in a frame that shows all around it.
const stretched = (
  half: readonly Corner[],
  inner: readonly Corner[],
  y: number,
): Part[] => [
  slab(mirrored(half), y, 2, FRAME),
  slab(mirrored(inner), y - 0.6, 3.2, weave),
]

const wheels = (): Part[] =>
  [...Array(5).keys()].flatMap((index) =>
    [
      box(1, -1.3, 3.6, 13, 2.6, 2.4, FRAME),
      ball(13, 0, 2, 2.4, 2, 2, INK.soot),
    ].map((part) => tilted(part, Z, index * 72 + 18)),
  )

const backrest = (): Part[] =>
  [
    box(-2, 13.6, 20, 4, 2.4, 44, JOINT),
    ...stretched(
      [
        [8, 28],
        [11, 30],
        [11, 36],
        [9, 38],
      ],
      [
        [7, 29.5],
        [9.5, 31],
        [9.5, 35.4],
        [8, 36.5],
      ],
      11,
    ),
    ...stretched(
      [
        [9, 39.5],
        [12, 43],
        [13.5, 53],
        [11, 59],
        [7, 61],
      ],
      [
        [8, 41.5],
        [10.4, 44],
        [11.6, 52.6],
        [9.6, 57.4],
        [6.4, 59],
      ],
      11.4,
    ),
    ...stretched(
      [
        [6, 63],
        [9, 65],
        [9, 68.5],
        [7, 70.5],
      ],
      [
        [5.4, 64.4],
        [7.6, 65.8],
        [7.6, 67.9],
        [6.2, 69.1],
      ],
      10,
    ),
  ].map((part) => tilted(part, X, -7, [0, 12, 26]))

const armrest = (side: number): Part[] => [
  box(side * 14 - 1, 0, 22, 2, 4, 13, FRAME),
  box(Math.min(side * 8, side * 15), 0.5, 21, 7, 3, 2, JOINT),
  box(side * 14 - 2.5, -8, 35, 5, 16, 2.4, INK.soot),
]

// Swivelled away from the desk, for the camera to see more than its back.
export const deskChair = (): Part[] =>
  [
    ...wheels(),
    drum(0, 0, 3, 3.4, 2.8, 4, FRAME),
    drum(0, 0, 7, 1.5, 1.5, 7, INK.soot),
    drum(0, 0, 13, 2.3, 2.3, 7, JOINT),
    box(-6, -6, 19.5, 12, 20, 3, INK.soot),
    box(-13, -11, 22.5, 26, 23, 4.5, cushion),
    box(-12, -13.5, 22, 24, 2.5, 4, cushion),
    ...armrest(-1),
    ...armrest(1),
    ...backrest(),
  ].map((part) => tilted(part, Z, 72))
