import { INK, noise, shade, byPlace } from '../paint'
import {
  ball,
  box,
  drum,
  dual,
  EAST,
  glow,
  type Painter,
  type Part,
  SOUTH,
  TOP,
  WEST,
} from '../parts'
import { ROOM } from '../space'

type Spot = readonly [x: number, y: number]

export function gift(
  [x, y]: Spot,
  [width, depth, height]: readonly [number, number, number],
  color: number,
  ribbon: number,
  z = 0,
): Part[] {
  const isMiddle = (at: number, size: number) =>
    Math.abs(at + 0.5 - size / 2) < 1.6
  const wrap: Painter = (face, u, v) => {
    const across = face === EAST || face === WEST ? depth : width
    if (isMiddle(u, across) || (face === TOP && isMiddle(v, depth)))
      return ribbon
    return face !== TOP && v === 3 ? shade(color, 0.8) : color
  }
  const [cx, cy, top] = [x + width / 2, y + depth / 2, z + height]
  return [
    box(x, y, z, width, depth, height, wrap),
    ball(cx - 2, cy + 1, top + 1.4, 2.2, 1.4, 1.5, ribbon),
    ball(cx + 2, cy - 1, top + 1.4, 2.2, 1.4, 1.5, shade(ribbon, 0.9)),
  ]
}

const PUMPKIN = 0xe88434

// Carved, it looks at the visitor of the whole room.
function grin(across: number, up: number) {
  const eye = Math.abs(Math.abs(across) - 0.38) * 1.3 + Math.abs(up - 0.18)
  if (eye < 0.24) return true
  const teeth = Math.abs(across * 5) % 1 > 0.5 ? 0.1 : 0
  const smile = across * across * 0.7 - 0.42
  return Math.abs(across) < 0.62 && up > smile && up < smile + 0.24 - teeth
}

export function pumpkin([x, y]: Spot, radius: number, isCarved = false) {
  const tall = radius * 0.8
  const skin = (px: number, py: number, pz: number) => {
    const [dx, dy] = [(px - x) / radius, (py - y) / radius]
    const isFront = dx + dy > 0.3
    if (
      isCarved &&
      isFront &&
      grin((dx - dy) / Math.SQRT2, (pz - tall) / tall - 0.3)
    )
      return dual(0x5a2a1c, glow(0xffd257))
    const rib = Math.abs(Math.sin((Math.atan2(dy, dx) * 9) / 2))
    return rib < 0.24 ? shade(PUMPKIN, 0.78) : PUMPKIN
  }
  return [
    byPlace(ball(x, y, tall, radius, radius, tall, 0), skin),
    drum(x, y, tall * 1.9, 1.6, 1, radius * 0.4, 0x5d7a3a),
  ]
}

// Petals, leaves or confetti on the bare floor, painted on a sheet full of holes.
export function litter(
  colors: readonly number[],
  size: number,
  amount: number,
): Part {
  return box(0, 0, 0, ROOM.x, ROOM.y, 0.3, (face, u, v) => {
    if (face !== TOP) return -1
    const [column, row] = [Math.floor(u / size), Math.floor(v / size)]
    if (noise(column, row, 21) > amount) return -1
    const isCorner = size > 1 && (u + v) % (size * 2) === 0
    return isCorner
      ? -1
      : colors[Math.floor(noise(column, row, 22) * colors.length)]
  })
}

// Around the neck, with one end hanging on the side the visitor sees.
export function scarf(color: number, stripe: number): Part[] {
  const knit: Painter = (_, u, v) => ((u + v) % 4 === 0 ? stripe : color)
  return [
    drum(0, 4.2, 8.2, 7, 6.2, 3.6, knit),
    box(-7.4, 5, 1, 1.8, 3.6, 8, (_, __, v) =>
      v > 5 || v === 2 ? stripe : color,
    ),
  ]
}

const BULBS = [0xe0505c, INK.star, 0x5fc27e, INK.sky, INK.pink]

