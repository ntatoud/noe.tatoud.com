import { type Actor, fixture } from './actor'
import { INK, shade } from './paint'
import { ball, type Bounds, glow, type Part, type Vector } from './parts'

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

const [X, Y, Z] = [0, 1, 2]

const RADIANS = Math.PI / 180

// Any angle, where an actor only knows quarter turns.
function tilted(
  part: Part,
  axis: number,
  degrees: number,
  pivot: Vector = [0, 0, 0],
): Part {
  const [a, b] = [(axis + 1) % 3, (axis + 2) % 3]
  const spin = (at: readonly number[], angle: number, around: Vector) => {
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const [da, db] = [at[a] - around[a], at[b] - around[b]]
    const moved = [...at]
    moved[a] = around[a] + da * cos - db * sin
    moved[b] = around[b] + da * sin + db * cos
    return moved
  }
  const angle = degrees * RADIANS
  const move = (at: readonly number[]) => spin(at, angle, pivot) as Vector
  const [x0, y0, z0, x1, y1, z1] = part.bounds
  const corners = [x0, x1].flatMap((x) =>
    [y0, y1].flatMap((y) => [z0, z1].map((z) => move([x, y, z]))),
  )
  const edge = (pick: typeof Math.min) =>
    [X, Y, Z].map((side) => pick(...corners.map((corner) => corner[side])))
  return {
    bounds: [...edge(Math.min), ...edge(Math.max)] as Bounds,
    contains: (x, y, z) =>
      part.contains(...(spin([x, y, z], -angle, pivot) as Vector)),
    charts: part.charts.map((chart) => ({
      ...chart,
      point: (u, v) => move(chart.point(u, v)),
      normal: (u, v) => spin(chart.normal(u, v), angle, [0, 0, 0]) as Vector,
      triangles: Array.from({ length: chart.triangles.length / 5 }, (_, at) => {
        const [x, y, z, u, v] = chart.triangles.slice(at * 5, at * 5 + 5)
        return [...move([x, y, z]), u, v]
      }).flat(),
    })),
  }
}

type Fur = (x: number, y: number, z: number) => number

// Its markings are smaller than anything else in the room.
const FINE = 2

// Painted by place rather than by face, so that patches run from one shape to the next.
const furry = (part: Part, fur: Fur): Part => ({
  ...part,
  charts: part.charts.map((chart) => {
    const middle = (texel: number) => (texel + 0.5) / FINE - 0.5
    const point = (u: number, v: number) => chart.point(middle(u), middle(v))
    return {
      ...chart,
      width: chart.width * FINE,
      height: chart.height * FINE,
      code: (u, v) => fur(...point(u, v)),
      point,
      normal: (u, v) => chart.normal(middle(u), middle(v)),
      triangles: chart.triangles.map((value, index) =>
        index % 5 > 2 ? value * FINE : value,
      ),
    }
  }),
})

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

const merle: Fur = (_, y, z) => colorAt(PATCHES, y, z, COAT.silver)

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
  (middle: number, tip: number): Fur =>
  (x, y) =>
    y > tip && Math.abs(Math.abs(x - middle) - 0.6) < 0.25
      ? shade(COAT.tan, 0.6)
      : COAT.tan

// Lies like a sphinx, nose towards positive `y`.
const body: readonly Part[] = [
  furry(ball(0, -6.6, 5.6, 5.8, 6, 5.6, 0), merle),
  furry(ball(0, -0.6, 6, 5.2, 6.6, 5.6, 0), merle),
  ...both((side) => [
    furry(ball(side * 4.6, -6.6, 3.4, 2.6, 4.2, 3.4, 0), merle),
    furry(ball(side * 5.2, -2.2, 1.3, 1.6, 2.4, 1.3, 0), paw(side * 5.2, -0.6)),
    furry(ball(side * 3, 7.6, 1.6, 1.9, 3.8, 1.6, 0), paw(side * 3, 10.6)),
    tuft([side * 3.4, 2.6, 11], 7.6, [4, side * 8], COAT.silver, 2.8),
    tuft([side * 1.8, 5.2, 10.4], 7.4, [8, side * 8], COAT.white, 2.6),
  ]),
  ball(0, 5, 7.2, 4.4, 4.2, 5, COAT.white),
  tuft([0, 6, 10], 8.4, [10, 0], COAT.white, 3),
]

