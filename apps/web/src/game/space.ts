import {
  type Chart,
  EAST,
  type Part,
  resolve,
  SOUTH,
  TOP,
  turned,
  turnedBounds,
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

function dyeAt(chart: Chart, u: number, v: number) {
  const code = chart.code(Math.floor(u), Math.floor(v))
  // Through the window, nothing comes back.
  if (code < 0) return 1
  const color = resolve(code, false)
  return dyeOf((color >> 16) & 255, (color >> 8) & 255, color & 255)
}

export type Space = ReturnType<typeof createSpace>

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

  // The colors of a surface that closes the room: a floor, a carpet, a wall.
  function line({ bounds: [x0, y0, , x1, y1, z1], charts }: Part) {
    const find = (side: number) => charts.find((chart) => chart.side === side)!
    if (z1 <= CELL) {
      const top = find(TOP)
      for (const y of middles(y0, y1, ROOM.y))
        for (const x of middles(x0, x1, ROOM.x))
          cells[indexOf(x, y, -1)] = dyeAt(top, x - x0, y - y0)
    } else if (y1 === 0) {
      const south = find(SOUTH)
      for (const z of middles(0, z1, ROOM.z))
        for (const x of middles(x0, x1, ROOM.x))
          cells[indexOf(x, -1, z)] = dyeAt(south, x - x0, z1 - z)
    } else {
      const east = find(EAST)
      for (const z of middles(0, z1, ROOM.z))
        for (const y of middles(y0, y1, ROOM.y))
          cells[indexOf(-1, y, z)] = dyeAt(east, y1 - y, z1 - z)
    }
  }

  return { cells, add, remove, line, has: (body: Placed) => filled.has(body) }
}
