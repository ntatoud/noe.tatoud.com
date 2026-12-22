import { fixture } from '../actor'
import { INK, shade } from '../paint'
import { ball, box, drum, type Part, TOP, tilted, Y } from '../parts'
import { cherryTree } from '../plants'
import { litter } from './props'
import type { Season } from './season'

const PETALS = [0xf7b4d2, 0xfbd3e4, 0xffffff]
const TULIPS = [0xe85d75, INK.star, 0xf38cc1, 0xfff2f7]
const STEM = 0x5f9a55

function tulip(x: number, y: number, index: number): Part[] {
  const color = TULIPS[index % TULIPS.length]
  const tall = 10 + (index % 3) * 2
  return [
    box(x - 0.5, y - 0.5, 9, 1, 1, tall, STEM),
    ball(x + 1.8, y, 11, 2, 0.7, 3.4, shade(STEM, 1.15)),
    ball(x - 1.8, y, 11, 2, 0.7, 3, STEM),
    drum(x, y, 9 + tall, 1.6, 2.6, 4, (face) =>
      face === TOP ? shade(color, 0.7) : color,
    ),
  ]
}

function flowerBox(): Part[] {
  const [x, y] = [196, 150]
  return [
    box(x, y, 0, 46, 14, 9, (face, u, v) => {
      if (face === TOP) return INK.bark
      return u % 12 === 0 || v === 0 ? shade(INK.oak, 0.8) : INK.oak
    }),
    ...[...Array(12).keys()].flatMap((index) =>
      tulip(x + 4 + index * 3.5, y + (index % 2 ? 4 : 10), index),
    ),
  ]
}

function wateringCan(): Part[] {
  const [x, y] = [208, 182]
  const spout = drum(x + 6, y, 3, 1.4, 1, 12, INK.cyan)
  return [
    drum(x, y, 0, 6, 5.4, 10, (face, _, v) =>
      face === TOP ? INK.navy : v === 2 ? shade(INK.cyan, 1.25) : INK.cyan,
    ),
    tilted(spout, Y, 38, [x + 5, y, 3]),
    box(x - 9, y - 0.8, 9, 5, 1.6, 1.6, INK.cyan),
    box(x - 9, y - 0.8, 2, 1.6, 1.6, 8, INK.cyan),
    box(x - 8, y - 0.8, 2, 4, 1.6, 1.6, INK.cyan),
  ]
}

const CROWN = [0xf38cc1, INK.star, 0xffffff, 0xe85d75, 0xc4a5f5]

const flowerCrown = [...Array(13).keys()].map((index) => {
  const angle = (index / 13) * Math.PI * 2
  const size = index % 2 ? 1.5 : 1.9
  return ball(
    Math.cos(angle) * 5.2,
    Math.sin(angle) * 4.8,
    4.6,
    size,
    size,
    size,
    CROWN[index % CROWN.length],
  )
})

export const spring: Season = {
  fabric: { main: 0xe57fb0, deep: 0x4f9470, trim: 0xfff3f8, spark: INK.star },
  pennants: [0xf38cc1, 0x7fc48a, INK.star, INK.sky, INK.paper],
  view: {
    day: {
      sky: [0x7fb2f8, 0xa6cbfb, 0xcfe0fd, 0xffd9e8],
      ground: [0xa9dc9c, 0xf2b6d2],
    },
    night: {
      sky: [0x0d0b26, 0x17123c, 0x2a1c50],
      ground: [0x2a4a40, 0x4a3560],
      planet: { ring: 0xfff0b8, bands: [0xf9c3dc, 0xf08fbd, 0xc9639c] },
    },
  },
  plant: cherryTree,
  outfit: { head: flowerCrown },
  decor: () => [
    fixture('flower-box', flowerBox()),
    fixture('watering-can', wateringCan()),
    fixture('petals', [litter(PETALS, 2, 0.035)]),
  ],
  weather: { colors: PETALS, count: 110, fall: 11, sway: 14, size: 2 },
}
