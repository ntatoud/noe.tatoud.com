import { fixture } from '../actor'
import { INK } from '../paint'
import { ball, drum } from '../parts'
import { GREENS, houseplant } from '../plants'
import {
  balloons,
  balloonWeight,
  birthdayCake,
  gift,
  litter,
  northLights,
  westLights,
} from './props'
import type { Season } from './season'

const CONFETTI = [INK.star, INK.pink, INK.cyan, INK.violet, 0xe0505c, INK.paper]

const partyHat = [
  drum(0, -0.6, 4.8, 4.8, 0.5, 11, (_, u, v) =>
    (u + v) % 6 < 2 ? INK.star : (u + v) % 6 < 4 ? INK.pink : INK.violet,
  ),
  ball(0, -0.6, 16, 1.8, 1.8, 1.8, INK.star),
]

export const birthday: Season = {
  fabric: {
    main: INK.violet,
    deep: INK.grape,
    trim: INK.mist,
    spark: INK.star,
  },
  pennants: CONFETTI,
  view: {
    day: {
      sky: [0x6ba4f6, 0x8bbcfb, 0xb0d4fd, 0xffe2c6],
      ground: [0xd3c4fb, 0xb9a3ee],
    },
    night: {
      sky: [0x090a22, 0x10103a, 0x1d1850],
      ground: [0x393478, 0x2a2660],
      planet: { ring: INK.star, bands: [INK.pink, 0xd765b4, INK.plum] },
    },
  },
  plant: () => houseplant(GREENS),
  outfit: { head: partyHat },
  decor: () => [
    fixture('cake', birthdayCake([208, 160])),
    fixture('balloon-weight', balloonWeight([192, 128])),
    fixture('balloons', balloons([192, 128]), { floats: true }),
    fixture('gifts', [
      ...gift([190, 186], [18, 15, 12], INK.cyan, INK.star),
      ...gift([222, 184], [14, 14, 17], INK.pink, INK.violet),
      ...gift([209, 196], [12, 12, 8], INK.star, 0xe0505c),
    ]),
    fixture('north-lights', northLights(), { outward: [0, -1, 0] }),
    fixture('west-lights', westLights(), { outward: [-1, 0, 0] }),
    fixture('confetti', [litter(CONFETTI, 2, 0.035)]),
  ],
  weather: { colors: CONFETTI, count: 150, fall: 18, sway: 12, size: 2 },
}