// A plume that comes back over the hips: silver, then black, then silver again.
const tail: readonly Part[] = (
  [
    [-11.6, 7, 1.7, COAT.silver],
    [-13.4, 9.6, 2.1, COAT.silver],
    [-13.8, 12.6, 2.6, COAT.black],
    [-12.2, 15.4, 3, COAT.black],
    [-9.4, 16.6, 3.1, COAT.silver],
    [-6.6, 15.8, 2.6, COAT.silver],
    [-4.8, 14.2, 1.7, COAT.light],
  ] as const
).map(([y, z, thick, color]) => ball(0, y, z, thick * 0.9, thick, thick, color))

// Half of the face, from its middle: blaze, brow, chin, cheek, eye patch, cap.
const MARKS: readonly Oval[] = [
  [0, 4.4, 0.8, 4, COAT.light],
  [2.4, 2.7, 0.9, 0.65, COAT.brow],
  [0, -5, 4, 2.8, COAT.white],
  [4.6, -3.6, 3, 1.4, COAT.tan],
  [3.7, 0.4, 2.7, 2.7, COAT.slate],
  [3.4, 5, 2.6, 2, COAT.black],
]

const face: Fur = (x, y, z) => {
  if (y < 0.6) return z > -2 ? COAT.black : COAT.silver
  return colorAt(MARKS, Math.abs(x), z, COAT.silver)
}

const SMILE: readonly Oval[] = [
  [0, -3.5, 0.3, 0.8, INK.soot],
  [0.8, -4.1, 0.9, 0.3, INK.soot],
]

const muzzle: Fur = (x, _, z) => colorAt(SMILE, Math.abs(x), z, COAT.white)

// Large and upright, pink inside with a black rim.
function ear(side: number): readonly Part[] {
  const root: Vector = [side * 4, -0.6, 3.4]
  const [x, y, z] = root
  return [
    ball(x, y, z + 3, 3.6, 1.4, 4.4, COAT.black),
    ball(x, y, z + 6, 2.4, 1.1, 3.4, COAT.black),
    ball(x, y + 0.8, z + 3, 2.5, 1, 3.4, COAT.ear),
    ball(x, y + 0.6, z + 5.4, 1.5, 0.8, 2.6, COAT.ear),
    tuft([x + side * 2.4, y, z + 3], 3.6, [0, side * 40], COAT.black, 1.2),
    tuft([x + side * 2, y, z + 1.4], 3.8, [0, side * 30], COAT.slate, 1.3),
  ].map((part) => tilted(part, Y, side * 32, root))
}

const head: readonly Part[] = [
  furry(ball(0, 0, 0, 7, 6.2, 6.2, 0), face),
  furry(ball(0, 5.6, -2.8, 2.5, 2.2, 1.9, 0), muzzle),
  ball(0, 1.6, -4.4, 4.4, 3.6, 2.6, COAT.white),
  ball(0, 7.6, -1.9, 1.1, 0.8, 0.8, INK.soot),
  ball(0.3, 8.2, -1.6, 0.35, 0.3, 0.25, COAT.light),
  ball(0, 6.6, -4.8, 0.9, 0.7, 1.1, COAT.tongue),
  ...both((side) => [
    ball(side * 3.2, 4.7, -0.2, 1.7, 1.3, 1.9, INK.soot),
    ball(side * 3.2 + 0.5, 5.9, 0.6, 0.65, 0.4, 0.65, glow(INK.paper)),
    ball(side * 3.2 - 0.6, 5.8, -0.9, 0.35, 0.25, 0.35, glow(INK.paper)),
    tuft([side * 4.8, 0.6, -1], 5.2, [0, side * 8], COAT.silver, 2.2),
    ...ear(side),
  ]),
]

const facing = (parts: readonly Part[], degrees: number) =>
  parts.map((part) => tilted(part, Z, -degrees))

const BED = { x: 126, y: 160, z: 1 }

export const dog = (): Actor[] => [
  fixture('dog', facing([...body, ...tail], 88), BED),
  fixture(
    'dog-head',
    // Tilted, as when it hears its name.
    facing(
      head.map((part) => tilted(part, Y, 7)),
      48,
    ),
    { x: BED.x + 5.5, y: BED.y + 1.5, z: BED.z + 14.5 },
  ),
]
