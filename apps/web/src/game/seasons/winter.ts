import { fixture } from '../actor'
import { INK, noise, shade } from '../paint'
import { ball, box, drum, type Painter, type Part, tilted, Y } from '../parts'
import { GREENS, houseplant } from '../plants'
import { litter, scarf } from './props'
import type { Season } from './season'

const SNOW = 0xf2f7ff
const COAL = 0x32334c

const powder: Painter = (_, u, v) => (noise(u, v, 15) > 0.85 ? 0xdbe8fb : SNOW)

// Faces the middle of what the visitor sees, along the diagonal of the floor.
function snowman(): Part[] {
  const [x, y] = [222, 156]
  const ahead = (reach: number, aside: number, z: number, size: number) =>
    ball(
      x + (reach + aside) * Math.SQRT1_2,
      y + (reach - aside) * Math.SQRT1_2,
      z,
      size,
      size,
      size,
      COAL,
    )
  const carrot = [0, 1, 2, 3].map((step) => {
    const out = 6.6 + step * 1.4
    const size = 1.6 - step * 0.3
    const at = out * Math.SQRT1_2
    return ball(x + at, y + at, 41, size, size, size, 0xf08a3c)
  })
  return [
    ball(x, y, 10, 14, 14, 11.5, powder),
    ball(x, y, 27, 10, 10, 9, powder),
    ball(x, y, 41, 7.4, 7.4, 7, powder),
    ahead(6.4, -2.6, 43.4, 1.1),
    ahead(6.4, 2.6, 43.4, 1.1),
    ahead(9.6, 0, 30, 1.1),
    ahead(9.8, 0, 25.6, 1.1),
    ...carrot,
    drum(x, y, 33, 8, 7.4, 3.6, (_, u) => (u % 6 < 3 ? 0xd84a58 : INK.paper)),
    drum(x, y, 46, 9, 9, 1.2, COAL),
    drum(x, y, 47, 6, 6, 9, (_, __, v) => (v > 5 ? 0xd84a58 : COAL)),
    ...[-1, 1].flatMap((side) =>
      [1, 2, 3, 4, 5].map((step) => {
        const reach = side * (8 + step * 2.4)
        return ball(
          x + reach * Math.SQRT1_2,
          y - reach * Math.SQRT1_2,
          28 + step * 1.6,
          1.4,
          1.4,
          1.1,
          0x6b4a52,
        )
      }),
    ),
  ]
}

function sled(): Part[] {
  const [x, y] = [195, 184]
  const runner = (at: number) => [
    box(x, at, 0, 34, 1.6, 1.6, INK.steel),
    tilted(box(x + 33, at, 0, 8, 1.6, 1.6, INK.steel), Y, -50, [x + 33, at, 0]),
    ...[x + 5, x + 26].map((post) => box(post, at, 1.6, 2, 1.6, 5, INK.steel)),
  ]
  return [
    ...runner(y + 1),
    ...runner(y + 14),
    ...[0, 6, 12].map((along) =>
      box(x - 1, y + along, 6.6, 36, 5, 1.6, (_, u, v) =>
        u % 13 === 5 && v === 2 ? 0x8a2f3a : 0xd84a58,
      ),
    ),
  ]
}

const KNIT = 0x4f86d8

const bobbleHat = [
  drum(0, -0.6, 3.8, 5.6, 5.4, 2.4, (_, u) => (u % 2 ? SNOW : 0xd3e2f7)),
  ball(0, -0.6, 6, 4.9, 4.7, 4.4, (_, u, v) =>
    v === 2 || (u + v) % 5 === 0 ? shade(KNIT, 1.3) : KNIT,
  ),
  ball(0, -0.6, 11.4, 2.1, 2.1, 2, SNOW),
]

export const winter: Season = {
  fabric: { main: 0x6b9fdc, deep: 0x3a5fae, trim: SNOW, spark: 0xc6e8ff },
  pennants: [SNOW, 0x6b9fdc, 0xc6e8ff, 0x3a5fae, INK.lilac],
  view: {
    day: {
      sky: [0x86a9e6, 0xa9c6f2, 0xcfe0fa, 0xeef4ff],
      ground: [0xf4f8ff, 0xd4e2fa],
    },
    night: {
      sky: [0x080e26, 0x101a3e, 0x1f2c5c],
      ground: [0x5a68a0, 0x465288],
      planet: { ring: 0xf4f8ff, bands: [0xc6e8ff, 0x8abcf0, 0x5a86d0] },
    },
  },
  plant: () => houseplant(GREENS),
  outfit: { head: bobbleHat, neck: scarf(0xd84a58, SNOW) },
  decor: () => [
    fixture('snowman', snowman()),
    fixture('sled', sled()),
    fixture('snow', [litter([SNOW, 0xdbe8fb], 2, 0.025)]),
  ],
  weather: {
    colors: [0xffffff, 0xdbe8fb],
    count: 240,
    fall: 22,
    sway: 6,
    size: 2,
  },
}
