export const TOP = 0
export const EAST = 1
export const SOUTH = 2
export const WEST = 3
const NORTH = 4
const BOTTOM = 5
const CURVED = 6

const GLOW = 1 << 24
const DUAL = 1 << 25

const duals: [day: number, night: number][] = []

export const glow = (color: number) => color | GLOW

export function dual(day: number, night: number) {
  const known = duals.findIndex(([a, b]) => a === day && b === night)
  return DUAL | (known >= 0 ? known : duals.push([day, night]) - 1)
}

export const resolve = (code: number, night: boolean) =>
  code & DUAL ? duals[code & 0xffff][night ? 1 : 0] : code

export const isGlowing = (code: number) => (code & GLOW) !== 0

// `u` runs left to right and `v` top to bottom on each face, as seen from outside; -1 is a hole.
export type Painter = (face: number, u: number, v: number) => number

export type Paint = number | Painter

export type Vector = [x: number, y: number, z: number]

export type Bounds = [
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
]

// A piece of surface with its own rectangle of texels, about one per unit of the room.
export type Chart = {
  width: number
  height: number
  side: number
  code: (u: number, v: number) => number
  point: (u: number, v: number) => Vector
  // For each corner of each triangle: its place, the way it faces, its texel.
  triangles: readonly number[]
  // The same for the whole rectangle, when the triangles only cover a part of it.
  sheet?: readonly number[]
}

// Numbers for each corner.
export const STRIDE = 8

export type Part = {
  bounds: Bounds
  contains: (x: number, y: number, z: number) => boolean
  charts: Chart[]
}

const paintAt = (paint: Paint, face: number, u: number, v: number) =>
  typeof paint === 'number' ? paint : paint(face, Math.floor(u), Math.floor(v))

const texels = (length: number) => Math.max(1, Math.round(length))

const NORMALS: Vector[] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 1, 0],
  [-1, 0, 0],
  [0, -1, 0],
  [0, 0, -1],
]

function flat(
  side: number,
  across: number,
  down: number,
  at: (u: number, v: number) => Vector,
  paint: Paint,
  normal = NORMALS[side],
): Chart {
  const width = texels(across)
  const height = texels(down)
  const corner = (u: number, v: number) => [
    ...at(u * across, v * down),
    ...normal,
    u * width,
    v * height,
  ]
  return {
    width,
    height,
    side,
    code: (u, v) => paintAt(paint, side, u, v),
    point: (u, v) =>
      at(((u + 0.5) / width) * across, ((v + 0.5) / height) * down),
    triangles: [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ].flatMap(([u, v]) => corner(u, v)),
  }
}

export function box(
  x0: number,
  y0: number,
  z0: number,
  width: number,
  depth: number,
  height: number,
  paint: Paint,
): Part {
  const x1 = x0 + width
  const y1 = y0 + depth
  const z1 = z0 + height
  return {
    bounds: [x0, y0, z0, x1, y1, z1],
    contains: (x, y, z) =>
      x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1,
    charts: [
      flat(TOP, width, depth, (u, v) => [x0 + u, y0 + v, z1], paint),
      flat(EAST, depth, height, (u, v) => [x1, y1 - u, z1 - v], paint),
      flat(SOUTH, width, height, (u, v) => [x0 + u, y1, z1 - v], paint),
      flat(WEST, depth, height, (u, v) => [x0, y0 + u, z1 - v], paint),
      flat(NORTH, width, height, (u, v) => [x1 - u, y0, z1 - v], paint),
      flat(BOTTOM, width, depth, (u, v) => [x0 + u, y0 + v, z0], paint),
    ],
  }
}

function normalized([x, y, z]: Vector): Vector {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

// A grid of quads over a surface given by two parameters between 0 and 1.
function curved(
  width: number,
  height: number,
  columns: number,
  rows: number,
  at: (s: number, t: number) => Vector,
  normal: (s: number, t: number) => Vector,
  code: (point: Vector, v: number) => number,
): Chart {
  const triangles: number[] = []
  const corners = Array.from({ length: rows + 1 }, (_, row) =>
    Array.from({ length: columns + 1 }, (__, column) => {
      const [s, t] = [column / columns, row / rows]
      return [...at(s, t), ...normal(s, t), s * width, t * height]
    }),
  )
  const corner = (column: number, row: number) =>
    triangles.push(...corners[row][column])
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      corner(column, row)
      corner(column + 1, row)
      corner(column + 1, row + 1)
      corner(column, row)
      corner(column + 1, row + 1)
      corner(column, row + 1)
    }
  }
  const middle = (u: number, v: number) =>
    [(u + 0.5) / width, (v + 0.5) / height] as const
  return {
    width,
    height,
    side: CURVED,
    code: (u, v) => code(at(...middle(u, v)), v),
    point: (u, v) => at(...middle(u, v)),
    triangles,
  }
}

const segments = (radius: number) =>
  Math.min(20, Math.max(6, Math.round(radius * 2.4)))

