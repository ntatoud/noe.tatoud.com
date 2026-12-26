import { type Actor, fixture } from './actor'
import { byPlace, INK, type PlacePainter, shade } from './paint'
import {
  ball,
  drum,
  dual,
  glow,
  type Part,
  tilted,
  type Vector,
  X,
  Y,
} from './parts'
import { type Ball, STILL } from './renderer'
import type { Season } from './seasons/season'

export const COAT = {
  light: 0xe3eaf6,
  silver: 0xa3b1cf,
  slate: 0x5f6988,
  black: 0x32334c,
  tan: 0xcb9070,
  brow: 0xd99c7a,
  white: 0xf7f4fa,
  ear: 0xdba3b2,
  tongue: 0xf0879f,
}

type Oval = readonly [
  across: number,
  up: number,
  wide: number,
  tall: number,
  color: number,
]

// The first oval that covers a place gives its color.
const colorAt = (
  ovals: readonly Oval[],
  across: number,
  up: number,
  ground: number,
) =>
  ovals.find(
    ([a, b, wide, tall]) =>
      Math.hypot((across - a) / wide, (up - b) / tall) < 1,
  )?.[4] ?? ground

// Blue merle, seen from the side: black patches on silver.
const PATCHES: readonly Oval[] = [
  [-3.6, 11, 1.7, 1.6, COAT.light],
  [-7.6, 9.4, 3.6, 3.4, COAT.black],
  [0, 9.4, 3, 3.4, COAT.black],
  [-4, 5, 2.4, 1.9, COAT.black],
  [-10.6, 4.4, 1.7, 2, COAT.black],
  [2.4, 4.4, 1.2, 1.6, COAT.black],
  [-7, 2.6, 1.5, 1.2, COAT.black],
]

const merle: PlacePainter = (_, y, z) => colorAt(PATCHES, y, z, COAT.silver)

const both = (make: (side: number) => readonly Part[]) =>
  [-1, 1].flatMap((side) => make(side))

// Rounded hair, hanging from its root and pushed forward or aside.
const tuft = (
  root: Vector,
  length: number,
  [forward, aside]: readonly [forward: number, aside: number],
  color: number,
  thick = 1.6,
): Part => {
  const [x, y, z] = root
  const hair = ball(x, y, z - length / 2, thick, thick, length / 2, color)
  return tilted(tilted(hair, X, forward, root), Y, -aside, root)
}

// Two dark lines make three toes.
const paw =
  (middle: number, tip: number): PlacePainter =>
  (x, y) =>
    y > tip && Math.abs(Math.abs(x - middle) - 0.6) < 0.25
      ? shade(COAT.tan, 0.6)
      : COAT.tan

// Where the bones hang from the back, in its own axes: nose towards positive `y`, the floor at 0 when it lies.
export const NECK: Vector = [0, 5.5, 14.5]
export const TAIL: Vector = [0, -10.8, 6.4]

type Leg = {
  joint: Vector
  lengths: readonly [thigh: number, shin: number]
  // Whether it folds forwards or backwards.
  bend: 1 | -1
}

export const FRONT: Leg = { joint: [3.2, 4.4, 6], lengths: [5.4, 6], bend: -1 }
export const HIND: Leg = { joint: [3.9, -7.4, 6], lengths: [5.6, 5.8], bend: 1 }

const torso = (): Part[] => [
  byPlace(ball(0, -6.6, 5.8, 5.4, 6, 5.5, 0), merle),
  byPlace(ball(0, -0.6, 6.2, 5, 6.6, 5.6, 0), merle),
  ...both((side) => [
    tuft([side * 3.2, 2.6, 11], 7, [4, side * 8], COAT.silver, 2.8),
    tuft([side * 1.8, 5.2, 10.4], 7, [8, side * 8], COAT.white, 2.6),
  ]),
  ball(0, 4.8, 7.4, 4.2, 4.2, 4.8, COAT.white),
  tuft([0, 6, 10], 8, [10, 0], COAT.white, 3),
]

const spotted =
  (up: number): PlacePainter =>
  (_, y, z) =>
    Math.hypot(y - 0.6, z - up) < 2.1 ? COAT.black : COAT.silver

const thigh = (leg: Leg): Part[] =>
  leg === HIND
    ? [byPlace(ball(0, 0.2, -2.4, 2.4, 3.5, 4.2, 0), spotted(-1.4))]
    : [byPlace(ball(0, 0, -2.2, 2, 2.5, 3.8, 0), spotted(-3.6))]

const shin = ({ lengths: [, length] }: Leg): Part[] => [
  ball(0, 0, -length / 2 + 0.4, 1.45, 1.6, length / 2 + 0.6, COAT.tan),
  byPlace(ball(0, 0.5, -length + 0.2, 1.9, 2.4, 1.8, 0), paw(0, 1.4)),
]

// A plume that comes back over the hips: silver, then black, then silver again.
const tail = (): Part[] =>
  (
    [
      [-0.8, 0.6, 1.7, COAT.silver],
      [-2.6, 3.2, 2.1, COAT.silver],
      [-3, 6.2, 2.6, COAT.black],
      [-1.4, 9, 3, COAT.black],
      [1.4, 10.2, 3.1, COAT.silver],
      [4.2, 9.4, 2.6, COAT.silver],
      [6, 7.8, 1.7, COAT.light],
    ] as const
  ).map(([y, z, thick, color]) =>
    ball(0, y, z, thick * 0.9, thick, thick, color),
  )

