import type { Vector } from './parts'

export const WINDOW = { x0: 144, x1: 188, z0: 50, z1: 104 }

type Lamp = {
  // The body that shines, when there is one.
  id: string
  at: Vector
  color: Vector
  reach: number
  // How strong it stays by day, when it is on.
  day: number
  // How much the air shines around it.
  halo: number
}

// Eight at most: each has its own channel in the baked light, so it can go on and off by itself.
export const LAMPS: readonly Lamp[] = [
  {
    id: 'lamp',
    at: [12, 105, 62],
    color: [1.95, 1.2, 0.36],
    reach: 220,
    day: 0.42,
    halo: 1,
  },
  {
    id: 'desk-lamp',
    at: [45, 24, 58],
    color: [1.6, 1.02, 0.32],
    reach: 100,
    day: 0.42,
    halo: 0.6,
  },
  {
    id: 'screen',
    at: [83, 44, 70],
    color: [0.3, 0.42, 0.95],
    reach: 95,
    day: 0.12,
    halo: 0,
  },
  {
    id: 'tv-picture',
    at: [46, 158, 56],
    color: [0.46, 0.34, 0.98],
    reach: 120,
    day: 0.12,
    halo: 0,
  },
  // What the back of the two screens throws on the wall.
  {
    id: 'screen',
    at: [84, 7, 70],
    color: [0.2, 0.62, 1.05],
    reach: 74,
    day: 0.1,
    halo: 0,
  },
  {
    id: 'tv-picture',
    at: [8, 158, 57],
    color: [0.86, 0.3, 1],
    reach: 84,
    day: 0.1,
    halo: 0,
  },
  {
    id: 'decor',
    at: [226, 176, 84],
    color: [0.95, 0.74, 0.6],
    reach: 125,
    day: 0,
    halo: 0,
  },
  {
    id: 'radio',
    at: [162, 24, 44],
    color: [1.3, 0.7, 0.2],
    reach: 58,
    day: 0.4,
    halo: 0.35,
  },
]

const mix = (a: number, b: number, t: number) => a + (b - a) * t

const blend = (a: Vector, b: Vector, t: number) =>
  a.map((value, axis) => mix(value, b[axis], t)) as Vector

const ramp = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export type Daylight = {
  // From a point of the room to the sun, for one unit towards the window.
  sun: Vector
  beam: Vector
  ambient: Vector
  // The soft light of the open side of the room, which gives the furniture its shape.
  key: Vector
}

// The sun is out from six to six, then the moon takes the same way.
export const wayOf = (hour: number) => ((((hour - 6) % 12) + 12) % 12) / 12

const sunOf = (way: number): Vector => [
  mix(1.05, -0.36, way),
  -1,
  mix(0.46, 1.02, Math.sin(way * Math.PI)),
]

// Where it stands in the window, from its top left corner.
export function discAt(way: number) {
  const [across, , up] = sunOf(way)
  return { u: 21 + across * 15, v: 62 - up * 51 }
}

// The theme says whether it is day or night, and the hour where the sun or the moon stands.
export function daylightAt(way: number, dark: number): Daylight {
  const height = Math.sin(way * Math.PI)
  const noon = height ** 0.7
  const rise = ramp(0, 0.05, Math.min(way, 1 - way))
  const sunny = {
    beam: blend([1.1, 0.42, -0.16], [0.74, 0.62, 0.02], noon),
    ambient: blend([0.78, 0.62, 0.72], [0.76, 0.75, 0.82], noon),
    key: blend([0.4, 0.22, 0.14], [0.46, 0.4, 0.28], noon),
  }
  const moonlit = {
    beam: [0.3, 0.42, 0.66] as Vector,
    ambient: [0.23, 0.23, 0.42] as Vector,
    key: [0.03, 0.04, 0.09] as Vector,
  }
  const beam = blend(sunny.beam, moonlit.beam, dark)
  return {
    sun: sunOf(way),
    beam: beam.map((channel) => channel * rise) as Vector,
    ambient: blend(sunny.ambient, moonlit.ambient, dark),
    key: blend(sunny.key, moonlit.key, dark),
  }
}
