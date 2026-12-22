import { fixture } from '../actor'
import { INK, shade } from '../paint'
import { ball, box, drum, type Part } from '../parts'
import { christmasTree } from '../plants'
import { gift, northLights, westLights } from './props'
import type { Season } from './season'

const RED = 0xc8404c
const GREEN = 0x3f8a5c
const SNOW = 0xf6f8ff

// Around the porthole of the door.
function wreath(): Part[] {
  const [x, z] = [236.5, 76]
  return [
    ...[...Array(14).keys()].map((index) => {
      const angle = (index / 14) * Math.PI * 2
      const at = [x + Math.cos(angle) * 9, 3, z + Math.sin(angle) * 9] as const
      return ball(...at, 3, 1.8, 3, index % 2 ? GREEN : shade(GREEN, 1.2))
    }),
    ...[0.4, 1.7, 2.8, 4.1, 5.6].map((angle) =>
      ball(
        x + Math.cos(angle) * 9,
        4.8,
        z + Math.sin(angle) * 9,
        1.1,
        0.9,
        1.1,
        RED,
      ),
    ),
    ball(x - 3, 5, z - 9, 3, 1.2, 2, RED),
    ball(x + 3, 5, z - 9, 3, 1.2, 2, RED),
    ball(x, 5.4, z - 9, 1.2, 1.2, 1.2, shade(RED, 0.8)),
  ]
}

const gifts = (): Part[] => [
  ...gift([196, 148], [24, 20, 16], RED, INK.star),
  ...gift([202, 152], [13, 12, 9], INK.sky, SNOW, 16),
  ...gift([226, 164], [17, 17, 11], GREEN, SNOW),
  ...gift([200, 176], [18, 12, 8], INK.violet, INK.star),
  ...gift([66, 190], [12, 10, 8], INK.star, RED),
  ...gift([69, 203], [10, 9, 12], INK.cyan, SNOW),
]

const santaHat = [
  drum(0, -0.6, 4, 5.4, 5.2, 2.2, SNOW),
  drum(0, -0.6, 6, 4.4, 2.6, 5, RED),
  ball(0.6, -0.6, 11.2, 2.6, 2.4, 2, RED),
  ball(2.4, -0.6, 12, 1.8, 1.7, 1.5, shade(RED, 0.9)),
  ball(4.4, -0.6, 11.6, 1.8, 1.8, 1.8, SNOW),
]

export const christmas: Season = {
  fabric: { main: RED, deep: 0x2f6b4a, trim: SNOW, spark: INK.star },
  pennants: [RED, SNOW, GREEN, INK.star, SNOW],
  view: {
    day: {
      sky: [0x6f97e6, 0x97b8f2, 0xc6d8fb, 0xffe0dc],
      ground: [0xf4f8ff, 0xd4e2fa],
    },
    night: {
      sky: [0x070b22, 0x0f1638, 0x1c2654],
      ground: [0x5a68a0, 0x465288],
      planet: { ring: INK.star, bands: [0xf08088, RED, 0x8f2a3c] },
    },
  },
  plant: christmasTree,
  outfit: { head: santaHat },
  decor: () => [
    fixture('gifts', gifts()),
    fixture('wreath', wreath(), { outward: [0, -1, 0] }),
    fixture('north-lights', northLights(), { outward: [0, -1, 0] }),
    fixture('west-lights', westLights(), { outward: [-1, 0, 0] }),
    fixture('door-ribbon', [
      box(220, 1.5, 50, 34, 0.5, 3, RED),
      box(235, 1.5, 0, 3, 0.5, 64, RED),
    ]),
  ],
  weather: {
    colors: [0xffffff, 0xe4ebff],
    count: 180,
    fall: 15,
    sway: 8,
    size: 2,
  },
}
