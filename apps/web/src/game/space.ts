import {
  type Chart,
  EAST,
  type Part,
  resolve,
  SOUTH,
  TOP,
  turned,
  turnedBounds,
  type Vector,
} from './parts'

export const ROOM = { x: 264, y: 216, z: 128 }

const CELL = 2

// One more cell on the low side of each axis, for the floor and the two walls that never go away.
export const GRID = {
  columns: ROOM.x / CELL + 1,
  rows: ROOM.y / CELL + 1,
  layers: ROOM.z / CELL + 1,
}

type Placed = {
  parts: readonly Part[]
  x: number
  y: number
  z: number
  turn: number
}

// Middles of the cells between two coordinates, cut to the size of the room.
function middles(from: number, to: number, size: number) {
  const found: number[] = []
  const first = Math.floor(from / CELL) * CELL + CELL / 2
  for (let at = first; at < to; at += CELL)
    if (at > 0 && at < size) found.push(at)
  return found
}

const LEVELS = 6

// Six levels of each channel fit in a byte, and leave 0 for an empty cell; `colorOf` in `glsl.ts` reads it back.
export function dyeOf(red: number, green: number, blue: number) {
  const level = (channel: number) => Math.round((channel / 255) * (LEVELS - 1))
  return 1 + (level(red) * LEVELS + level(green)) * LEVELS + level(blue)
}

// From 0 to 1, as the shader reads it.
export function colorOf(dye: number): Vector {
  const code = dye - 1
  return [
    Math.floor(code / LEVELS ** 2),
    Math.floor(code / LEVELS) % LEVELS,
    code % LEVELS,
  ].map((level) => level / (LEVELS - 1)) as Vector
}

function dyeAt(chart: Chart, u: number, v: number) {
  const code = chart.code(Math.floor(u), Math.floor(v))
  // Through the window, nothing comes back.
  if (code < 0) return 1
  const color = resolve(code, false)
  return dyeOf((color >> 16) & 255, (color >> 8) & 255, color & 255)
}

// Which cells of the room are full, and of what color: what stops the light, and what it takes away.
export function createSpace() {
  const { columns, rows, layers } = GRID
  const cells = new Uint8Array(columns * rows * layers)
  // What a body has filled, to empty it again when it leaves its place.
  const filled = new Map<Placed, number[]>()

  const indexOf = (x: number, y: number, z: number) =>
    ((Math.floor(z / CELL) + 1) * rows + Math.floor(y / CELL) + 1) * columns +
    Math.floor(x / CELL) +
    1

  function add(body: Placed, dyes: readonly number[]) {
    const back = (4 - body.turn) % 4
    const own: number[] = []
    body.parts.forEach((part, index) => {
      const [x0, y0, z0, x1, y1, z1] = turnedBounds(part.bounds, body.turn)
      const xs = middles(x0 + body.x, x1 + body.x, ROOM.x)
      const ys = middles(y0 + body.y, y1 + body.y, ROOM.y)
      for (const z of middles(z0 + body.z, z1 + body.z, ROOM.z))
        for (const y of ys)
          for (const x of xs) {
            const [mx, my] = turned(x - body.x, y - body.y, back)
            if (!part.contains(mx, my, z - body.z)) continue
            const cell = indexOf(x, y, z)
            if (cells[cell] === 0) own.push(cell)
            cells[cell] = dyes[index]
          }
    })
    filled.set(body, own)
  }

  function remove(body: Placed) {
    for (const cell of filled.get(body) ?? []) cells[cell] = 0
    filled.delete(body)
  }

  function paint(
    part: Part,
    side: number,
    [us, vs]: readonly [readonly number[], readonly number[]],
    at: (u: number, v: number) => { cell: number; u: number; v: number },
  ) {
    const chart = part.charts.find((each) => each.side === side)!
    for (const v of vs)
      for (const u of us) {
        const spot = at(u, v)
        cells[spot.cell] = dyeAt(chart, spot.u, spot.v)
      }
  }

  // The colors of a surface that closes the room: a floor, a carpet, a wall.
  function line(part: Part) {
    const [x0, y0, , x1, y1, z1] = part.bounds
    const xs = middles(x0, x1, ROOM.x)
    const ys = middles(y0, y1, ROOM.y)
    const zs = middles(0, z1, ROOM.z)
    if (z1 <= CELL)
      paint(part, TOP, [xs, ys], (x, y) => ({
        cell: indexOf(x, y, -1),
        u: x - x0,
        v: y - y0,
      }))
    else if (y1 === 0)
      paint(part, SOUTH, [xs, zs], (x, z) => ({
        cell: indexOf(x, -1, z),
        u: x - x0,
        v: z1 - z,
      }))
    else
      paint(part, EAST, [ys, zs], (y, z) => ({
        cell: indexOf(-1, y, z),
        u: y1 - y,
        v: z1 - z,
      }))
  }

  return {
    cells,
    add,
    remove,
    line,
    has: (body: Placed) => filled.has(body),
    isFull: (x: number, y: number, z: number) => cells[indexOf(x, y, z)] > 0,
  }
}
