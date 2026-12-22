import { fixture } from '../actor'
import { shade, byPlace } from '../paint'
import {
  ball,
  box,
  drum,
  dual,
  glow,
  type Part,
  slab,
  SOUTH,
  TOP,
  tilted,
  Y,
} from '../parts'
import { houseplant } from '../plants'
import { pumpkin } from './props'
import type { Season } from './season'

const ORANGE = 0xf08a2c
const SLIME = 0x8ee05a
const NIGHT = 0x241a3c

// Half of a bat, from the middle of its head to the middle of its tail.
const WING = [
  [0, 2.6],
  [1, 4.4],
  [2, 2.6],
  [5, 5],
  [10, 4],
  [8, 0.4],
  [5.6, 1],
  [3.6, -1.6],
  [2, -0.6],
  [0, -3.4],
] as const

const bat = (x: number, z: number, size: number): Part => {
  const left = WING.slice(1, -1).map(([across, up]) => [-across, up] as const)
  const outline = [...WING, ...left.reverse()].map(
    ([across, up]) => [x + across * size, z + up * size] as const,
  )
  return slab(outline, 1, 1.2, NIGHT)
}

function ghost(): Part[] {
  const [x, y] = [222, 146]
  const sheet = (px: number, py: number, pz: number) => {
    const [dx, dy] = [px - x, py - y]
    const across = (dx - dy) * Math.SQRT1_2
    const isFront = dx + dy > 3
    const isEye = Math.hypot(Math.abs(across) - 3.2, (pz - 33) * 0.7) < 1.6
    const isMouth = Math.hypot(across, (pz - 27.5) * 0.8) < 1.7
    if (isFront && (isEye || isMouth)) return NIGHT
    return dual(0xf3f0ff, glow(0xc9c4f0))
  }
  const hem = [...Array(8).keys()].map((index) => {
    const angle = (index / 8) * Math.PI * 2
    return byPlace(
      ball(
        x + Math.cos(angle) * 7,
        y + Math.sin(angle) * 7,
        14,
        3.2,
        3.2,
        4,
        0,
      ),
      sheet,
    )
  })
  return [
    byPlace(ball(x, y, 30, 8.6, 8.6, 9.4, 0), sheet),
    byPlace(drum(x, y, 13, 10, 8.6, 17, 0), sheet),
    ...hem,
  ]
}

function cauldron(): Part[] {
  const [x, y] = [202, 172]
  const iron = 0x3a3358
  return [
    ...[0, 1, 2].map((leg) => {
      const angle = leg * 2.1 + 0.6
      return drum(
        x + Math.cos(angle) * 7,
        y + Math.sin(angle) * 7,
        0,
        1,
        1.6,
        5,
        iron,
      )
    }),
    ball(x, y, 11, 12, 12, 9, iron),
    drum(x, y, 17, 10, 11, 3, (face) =>
      face === TOP ? glow(SLIME) : shade(iron, 1.3),
    ),
    ball(x - 3, y + 2, 20.4, 2.4, 2.4, 1.8, glow(shade(SLIME, 1.2))),
    ball(x + 4, y - 3, 20.2, 1.6, 1.6, 1.2, glow(0xc9ff9a)),
    ball(x + 3, y + 5, 20.2, 1.2, 1.2, 1, glow(0xc9ff9a)),
  ]
}

const HAT = 0x55338c

const witchHat = [
  drum(0, -0.6, 4.8, 7.4, 7, 0.9, shade(HAT, 0.8)),
  drum(0, -0.6, 5.6, 4.4, 2.4, 5.4, (face, _, v) =>
    face === SOUTH && v > 2 ? ORANGE : HAT,
  ),
  tilted(drum(0, -0.6, 10.6, 2.4, 0.6, 5, HAT), Y, 24, [0, -0.6, 10.6]),
]

export const halloween: Season = {
  fabric: { main: 0x5a3590, deep: 0x33205a, trim: ORANGE, spark: SLIME },
  pennants: [ORANGE, 0x5a3590, NIGHT, SLIME, ORANGE],
  view: {
    day: {
      sky: [0x6a4a9a, 0xa0609a, 0xd8806a, 0xffb060],
      ground: [0x6a5290, 0x54407a],
    },
    night: {
      sky: [0x0c0618, 0x1c0b28, 0x40182c],
      ground: [0x241a3c, 0x1a122e],
      planet: { ring: SLIME, bands: [0xffb04a, ORANGE, 0xc25a1c] },
    },
  },
  plant: () => houseplant([0x8a5a34, 0xb5602f, 0x6b4a52]),
  outfit: { head: witchHat },
  decor: () => [
    fixture('ghost', ghost(), { floats: true }),
    fixture('cauldron', cauldron()),
    fixture('lanterns', [
      ...pumpkin([232, 178], 11, true),
      ...pumpkin([214, 194], 8, true),
      ...pumpkin([197, 144], 6.5, true),
    ]),
    fixture(
      'bats',
      [
        bat(24, 108, 1.1),
        bat(206, 114, 1.3),
        bat(228, 106, 0.8),
        bat(248, 117, 1),
      ],
      { outward: [0, -1, 0] },
    ),
    fixture('door-tape', [
      box(220, 1.5, 58, 34, 0.6, 5, (_, u, v) =>
        (u + v) % 8 < 4 ? ORANGE : NIGHT,
      ),
    ]),
  ],
  weather: {
    colors: [ORANGE, 0xffc04a, SLIME, 0xb07af0],
    count: 90,
    fall: -9,
    sway: 10,
    size: 1,
    blinks: true,
  },
}
