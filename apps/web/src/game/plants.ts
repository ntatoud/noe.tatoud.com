import { INK, noise, shade, byPlace } from './paint'
import {
  ball,
  box,
  drum,
  dual,
  glow,
  type Paint,
  type Part,
  TOP,
  type Vector,
} from './parts'

export const GREENS = [0x5d8a4a, 0x6f9c55, 0x4b7440]

// Between the end of the television stand and the wall: 18 units, no more.
const CORNER = { x: 18, y: 207 }

// Leaves spread along that gap rather than into the television.
const NARROW = 0.55

const potPaint =
  (color: number): Paint =>
  (face, _, v) =>
    face === TOP ? INK.bark : v < 3 ? shade(color, 1.1) : color

function leaf(
  [x, y, z]: Vector,
  angle: number,
  length: number,
  color: number,
): Part[] {
  return [...Array(length).keys()].map((step) => {
    const reach = step * 1.6
    const wide = 1 + 2.6 * Math.sin(((step + 0.6) / length) * Math.PI)
    return ball(
      x + Math.cos(angle) * reach,
      y + Math.sin(angle) * reach * NARROW,
      z + step * 1.5 - (step * step) / (length * 0.75),
      wide,
      wide,
      0.9,
      step % 3 === 0 ? shade(color, 1.12) : color,
    )
  })
}

export function houseplant(leaves: readonly number[]): Part[] {
  const { x, y } = CORNER
  const stems = [...Array(11).keys()].flatMap((index) => {
    const angle = index * 2.4
    const base = 32 + index * 3
    return leaf(
      [x + Math.cos(angle) * 2, y + Math.sin(angle), base],
      angle,
      index > 7 ? 7 : 9,
      leaves[index % leaves.length],
    )
  })
  return [
    drum(x, y, 0, 6, 8.5, 18, potPaint(INK.violet)),
    drum(x, y, 16, 1.5, 1, 45, INK.indigo),
    ...stems,
  ]
}

const BLOSSOM = [0xf7b4d2, 0xfbd3e4, 0xee94bd]

// Across, along, up and radius of each cloud of flowers.
const CLOUDS = [
  [0, 0, 62, 9],
  [11, 0, 53, 8],
  [-8, 1, 52, 8],
  [6, 2, 44, 7],
  [-3, -2, 45, 7],
  [13, -1, 62, 6],
] as const

export function cherryTree(): Part[] {
  const { x, y } = CORNER
  return [
    drum(x, y, 0, 6, 8.5, 14, potPaint(INK.cyan)),
    drum(x, y, 13, 2.6, 1.8, 26, 0x6b4a52),
    drum(x + 1, y - 1, 38, 1.6, 1, 16, 0x6b4a52),
    ...CLOUDS.map(([across, along, up, radius]) =>
      byPlace(
        ball(x + across, y + along, up, radius, radius, radius * 0.8, 0),
        (px, py, pz) =>
          BLOSSOM[
            Math.floor(
              noise(
                Math.floor(px / 1.5),
                Math.floor(py / 1.5),
                Math.floor(pz / 1.5),
              ) * BLOSSOM.length,
            )
          ],
      ),
    ),
  ]
}

const TRUNK = 0xa9805a

export function palmTree(): Part[] {
  const { x, y } = CORNER
  const rings = [...Array(9).keys()]
  const lean = (step: number) => (step * step) / 14
  const top: Vector = [x + lean(9), y, 14 + 9 * 5]
  return [
    drum(x, y, 0, 6.5, 8.5, 14, potPaint(0xe8c98e)),
    ...rings.map((step) =>
      drum(x + lean(step), y, 12 + step * 5, 2, 2.8, 5, (_, __, v) =>
        v === 0 ? shade(TRUNK, 0.8) : TRUNK,
      ),
    ),
    ...rings.flatMap((index) =>
      leaf(top, index * 0.7, 10, GREENS[index % GREENS.length]),
    ),
    ball(top[0] + 2.5, y + 2, top[2] - 2, 2, 2, 2, 0x6b4a32),
    ball(top[0] + 1, y - 2.6, top[2] - 2, 2, 2, 2, 0x5c3f2b),
  ]
}

const NEEDLES = 0x3f8a5c

// Height, radius below, radius above and thickness of each layer of branches.
const LAYERS = [
  [13, 15, 7, 17],
  [27, 13, 5, 16],
  [40, 10, 3, 15],
  [52, 7, 0, 16],
] as const

const BAUBLES = [INK.star, 0xe0505c, INK.sky, INK.pink]

// Too wide for the corner, it stands in front of it.
export function christmasTree(): Part[] {
  const [x, y] = [48, 201]
  const needles = (px: number, py: number, pz: number) =>
    noise(Math.floor(px), Math.floor(py), Math.floor(pz)) > 0.72
      ? shade(NEEDLES, 1.25)
      : NEEDLES
  const baubles = LAYERS.flatMap(([z, radius], layer) => {
    const count = 8 - layer
    return [...Array(count).keys()].map((index) => {
      const angle = ((index + layer * 0.4) / count) * Math.PI * 2
      const color = BAUBLES[(index + layer) % BAUBLES.length]
      const size = index % 2 ? 1.5 : 1.1
      return ball(
        x + Math.cos(angle) * (radius - 1),
        y + Math.sin(angle) * (radius - 1),
        z + 2.4,
        size,
        size,
        size,
        dual(color, glow(shade(color, 1.1))),
      )
    })
  })
  const tip = 70
  const gold = glow(INK.star)
  return [
    drum(x, y, 0, 6, 8, 9, potPaint(0xb8404c)),
    drum(x, y, 8, 2, 2, 8, 0x6b4a32),
    ...LAYERS.map(([z, below, above, height]) =>
      byPlace(drum(x, y, z, below, above, height, 0), needles),
    ),
    ...baubles,
    box(x - 1, y - 1, tip - 4, 2, 2, 8, gold),
    box(x - 4, y - 1, tip - 1, 8, 2, 2, gold),
    box(x - 1, y - 4, tip - 1, 2, 8, 2, gold),
  ]
}
