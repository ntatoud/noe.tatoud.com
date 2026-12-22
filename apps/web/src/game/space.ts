import { type Part, turned, turnedBounds, type Vector } from './parts'

export const ROOM = { x: 264, y: 216, z: 128 }

const CELL = 2
const COLUMNS = ROOM.x / CELL
const ROWS = ROOM.y / CELL
const LAYERS = 72

type Placed = {
  parts: readonly Part[]
  x: number
  y: number
  z: number
  turn: number
}

export type Space = ReturnType<typeof createSpace>

// Middles of the cells between two coordinates, cut to the size of the room.
function middles(from: number, to: number, size: number) {
  const found: number[] = []
  const first = Math.floor(from / CELL) * CELL + CELL / 2
  for (let at = first; at < to; at += CELL)
    if (at > 0 && at < size) found.push(at)
  return found
}

// Which cells of the room are full, for the light to know what stops it.
export function createSpace() {
  const cells = new Uint8Array(COLUMNS * ROWS * LAYERS)

  const indexOf = (x: number, y: number, z: number) =>
    (Math.floor(z / CELL) * ROWS + Math.floor(y / CELL)) * COLUMNS +
    Math.floor(x / CELL)

  function add(body: Placed) {
    const back = (4 - body.turn) % 4
    for (const part of body.parts) {
      const [x0, y0, z0, x1, y1, z1] = turnedBounds(part.bounds, body.turn)
      const xs = middles(x0 + body.x, x1 + body.x, ROOM.x)
      const ys = middles(y0 + body.y, y1 + body.y, ROOM.y)
      for (const z of middles(z0 + body.z, z1 + body.z, LAYERS * CELL))
        for (const y of ys)
          for (const x of xs) {
            const [mx, my] = turned(x - body.x, y - body.y, back)
            if (part.contains(mx, my, z - body.z)) cells[indexOf(x, y, z)] = 1
          }
    }
  }

  const isSolid = (x: number, y: number, z: number) => {
    if (z < 0) return true
    if (x < 0 || y < 0) return z < ROOM.z
    if (x >= ROOM.x || y >= ROOM.y || z >= LAYERS * CELL) return false
    return cells[indexOf(x, y, z)] > 0
  }

  // How far a ray gets before it meets something solid, at most `reach`.
  function clearance(at: Vector, along: Vector, reach: number) {
    const [x, y, z] = at
    const [dx, dy, dz] = along
    for (let step = 3; step < reach; step += CELL) {
      const px = x + dx * step
      const py = y + dy * step
      const pz = z + dz * step
      if (px >= ROOM.x || py >= ROOM.y || pz >= ROOM.z) return reach
      if (px < 0 || py < 0 || pz < 0) return step
      const cell = ((pz >> 1) * ROWS + (py >> 1)) * COLUMNS + (px >> 1)
      if (cells[cell] > 0) return step
    }
    return reach
  }

  // A surface pressed against another one: nobody sees it, no need to light it.
  const isBuried = ([x, y, z]: Vector, [nx, ny, nz]: Vector) =>
    isSolid(x + nx * 1.4, y + ny * 1.4, z + nz * 1.4) &&
    isSolid(x + nx * 3, y + ny * 3, z + nz * 3)

  return {
    add,
    clearance,
    isBuried,
  }
}