export function ball(
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  paint: Paint,
): Part {
  const reach = Math.max(rx, ry)
  const direction = (s: number, t: number): Vector => {
    const around = s * Math.PI * 2
    const down = t * Math.PI
    return [
      Math.sin(down) * Math.cos(around),
      Math.sin(down) * Math.sin(around),
      Math.cos(down),
    ]
  }
  return {
    bounds: [cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz],
    contains: (x, y, z) =>
      ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1,
    charts: [
      curved(
        texels(reach * Math.PI * 2),
        texels(((reach + rz) / 2) * Math.PI),
        segments(reach),
        Math.max(4, Math.round(segments(reach) / 2)),
        (s, t) => {
          const [x, y, z] = direction(s, t)
          return [cx + x * rx, cy + y * ry, cz + z * rz]
        },
        (s, t) => {
          const [x, y, z] = direction(s, t)
          return normalized([x / rx, y / ry, z / rz])
        },
        ([x, y, z]) => paintAt(paint, TOP, x - cx + y - cy, cz + rz - z),
      ),
    ],
  }
}

type Corner = readonly [x: number, z: number]

const spin = (a: Corner, b: Corner, c: Corner) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

// Cuts a counterclockwise outline into triangles, one ear at a time.
function triangulate(outline: readonly Corner[]) {
  const rest = [...outline]
  const triangles: Corner[] = []
  const around = (index: number) =>
    [rest.at(index - 1)!, rest[index], rest[(index + 1) % rest.length]] as const
  const isEar = (index: number) => {
    const [a, b, c] = around(index)
    const isInside = (at: Corner) =>
      spin(a, b, at) >= 0 && spin(b, c, at) >= 0 && spin(c, a, at) >= 0
    const isOneOf = ([x, z]: Corner) =>
      [a, b, c].some((corner) => corner[0] === x && corner[1] === z)
    return spin(a, b, c) > 0 && !rest.some((at) => !isOneOf(at) && isInside(at))
  }
  while (rest.length > 2) {
    const ear = Math.max(
      0,
      rest.findIndex((_, index) => isEar(index)),
    )
    triangles.push(...around(ear))
    rest.splice(ear, 1)
  }
  return triangles
}

// A drawing cut out of a thick board, facing south. A hole is reached through a slit.
export function slab(
  drawn: readonly Corner[],
  y0: number,
  depth: number,
  paint: Paint,
): Part {
  const area = drawn.reduce(
    (sum, corner, index) => sum + spin([0, 0], drawn.at(index - 1)!, corner),
    0,
  )
  const outline = area > 0 ? drawn : [...drawn].reverse()
  const xs = outline.map(([x]) => x)
  const zs = outline.map(([, z]) => z)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const [z0, z1] = [Math.min(...zs), Math.max(...zs)]
  const y1 = y0 + depth
  const [width, height] = [x1 - x0, z1 - z0]
  const triangles = triangulate(outline)
  const face = (side: number, y: number, at: Chart['point']): Chart => {
    const chart = flat(side, width, height, at, paint)
    return {
      ...chart,
      sheet: chart.triangles,
      triangles: triangles.flatMap(([x, z]) => {
        const across = (side === SOUTH ? x - x0 : x1 - x) / width
        const down = (z1 - z) / height
        return [
          x,
          y,
          z,
          ...NORMALS[side],
          across * chart.width,
          down * chart.height,
        ]
      }),
    }
  }
  const edges = outline.map(([bx, bz], index): Chart => {
    const [ax, az] = outline.at(index - 1)!
    const length = Math.hypot(bx - ax, bz - az)
    const [dx, dz] = [(bx - ax) / length, (bz - az) / length]
    const side = dx < -0.7 ? TOP : CURVED
    return flat(
      side,
      length,
      depth,
      (u, v) => [bx - dx * u, y0 + v, bz - dz * u],
      paint,
      [dz, 0, -dx],
    )
  })
  return {
    bounds: [x0, y0, z0, x1, y1, z1],
    contains: (x, y, z) =>
      y > y0 &&
      y < y1 &&
      outline.reduce((isIn, [bx, bz], index) => {
        const [ax, az] = outline.at(index - 1)!
        const isCrossed =
          az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)
        return isCrossed ? !isIn : isIn
      }, false),
    charts: [
      face(SOUTH, y1, (u, v) => [x0 + u, y1, z1 - v]),
      face(NORTH, y0, (u, v) => [x1 - u, y0, z1 - v]),
      ...edges,
    ],
  }
}

