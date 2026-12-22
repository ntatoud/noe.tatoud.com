import { type Chart, isGlowing, resolve, turned, type Vector } from './parts'
import type { Space } from './space'

const unit = ([x, y, z]: Vector): Vector => {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

type Lamp = { at: Vector; color: Vector; reach: number }

// Only lit by night: the floor lamp, the desk lamp, the monitor, the television, the moon in the window and a soft one over the decor of the season.
const LAMPS: readonly Lamp[] = [
  { at: [12, 105, 62], color: [1.95, 1.2, 0.36], reach: 220 },
  { at: [45, 24, 60], color: [1.5, 1, 0.3], reach: 95 },
  { at: [83, 46, 70], color: [0.22, 0.5, 0.66], reach: 90 },
  { at: [50, 168, 52], color: [0.3, 0.4, 0.86], reach: 110 },
  { at: [166, 12, 80], color: [0.16, 0.28, 0.56], reach: 130 },
  { at: [226, 176, 84], color: [0.95, 0.74, 0.6], reach: 125 },
]

export const WINDOW = { x0: 144, x1: 188, z0: 50, z1: 104 }

const SUN = unit([0.34, 0.6, 0.72])
const TO_WINDOW = unit([0.34, -1, 0.86])

type Sky = { ambient: Vector; sun: Vector; beam: Vector }

const DAY: Sky = {
  ambient: [0.82, 0.8, 0.84],
  sun: [0.5, 0.43, 0.28],
  beam: [0.6, 0.56, 0],
}
const NIGHT: Sky = {
  ambient: [0.27, 0.27, 0.46],
  sun: [0.02, 0.03, 0.07],
  beam: [0.24, 0.32, 0.46],
}

const HEMISPHERE = (
  [
    [1, 0, 0.5],
    [-1, 0, 0.5],
    [0, 1, 0.5],
    [0, -1, 0.5],
    [0.6, 0.6, 1],
    [-0.6, -0.6, 1],
    [0.6, -0.6, -0.6],
    [-0.6, 0.6, -0.6],
  ] as Vector[]
).map(unit)

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

const LEVELS = 9
const DITHER = [0, 0.5, 0.75, 0.25]

// Flat bands with a 2×2 dither between them, as a limited palette would do.
const band = (value: number, u: number, v: number) =>
  Math.floor(value * LEVELS + DITHER[(v & 1) * 2 + (u & 1)] * 0.6 + 0.2) /
  LEVELS

function openness(space: Space, at: Vector, normal: Vector) {
  let blocked = 0
  let total = 0
  for (const ray of HEMISPHERE) {
    const facing = dot(ray, normal)
    if (facing <= 0.05) continue
    total += facing
    const clear = space.clearance(at, ray, 21)
    if (clear < 21) blocked += facing * (clear < 9 ? 1 : 0.4)
  }
  return total === 0 ? 1 : 1 - blocked / total
}

// Whether the light falling through the window reaches this point of the floor.
function inBeam(space: Space, at: Vector, normal: Vector) {
  if (normal[2] < 0.5) return false
  const steps = at[1] / -TO_WINDOW[1]
  const x = at[0] + TO_WINDOW[0] * steps
  const z = at[2] + TO_WINDOW[2] * steps
  const onBar = Math.abs(x - (WINDOW.x0 + WINDOW.x1) / 2) < 1.5
  if (onBar || x < WINDOW.x0 || x > WINDOW.x1) return false
  if (z < WINDOW.z0 || z > WINDOW.z1) return false
  return space.clearance(at, TO_WINDOW, steps - 26) >= steps - 26
}

function lampLight(
  space: Space,
  at: Vector,
  normal: Vector,
  u: number,
  v: number,
): Vector {
  const sum: Vector = [0, 0, 0]
  for (const lamp of LAMPS) {
    const away: Vector = [
      lamp.at[0] - at[0],
      lamp.at[1] - at[1],
      lamp.at[2] - at[2],
    ]
    const distance = Math.hypot(...away)
    if (distance > lamp.reach) continue
    const ray: Vector = [
      away[0] / distance,
      away[1] / distance,
      away[2] / distance,
    ]
    const lean = dot(normal, ray)
    if (lean <= 0) continue
    if (space.clearance(at, ray, distance - 9) < distance - 9) continue
    const fall = (1 - distance / lamp.reach) ** 1.4
    const power = band(fall * (0.35 + 0.65 * lean), u, v)
    for (const axis of [0, 1, 2]) sum[axis] += lamp.color[axis] * power
  }
  return sum
}

type Light = { day: Vector; night: Vector }

function lightAt(
  space: Space,
  at: Vector,
  normal: Vector,
  u: number,
  v: number,
): Light {
  const facing = dot(normal, SUN)
  const sun =
    facing > 0 && space.clearance(at, SUN, 70) >= 70 ? band(facing, 0, 0) : 0
  const open = 0.55 + 0.45 * band(openness(space, at, normal), u, v)
  const beam = inBeam(space, at, normal) ? 1 : 0
  const glare = lampLight(space, at, normal, u, v)
  const sum = (sky: Sky, extra: Vector) =>
    [0, 1, 2].map(
      (axis) =>
        sky.ambient[axis] * open +
        sky.sun[axis] * sun +
        sky.beam[axis] * beam +
        extra[axis],
    ) as Vector
  return { day: sum(DAY, [0, 0, 0]), night: sum(NIGHT, glare) }
}

// For what walks around: one measure for the whole body, taken at its chest.
type Placement = { x: number; y: number; z: number; turn: number }

const EVEN: Vector = [1, 1, 1]

type Lit = { day: Uint8ClampedArray; night: Uint8ClampedArray }

// Pauses after each row, for the caller to cut the work into short tasks.
export function* illuminate(
  chart: Chart,
  { x, y, z, turn }: Placement,
  space: Space,
): Generator<undefined, Lit> {
  const { width, height } = chart
  const day = new Uint8ClampedArray(width * height * 4)
  const night = new Uint8ClampedArray(width * height * 4)
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width; u++) {
      const code = chart.code(u, v)
      if (code < 0) continue
      const [px, py, pz] = chart.point(u, v)
      const [nx, ny, nz] = chart.normal(u, v)
      const [wx, wy] = turned(px, py, turn)
      const at: Vector = [wx + x, wy + y, pz + z]
      const normal: Vector = [...turned(nx, ny, turn), nz]
      const isLit =
        isGlowing(resolve(code, false)) && isGlowing(resolve(code, true))
      const light =
        isLit || space.isBuried(at, normal)
          ? null
          : lightAt(space, at, normal, u, v)
      const index = (v * width + u) * 4
      const write = (target: Uint8ClampedArray, dark: boolean) => {
        const color = resolve(code, dark)
        const shade = isGlowing(color)
          ? EVEN
          : (light?.[dark ? 'night' : 'day'] ?? [0.3, 0.27, 0.32])
        target[index] = ((color >> 16) & 255) * shade[0]
        target[index + 1] = ((color >> 8) & 255) * shade[1]
        target[index + 2] = (color & 255) * shade[2]
        target[index + 3] = 255
      }
      write(day, false)
      write(night, true)
    }
    yield
  }
  return { day, night }
}
