import { EAST, type Paint, type Painter, SOUTH, TOP, type Part } from './parts'

export const INK = {
  mist: 0xe6e2f7,
  paper: 0xf5f2ff,
  lilac: 0xc4bce8,
  oak: 0x9583c2,
  walnut: 0x65529a,
  bark: 0x3b3066,
  violet: 0x8b62ee,
  grape: 0x5b3aa8,
  blue: 0x4f78dc,
  indigo: 0x35509f,
  dusk: 0x4a4f98,
  star: 0xffd257,
  cyan: 0x35a8bd,
  sky: 0xa3c8ff,
  navy: 0x2e3478,
  plum: 0xb04f9c,
  pink: 0xf38cc1,
  soot: 0x28233f,
  steel: 0x8b8db0,
  silver: 0xcbcde3,
}

export function shade(color: number, factor: number) {
  const part = (shift: number) =>
    Math.min(255, Math.round(((color >> shift) & 255) * factor)) << shift
  return part(16) | part(8) | part(0)
}

export function noise(a: number, b: number, seed = 0) {
  const value = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453
  return value - Math.floor(value)
}

export const byFace =
  (
    top: Paint,
    south: Paint,
    east: Paint = south,
    rest: Paint = east,
  ): Painter =>
  (face, u, v) => {
    const paint =
      face === TOP ? top : face === SOUTH ? south : face === EAST ? east : rest
    return typeof paint === 'number' ? paint : paint(face, u, v)
  }

export function planks(
  color: number,
  size: number,
  length: number,
  seed = 1,
): Painter {
  return (_, u, v) => {
    const row = Math.floor(v / size)
    const shift = Math.floor(noise(row, 3, seed) * length)
    const plank = Math.floor((u + shift) / length)
    if (v % size === 0) return shade(color, 0.84)
    if ((u + shift) % length === 0) return shade(color, 0.8)
    const tone = 0.95 + noise(row, plank, seed) * 0.12
    const vein = noise(Math.floor(u / 7), v, seed) > 0.86 ? 0.94 : 1
    return shade(color, tone * vein)
  }
}

export const wood =
  (color: number, seed = 1): Painter =>
  (face, u, v) => {
    const along = face === TOP ? u : v
    const across = face === TOP ? v : u
    return noise(Math.floor(along / 9), across, seed + face) > 0.8
      ? shade(color, 0.92)
      : color
  }

// Each character is one pixel; an unknown one falls back to `ground`.
export function art(
  rows: readonly string[],
  palette: Readonly<Record<string, number>>,
  ground: number,
  [left, top]: readonly [number, number] = [0, 0],
): Painter {
  return (_, u, v) => palette[rows[v - top]?.[u - left] ?? ''] ?? ground
}

export const framed =
  (border: number, inside: Paint, width: number, height: number, thick = 2) =>
  (face: number, u: number, v: number) => {
    const inner =
      u >= thick && v >= thick && u < width - thick && v < height - thick
    if (!inner) return border
    return typeof inside === 'number'
      ? inside
      : inside(face, u - thick, v - thick)
  }

export type PlacePainter = (x: number, y: number, z: number) => number

// Finer than the texels of the rest of the room.
const FINE = 2

// Painted by place rather than by face, so that patches run from one shape to the next.
export const byPlace = (part: Part, paint: PlacePainter): Part => ({
  ...part,
  charts: part.charts.map((chart) => {
    const middle = (texel: number) => (texel + 0.5) / FINE - 0.5
    const point = (u: number, v: number) => chart.point(middle(u), middle(v))
    return {
      ...chart,
      width: chart.width * FINE,
      height: chart.height * FINE,
      code: (u, v) => paint(...point(u, v)),
      point,
      normal: (u, v) => chart.normal(middle(u), middle(v)),
      triangles: chart.triangles.map((value, index) =>
        index % 5 > 2 ? value * FINE : value,
      ),
    }
  }),
})