// A cylinder when both radii match, a cone when the top one is 0.
export function drum(
  cx: number,
  cy: number,
  z0: number,
  r0: number,
  r1: number,
  height: number,
  paint: Paint,
): Part {
  const z1 = z0 + height
  const slope = (r1 - r0) / height
  const reach = Math.max(r0, r1)
  const columns = segments(reach)
  const ring = (s: number, radius: number, z: number): Vector => [
    cx + Math.cos(s * Math.PI * 2) * radius,
    cy + Math.sin(s * Math.PI * 2) * radius,
    z,
  ]
  const cap = (side: number, radius: number, z: number): Chart => {
    const size = texels(radius * 2)
    const scale = size / (radius * 2)
    const at = (u: number, v: number): Vector => [
      cx - radius + u / scale,
      cy - radius + v / scale,
      z,
    ]
    const corner = ([x, y]: Vector) => [
      x,
      y,
      z,
      ...NORMALS[side],
      (x - cx + radius) * scale,
      (y - cy + radius) * scale,
    ]
    return {
      width: size,
      height: size,
      side,
      code: (u, v) =>
        paintAt(paint, side, u + reach - radius, v + reach - radius),
      point: (u, v) => at(u + 0.5, v + 0.5),
      sheet: flat(side, size, size, at, paint).triangles,
      triangles: [...Array(columns).keys()].flatMap((column) => [
        ...corner([cx, cy, z]),
        ...corner(ring(column / columns, radius, z)),
        ...corner(ring((column + 1) / columns, radius, z)),
      ]),
    }
  }
  return {
    bounds: [cx - reach, cy - reach, z0, cx + reach, cy + reach, z1],
    contains: (x, y, z) =>
      z > z0 && z < z1 && Math.hypot(x - cx, y - cy) < r0 + slope * (z - z0),
    charts: [
      curved(
        texels(reach * Math.PI * 2),
        texels(height),
        columns,
        1,
        (s, t) => ring(s, r1 + (r0 - r1) * t, z1 - height * t),
        (s) =>
          normalized([
            Math.cos(s * Math.PI * 2),
            Math.sin(s * Math.PI * 2),
            -slope,
          ]),
        ([x, y], v) => paintAt(paint, SOUTH, x - y - cx + cy, v),
      ),
      ...(r1 > 0 ? [cap(TOP, r1, z1)] : []),
      ...(r0 > 0 ? [cap(BOTTOM, r0, z0)] : []),
    ],
  }
}

const QUARTERS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const

// `turn` is a number of quarter turns around the model's own vertical axis.
export function turned(x: number, y: number, turn: number): [number, number] {
  const [cos, sin] = QUARTERS[turn & 3]
  return [x * cos - y * sin, x * sin + y * cos]
}

export function turnedBounds(
  [x0, y0, z0, x1, y1, z1]: Bounds,
  turn: number,
): Bounds {
  const corners = [
    turned(x0, y0, turn),
    turned(x1, y0, turn),
    turned(x0, y1, turn),
    turned(x1, y1, turn),
  ]
  const xs = corners.map(([x]) => x)
  const ys = corners.map(([, y]) => y)
  return [
    Math.min(...xs),
    Math.min(...ys),
    z0,
    Math.max(...xs),
    Math.max(...ys),
    z1,
  ]
}

export function boundsOf(parts: readonly Part[], turn = 0): Bounds {
  const all = parts.map((part) => turnedBounds(part.bounds, turn))
  const low = (axis: number) => Math.min(...all.map((bounds) => bounds[axis]))
  const high = (axis: number) => Math.max(...all.map((bounds) => bounds[axis]))
  return [low(0), low(1), low(2), high(3), high(4), high(5)]
}

export const [X, Y, Z] = [0, 1, 2]

const RADIANS = Math.PI / 180

// Any angle, where an actor only knows quarter turns.
export function tilted(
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
  // In place, corner after corner: a tuft of hair goes through this three times.
  const swung = (triangles: readonly number[]) => {
    const moved = [...triangles]
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    for (let at = 0; at < moved.length; at += STRIDE) {
      const [pa, pb] = [moved[at + a] - pivot[a], moved[at + b] - pivot[b]]
      moved[at + a] = pivot[a] + pa * cos - pb * sin
      moved[at + b] = pivot[b] + pa * sin + pb * cos
      const [na, nb] = [moved[at + 3 + a], moved[at + 3 + b]]
      moved[at + 3 + a] = na * cos - nb * sin
      moved[at + 3 + b] = na * sin + nb * cos
    }
    return moved
  }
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
      triangles: swung(chart.triangles),
      sheet: chart.sheet && swung(chart.sheet),
    })),
  }
}

export type Ray = { from: Vector; along: Vector }

// Distance at which a ray enters a box, or Infinity.
export function enter(
  { from, along }: Ray,
  bounds: Bounds,
): { distance: number; axis: number } {
  let near = -Infinity
  let far = Infinity
  let axis = 0
  for (const side of [0, 1, 2]) {
    const a = (bounds[side] - from[side]) / along[side]
    const b = (bounds[side + 3] - from[side]) / along[side]
    const first = Math.min(a, b)
    if (first > near) {
      near = first
      axis = side
    }
    far = Math.min(far, Math.max(a, b))
  }
  return near <= far && far > 0
    ? { distance: Math.max(0, near), axis }
    : { distance: Infinity, axis }
}
