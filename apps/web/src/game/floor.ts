import { ROOM } from './space'

export type Spot = readonly [x: number, y: number]

// Side of a tile, and how far from the furniture the dog keeps its middle.
const TILE = 6
const GIRTH = 7
const LOW = 3
const HIGH = 25

const COLUMNS = Math.floor(ROOM.x / TILE)
const ROWS = Math.floor(ROOM.y / TILE)

const AROUND = [-1, 0, 1].flatMap((column) =>
  [-1, 0, 1].flatMap((row) => (column || row ? [[column, row] as const] : [])),
)

const middleOf = (tile: number): Spot => [
  ((tile % COLUMNS) + 0.5) * TILE,
  (Math.floor(tile / COLUMNS) + 0.5) * TILE,
]

const tileAt = ([x, y]: Spot) => {
  const inside = (value: number, size: number) =>
    Math.min(size - 1, Math.max(0, Math.floor(value / TILE)))
  return inside(y, ROWS) * COLUMNS + inside(x, COLUMNS)
}

export const gap = ([ax, ay]: Spot, [bx, by]: Spot) =>
  Math.hypot(ax - bx, ay - by)

const CELL = 2
const [WIDE, DEEP] = [ROOM.x / CELL, ROOM.y / CELL]

// Every cell that touches a disk, from its middle.
function diskOf(girth: number) {
  const reach = Math.ceil(girth / CELL)
  const sides = [...Array(reach * 2 + 1).keys()].map((side) => side - reach)
  return sides.flatMap((column) =>
    sides.flatMap((row) =>
      Math.hypot(column, row) * CELL <= girth ? [[column, row] as const] : [],
    ),
  )
}

const SLIM = diskOf(GIRTH)

// Where a small dog can go between the furniture.
export function createFloor(
  isFull: (x: number, y: number, z: number) => boolean,
) {
  // Seen from above, what stands in its way. The furniture does move: this is looked at again each time.
  function survey() {
    const blocked = new Uint8Array(WIDE * DEEP)
    for (let row = 0; row < DEEP; row++)
      for (let column = 0; column < WIDE; column++)
        for (let z = LOW; z < HIGH && !blocked[row * WIDE + column]; z += CELL)
          if (isFull(column * CELL + 1, row * CELL + 1, z))
            blocked[row * WIDE + column] = 1

    return ([x, y]: Spot, disk = SLIM) => {
      const [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)]
      return disk.every(([across, down]) => {
        const [at, below] = [column + across, row + down]
        const isInside = at >= 0 && below >= 0 && at < WIDE && below < DEEP
        return isInside && !blocked[below * WIDE + at]
      })
    }
  }

  type Survey = ReturnType<typeof survey>

  const tiles = [...Array(COLUMNS * ROWS).keys()]

  const isStraight = (isFree: Survey, from: Spot, to: Spot) => {
    const steps = Math.ceil(gap(from, to) / 4) || 1
    return [...Array(steps + 1).keys()].every((step) =>
      isFree([
        from[0] + ((to[0] - from[0]) * step) / steps,
        from[1] + ((to[1] - from[1]) * step) / steps,
      ]),
    )
  }

  // How many steps away from the goal each tile is.
  function flood(open: readonly boolean[], goal: number) {
    const far = new Map([[goal, 0]])
    const queue = [goal]
    for (const tile of queue) {
      for (const next of neighbors(tile)) {
        if (!open[next] || far.has(next)) continue
        far.set(next, far.get(tile)! + 1)
        queue.push(next)
      }
    }
    return far
  }

  const neighbors = (tile: number) =>
    AROUND.flatMap(([across, down]) => {
      const [column, row] = [
        (tile % COLUMNS) + across,
        Math.floor(tile / COLUMNS) + down,
      ]
      const isInside = column >= 0 && row >= 0 && column < COLUMNS && row < ROWS
      return isInside ? [row * COLUMNS + column] : []
    })

  // From tile to tile, always closer to the goal.
  function descend(far: ReadonlyMap<number, number>, from: number) {
    const path: Spot[] = []
    let tile = from
    while (far.get(tile) !== 0) {
      const next = neighbors(tile)
        .filter((other) => far.has(other))
        .reduce(
          (best, other) => (far.get(other)! < far.get(best)! ? other : best),
          tile,
        )
      if (next === tile) break
      path.push(middleOf(next))
      tile = next
    }
    return path
  }

  return {
    // Where there is that much room all around.
    free(girth = GIRTH): Spot[] {
      const isFree = survey()
      const disk = diskOf(girth)
      return tiles.map(middleOf).filter((spot) => isFree(spot, disk))
    },

    // The corners to turn at, up to the place itself. Straight ahead when there is no way.
    route(from: Spot, to: Spot): Spot[] {
      const isFree = survey()
      if (isStraight(isFree, from, to)) return [to]
      const open = tiles.map((tile) => isFree(middleOf(tile)))
      const start = tileAt(from)
      const far = flood(open, tileAt(to))
      far.set(start, far.get(start) ?? Infinity)
      const path = descend(far, start)
      const corners: Spot[] = []
      let at = from
      while (path.length > 0) {
        const last = path
          .map((spot) => isStraight(isFree, at, spot))
          .lastIndexOf(true)
        at = path.splice(0, Math.max(1, last + 1)).at(-1)!
        corners.push(at)
      }
      return [...corners.slice(0, -1), to]
    },
  }
}