const bulb = (x: number, y: number, z: number, index: number) => {
  const color = BULBS[index % BULBS.length]
  return ball(x, y, z, 1.6, 1.6, 2, dual(color, glow(shade(color, 1.15))))
}

const drop = (index: number, period: number) =>
  Math.sin(((index % period) / period) * Math.PI) * 4

// Along the top of the wall of the window.
export const northLights = (): Part[] =>
  [...Array(31).keys()].flatMap((index) => {
    const z = ROOM.z - 3 - drop(index, 6)
    return [
      box(index * 8 + 8, 0, z, 8, 0.8, 0.8, INK.bark),
      bulb(index * 8 + 12, 1.6, z - 1.6, index),
    ]
  })

// Along the top of the wall of the bookcase, up to the pennants.
export const westLights = (): Part[] =>
  [...Array(12).keys()].flatMap((index) => {
    const z = ROOM.z - 3 - drop(index, 6)
    return [
      box(0, index * 8 + 8, z, 0.8, 8, 0.8, INK.bark),
      bulb(1.6, index * 8 + 12, z - 1.6, index + 2),
    ]
  })

const BALLOONS = [
  { at: [-9, 5, 58], color: 0xe0505c },
  { at: [8, -6, 63], color: INK.star },
  { at: [-1, -2, 76], color: INK.cyan },
  { at: [10, 9, 74], color: INK.pink },
] as const

export const balloonWeight = ([x, y]: Spot): Part[] => [
  box(x - 3, y - 3, 0, 6, 6, 6, INK.violet),
]

export function balloons([x, y]: Spot): Part[] {
  return BALLOONS.flatMap(({ at: [across, along, z], color }) => [
    ball(x + across, y + along, z, 7, 7, 8.4, (_, u, v) =>
      v > 2 && v < 6 && Math.abs(u - 4) < 2 ? shade(color, 1.4) : color,
    ),
    drum(x + across, y + along, z - 9.6, 1.4, 0.4, 1.6, shade(color, 0.8)),
    // From the weight on the floor to the knot, in short straight pieces.
    ...[...Array(8).keys()].map((step) =>
      box(
        x + (across * step) / 7 - 0.3,
        y + (along * step) / 7 - 0.3,
        5 + ((z - 14.6) * step) / 8,
        0.6,
        0.6,
        (z - 14.6) / 8,
        INK.silver,
      ),
    ),
  ])
}

const wax = (_: number, u: number, v: number) =>
  (u + v) % 3 === 0 ? 0xe0505c : INK.paper

export function birthdayCake([x, y]: Spot): Part[] {
  const cream = (drip: number): Painter => {
    return (face, u, v) => {
      if (face !== SOUTH) return 0xfff4f8
      return v < drip + noise(Math.floor(u / 2), drip) * 3 ? 0xfff4f8 : INK.pink
    }
  }
  const candles = [0, 1, 2, 3, 4].map((index) => {
    const angle = (index / 5) * Math.PI * 2
    return [x + Math.cos(angle) * 4, y + Math.sin(angle) * 4] as const
  })
  return [
    drum(x, y, 0, 9, 9, 2, INK.walnut),
    drum(x, y, 2, 2.4, 2.4, 20, INK.walnut),
    drum(x, y, 22, 17, 17, 3, (face, u, v) =>
      face === TOP
        ? (Math.floor(u / 3) + Math.floor(v / 3)) % 2
          ? INK.paper
          : INK.mist
        : INK.lilac,
    ),
    drum(x, y, 25, 11, 11, 8, cream(2)),
    drum(x, y, 33, 7, 7, 7, cream(1)),
    ...candles.flatMap(([cx, cy]) => [
      box(cx - 0.6, cy - 0.6, 40, 1.2, 1.2, 5, wax),
      ball(cx, cy, 46.4, 0.9, 0.9, 1.6, glow(INK.star)),
    ]),
  ]
}