const LEASH = dual(0xe0505c, glow(INK.star))

// It lights up at night, for a dark dog to be seen on a dark floor.
const collar = (): Part[] => [
  drum(0, 4.4, 9, 6.2, 5.8, 1.8, LEASH),
  ball(0, 10.4, 8.2, 1.3, 0.9, 1.4, dual(INK.star, glow(INK.paper))),
]

// Half of the face, from its middle: blaze, brow, chin, cheek, eye patch, cap.
const MARKS: readonly Oval[] = [
  [0, 4.4, 0.8, 4, COAT.light],
  [2.4, 2.7, 0.9, 0.65, COAT.brow],
  [0, -5, 4, 2.8, COAT.white],
  [4.6, -3.6, 3, 1.4, COAT.tan],
  [3.7, 0.4, 2.7, 2.7, COAT.slate],
  [3.4, 5, 2.6, 2, COAT.black],
]

const face: PlacePainter = (x, y, z) => {
  if (y < 0.6) return z > -2 ? COAT.black : COAT.silver
  return colorAt(MARKS, Math.abs(x), z, COAT.silver)
}

const SMILE: readonly Oval[] = [
  [0, -3.5, 0.3, 0.8, INK.soot],
  [0.8, -4.1, 0.9, 0.3, INK.soot],
]

const muzzle: PlacePainter = (x, _, z) =>
  colorAt(SMILE, Math.abs(x), z, COAT.white)

// Large and upright, pink inside with a black rim. From its root.
const ear = (side: number): readonly Part[] =>
  [
    ball(0, 0, 3, 3.6, 1.4, 4.4, COAT.black),
    ball(0, 0, 6, 2.4, 1.1, 3.4, COAT.black),
    ball(0, 0.8, 3, 2.5, 1, 3.4, COAT.ear),
    ball(0, 0.6, 5.4, 1.5, 0.8, 2.6, COAT.ear),
    tuft([side * 2.4, 0, 3], 3.6, [0, side * 40], COAT.black, 1.2),
    tuft([side * 2, 0, 1.4], 3.8, [0, side * 30], COAT.slate, 1.3),
  ].map((part) => tilted(part, Y, side * 32))

const lid: PlacePainter = (_, __, z) => (z < -1.1 ? INK.soot : COAT.slate)

const lids = () =>
  both((side) => [byPlace(ball(side * 3.2, 5.2, -0.1, 2, 1.7, 2.2, 0), lid)])

const head = (): Part[] => [
  byPlace(ball(0, 0, 0, 7, 6.2, 6.2, 0), face),
  byPlace(ball(0, 5.6, -2.8, 2.5, 2.2, 1.9, 0), muzzle),
  ball(0, 1.6, -4.4, 4.4, 3.6, 2.6, COAT.white),
  ball(0, 7.6, -1.9, 1.1, 0.8, 0.8, INK.soot),
  ball(0.3, 8.2, -1.6, 0.35, 0.3, 0.25, COAT.light),
  ball(0, 6.6, -4.8, 0.9, 0.7, 1.1, COAT.tongue),
  ...both((side) => [
    ball(side * 3.2, 4.7, -0.2, 1.7, 1.3, 1.9, INK.soot),
    ball(side * 3.2 + 0.5, 5.9, 0.6, 0.65, 0.4, 0.65, glow(INK.paper)),
    ball(side * 3.2 - 0.6, 5.8, -0.9, 0.35, 0.25, 0.35, glow(INK.paper)),
    tuft([side * 4.8, 0.6, -1], 5.2, [0, side * 8], COAT.silver, 2.2),
  ]),
]

const bone = (
  id: string,
  parts: readonly Part[],
  casts: readonly Ball[] = [],
  isHidden = false,
) => fixture(id, parts, { matrix: STILL, casts, hidden: isHidden })

const LEGS = [FRONT, FRONT, HIND, HIND]

// One body for each bone. The first one is its back.
export const dog = ({ outfit }: Season): Actor[] => [
  bone(
    'dog',
    [...torso(), ...collar(), ...(outfit.neck ?? [])],
    [
      [0, -6.6, 5.8, 5.4],
      [0, -0.6, 6.2, 5.4],
      [0, 4.8, 7.4, 4.2],
    ],
  ),
  bone(
    'dog-head',
    [...head(), ...outfit.head],
    [
      [0, 0, 0, 6.6],
      [0, 5, -2.8, 2.4],
    ],
  ),
  bone('dog-lids', lids(), [], true),
  bone('dog-ear-0', ear(-1), [[-3, 0, 4.4, 2.6]]),
  bone('dog-ear-1', ear(1), [[3, 0, 4.4, 2.6]]),
  bone('dog-tail', tail(), [
    [0, -2.6, 5, 2.4],
    [0, 2, 9.6, 2.8],
  ]),
  ...LEGS.flatMap((leg, index) => [
    bone(`dog-thigh-${index}`, thigh(leg)),
    bone(`dog-shin-${index}`, shin(leg), [[0, 0.3, -4, 1.7]]),
  ]),
]
