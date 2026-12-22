import { fixture } from '../actor'
import { INK, noise, shade, byPlace } from '../paint'
import { ball, box, drum, type Part, TOP } from '../parts'
import { palmTree } from '../plants'
import type { Season } from './season'

const CORAL = 0xff8a5c
const SAND = 0xf2d9a0

function parasol(): Part[] {
  const [x, y] = [214, 142]
  const top = 58
  return [
    drum(x, y, 0, 7, 6, 3, INK.silver),
    drum(x, y, 3, 1, 1, top, INK.paper),
    byPlace(drum(x, y, top - 10, 25, 0, 13, 0), (px, py) =>
      Math.floor((Math.atan2(py - y, px - x) / Math.PI) * 5 + 10) % 2
        ? INK.paper
        : CORAL,
    ),
    ball(x, y, top + 4, 1.6, 1.6, 1.6, INK.star),
  ]
}

const towel = (): Part[] => [
  box(190, 158, 0, 54, 26, 1, (_, u) =>
    u < 2 || u > 51 ? INK.paper : u % 12 < 6 ? INK.cyan : 0xfff2cf,
  ),
]

function beachBall(): Part[] {
  const [x, y, radius] = [228, 192, 9]
  const colors = [INK.paper, 0xe85d5d, INK.paper, INK.star, INK.paper, INK.blue]
  return [
    byPlace(ball(x, y, radius, radius, radius, radius, 0), (px, py, pz) =>
      pz > radius * 1.9
        ? INK.paper
        : colors[
            Math.floor((Math.atan2(py - y, px - x) / Math.PI) * 3 + 3) % 6
          ],
    ),
  ]
}

function sandcastle(): Part[] {
  const [x, y] = [204, 197]
  const sand = (_: number, u: number, v: number) =>
    noise(u, v, 13) > 0.8 ? shade(SAND, 0.88) : SAND
  const tower = (across: number, along: number, height: number) => [
    drum(x + across, y + along, 2, 3.6, 3, height, sand),
    drum(x + across, y + along, 2 + height, 3.8, 0, 4, CORAL),
  ]
  return [
    drum(x, y, 0, 13, 10, 2, sand),
    box(x - 6, y - 6, 2, 12, 12, 7, (face, u, v) =>
      face !== TOP && v > 2 && Math.abs(u - 5.5) < 2
        ? shade(SAND, 0.55)
        : sand(face, u, v),
    ),
    ...tower(-6, 6, 8),
    ...tower(6, -6, 11),
    ...tower(6, 6, 8),
  ]
}

const lens = (_: number, u: number, v: number) =>
  u === 1 && v === 1 ? INK.sky : INK.soot

const sunglasses = [
  ...[-1, 1].flatMap((side) => [
    box(side * 3.4 - 2.6, 6, -1.9, 5.2, 0.9, 3.8, lens),
    box(side * 6.4 - 0.4, 0, 0.6, 0.8, 6.4, 1, INK.soot),
  ]),
  box(-1, 6.2, 0.8, 2, 0.8, 1, INK.soot),
]

export const summer: Season = {
  fabric: { main: 0x2fa3bd, deep: 0x1f6d9c, trim: 0xfff2cf, spark: CORAL },
  pennants: [CORAL, INK.star, 0x2fa3bd, 0xfff2cf, 0xf38cc1],
  view: {
    day: {
      sky: [0x3f97f2, 0x6bb6fa, 0xa4dafc, 0xffe6ac],
      ground: [0xf6dfa2, 0xe2bf78],
    },
    night: {
      sky: [0x06102a, 0x0b1c40, 0x1b2a58],
      ground: [0x4a4560, 0x3a3650],
      planet: { ring: 0xfff2cf, bands: [0xffc46b, CORAL, 0xd95f52] },
    },
  },
  plant: palmTree,
  outfit: { head: sunglasses },
  decor: () => [
    fixture('parasol', parasol()),
    fixture('towel', towel()),
    fixture('beach-ball', beachBall()),
    fixture('sandcastle', sandcastle()),
  ],
  weather: {
    colors: [0xfff08a, 0xffd257, 0xd8ff9a],
    count: 70,
    fall: -3,
    sway: 16,
    size: 2,
    blinks: true,
  },
}
