import { type Actor, fixture } from './actor'
import { DESK, SCREEN, SHELF, SHOW } from './furniture'
import { art, byFace, INK, shade } from './paint'
import {
  ball,
  box,
  drum,
  EAST,
  glow,
  type Paint,
  type Painter,
  type Part,
  SOUTH,
  TOP,
} from './parts'

const COVERS = [
  INK.violet,
  INK.cyan,
  INK.star,
  INK.plum,
  INK.blue,
  INK.navy,
  INK.pink,
]

const hash = (text: string) =>
  [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)

export const coverOf = (index: number) => COVERS[index % COVERS.length]

const BOOK_ROWS = [SHELF.rows[2], SHELF.rows[1]]

// Left to right as seen from the room, which is decreasing `y` on this wall.
export function book(slug: string, index: number): Actor {
  const perRow = 6
  const thick = 8 + (hash(slug) % 3)
  const tall = 21 + (hash(slug) % 4)
  const color = coverOf(index)
  const place = {
    x: 13,
    y: SHELF.y1 - 10 - (index % perRow) * 11,
    z: BOOK_ROWS[Math.floor(index / perRow)] ?? SHELF.rows[1],
  }
  const spine: Paint = (_, u, v) => {
    if (v === 2 || v === 3 || v === tall - 4) return 0xf4d58a
    const label = v > 5 && v < 15 && u > 1 && u < thick - 2
    if (label) return v % 2 && (v + u) % 5 ? shade(color, 0.6) : INK.paper
    return u === 0 ? shade(color, 1.2) : color
  }
  return fixture(
    `book:${slug}`,
    [
      box(-8, -thick / 2, 0, 16, thick, tall, (face, u, v) => {
        if (face === EAST) return spine(face, u, v)
        if (face === TOP)
          return v === 0 || v >= thick - 1 || u > 14 ? color : INK.paper
        return color
      }),
    ],
    place,
  )
}

export function tape(slug: string, index: number): Actor {
  const color = coverOf(index + 1)
  return fixture(
    `tape:${slug}`,
    [
      box(-9, -3, 0, 18, 6, 20, (face, u, v) => {
        if (face !== EAST) return INK.soot
        if (v < 2 || v > 17) return color
        if (v > 3 && v < 15 && u > 0 && u < 5)
          return v % 3 === 2 && u < 4 ? shade(INK.paper, 0.7) : INK.paper
        return INK.soot
      }),
    ],
    { x: 18, y: 151 - index * 7, z: 5 },
  )
}

const ICONS: Record<string, readonly string[]> = {
  mail: [
    'aaaaaaaa',
    'abwwwwba',
    'awbwwbwa',
    'awwbbwwa',
    'awwwwwwa',
    'awwwwwwa',
    'aaaaaaaa',
  ],
  car: [
    '........',
    '..wwww..',
    '.wbwbww.',
    'aaaaaaaa',
    'aaaaaaaa',
    '.kk..kk.',
    '........',
  ],
  gift: [
    '.ww..ww.',
    '..wwww..',
    'aaawwaaa',
    'bbbwwbbb',
    'aaawwaaa',
    'aaawwaaa',
    'aaawwaaa',
  ],
  window: [
    'aaaaaaaa',
    'awawaaaa',
    'wwwwwwww',
    'wbbwaaaw',
    'wbbwwwww',
    'wbbwaaaw',
    'wwwwwwww',
  ],
  app: [
    '.aaaaaa.',
    'aawwwwaa',
    'awaaaawa',
    'awaawawa',
    'awawaawa',
    'aawwwwaa',
    '.aaaaaa.',
  ],
}

const ICON_BY_WORD: [RegExp, string][] = [
  [/mail|inbox/i, 'mail'],
  [/carpool|ride/i, 'car'],
  [/gift|wish/i, 'gift'],
  [/\bui\b|starter/i, 'window'],
]

export function icon(slug: string, about: string, index: number): Actor {
  const name = ICON_BY_WORD.find(([word]) => word.test(about))?.[1] ?? 'app'
  const color = coverOf(index)
  const palette = {
    a: glow(shade(color, 1.15)),
    b: glow(shade(color, 0.7)),
    w: glow(INK.paper),
    k: glow(INK.soot),
  }
  const column = index % 4
  const row = Math.floor(index / 4)
  return fixture(
    `icon:${slug}`,
    [
      box(0, 0, 0, 8, 0.6, 7, (_, u, v) =>
        art(ICONS[name], palette, -1)(SOUTH, u, v),
      ),
    ],
    {
      x: SCREEN.x + 5 + column * 12,
      y: SCREEN.y + 0.5,
      z: SCREEN.z + SCREEN.height - 11 - row * 10,
    },
  )
}

const bear: readonly Part[] = [
  ball(0, 0, 6, 5.5, 5.5, 6, 0xa86b42),
  ball(1.5, 1.5, 5.5, 4.4, 4.4, 4.6, 0xd9a877),
  ball(0, 0, 14.5, 5, 5, 4.8, 0xa86b42),
  ball(-3.5, 3.5, 18.5, 2, 2, 2, 0x8a5433),
  ball(3.5, -3.5, 18.5, 2, 2, 2, 0x8a5433),
  ball(3, 3, 13.5, 2.4, 2.4, 2, 0xe7c79b),
  ball(4.6, 4.6, 14.5, 0.9, 0.9, 0.9, INK.soot),
  ball(1.6, 4.6, 16, 0.8, 0.8, 0.8, INK.soot),
  ball(4.6, 1.6, 16, 0.8, 0.8, 0.8, INK.soot),
  ball(-3, 5, 7, 2, 2, 3.2, 0x8a5433),
  ball(5, -3, 7, 2, 2, 3.2, 0x8a5433),
  ball(1, 6, 1.8, 2.5, 2.5, 2, 0x8a5433),
  ball(6, 1, 1.8, 2.5, 2.5, 2, 0x8a5433),
  box(-4, -4, 9.6, 8, 8, 1.6, 0xffbf0f),
]

const fork: readonly Part[] = [
  box(-6, -5, 0, 12, 10, 4, byFace(INK.soot, INK.soot)),
  box(-3, 5, 1, 6, 0.6, 2, 0xebff11),
  box(-1, -1, 4, 2, 2, 9, 0xd8ea20),
  box(-5, -1, 12, 10, 2, 2, 0xd8ea20),
  box(-5, -1, 14, 2, 2, 7, 0xebff11),
  box(-1, -1, 14, 2, 2, 7, 0xebff11),
  box(3, -1, 14, 2, 2, 7, 0xebff11),
]

const diploma: readonly Part[] = [
  box(-7, -3, 0, 14, 6, 2, INK.walnut),
  box(-8, -1, 2, 16, 2, 16, (face, u, v) => {
    if (face !== SOUTH) return INK.bark
    if (u < 1 || v < 1 || u > 14 || v > 14) return INK.star
    if (Math.hypot(u - 11, v - 11) < 2.4) return INK.violet
    if (v === 4 && u > 3 && u < 12) return INK.navy
    return v > 5 && v < 13 && v % 2 === 0 && u > 2 && u < 9
      ? shade(INK.paper, 0.72)
      : INK.paper
  }),
]

const cactus = (pot: number): readonly Part[] => [
  drum(0, 0, 0, 4.5, 6, 7, (face, _, v) =>
    face === TOP
      ? INK.lilac
      : v < 2
        ? shade(pot, 1.18)
        : v === 4
          ? INK.mist
          : pot,
  ),
  drum(0, 0, 7, 3.2, 3.2, 11, (_, u) => (u % 2 ? 0x5a8a50 : 0x6fa35f)),
  ball(0, 0, 18, 3.2, 3.2, 2.6, 0x6fa35f),
  box(-1, 3, 11, 2, 4, 2, 0x5a8a50),
  drum(0, 6.4, 11, 1.6, 1.6, 5, 0x6fa35f),
  ball(0, 6.4, 16, 1.6, 1.6, 1.4, 0x6fa35f),
  ball(0.6, 0.6, 20.6, 1.5, 1.5, 1.3, INK.pink),
]

const paintPot = (color: number): readonly Part[] => [
  drum(0, 0, 0, 6.5, 6.5, 12, (face, u, v) => {
    if (face === TOP) return Math.hypot(u - 6, v - 6) > 5.4 ? INK.silver : color
    if (v < 2 || v > 9) return INK.steel
    return u > -1 && u < 3 && v < 7 ? color : INK.paper
  }),
  box(-1, -2, 12, 2, 2, 9, INK.oak),
  box(-1.5, -2.5, 10, 3, 3, 4, INK.steel),
  drum(6, 7, 0, 3.6, 3.4, 0.8, color),
]

const spark = (color: number): readonly Part[] => {
  const rays = [...Array(8).keys()].flatMap((index) => {
    const angle = (index / 8) * Math.PI * 2
    return [2, 3.6, 5.2, 6.8].map((reach, step) =>
      ball(
        Math.cos(angle) * reach * 0.94,
        0,
        12.5 + Math.sin(angle) * reach,
        1.5 - step * 0.18,
        1.3,
        1.5 - step * 0.18,
        step === 3 ? shade(color, 1.18) : color,
      ),
    )
  })
  return [
    drum(0, 0, 0, 5, 4, 3, INK.soot),
    drum(0, 0, 3, 0.9, 0.9, 5, INK.steel),
    ball(0, 0, 12.5, 2.6, 1.7, 2.6, color),
    ...rays,
  ]
}

const trophy = (color: number): readonly Part[] => [
  drum(0, 0, 0, 5, 4.4, 3, INK.walnut),
  drum(0, 0, 3, 1.4, 1.4, 4, INK.star),
  drum(0, 0, 7, 2.6, 5, 8, (face, _, v) =>
    face === TOP ? INK.grape : v > 2 && v < 5 ? color : INK.star,
  ),
]

const KEEPSAKES: [RegExp, string, (color: number) => readonly Part[]][] = [
  [/bearstudio/i, 'Teddy bear', () => bear],
  [/fork it/i, 'Golden fork', () => fork],
  [/insa/i, 'Diploma', () => diploma],
  [/almer/i, 'Cactus from the desert', () => cactus(INK.violet)],
  [/peinture/i, 'Pot of paint', paintPot],
  [/anthropic/i, 'Little spark', spark],
]

const keepsakeOf = (organization: string) =>
  KEEPSAKES.find(([name]) => name.test(organization)) ??
  (['', 'Trophy', trophy] as const)

export const keepsakeName = (organization: string) =>
  keepsakeOf(organization)[1]

// Side by side on the shelf, the most recent on the left as seen from the room.
export function keepsake(
  id: string,
  organization: string,
  color: number,
  index: number,
  count: number,
): Actor {
  const gap = (SHOW.y1 - SHOW.y0) / count
  return fixture(`keepsake:${id}`, keepsakeOf(organization)[2](color), {
    x: SHOW.x,
    y: SHOW.y1 - (index + 0.5) * gap,
    z: SHOW.z,
    turn: 3,
  })
}

const FUR = 0xe09a52
const STRIPE = 0xb86f34

const catBody: readonly Part[] = [
  ball(-1, 0, 5.5, 11, 9, 5.8, (_, u, v) =>
    (Math.floor(u) + 40) % 6 < 2 && v < 7 ? STRIPE : FUR,
  ),
  ball(3, 8, 2.4, 9, 3, 2.4, STRIPE),
  ball(-6, 7, 2.6, 4, 3.4, 2.6, STRIPE),
  ball(12, 5, 2.2, 3, 2.6, 2.2, INK.mist),
]

function catHead(): readonly Part[] {
  const [x, y, z] = [8, 9, 6]
  return [
    ball(x, y, z, 5.6, 5.6, 5, FUR),
    drum(x - 3.4, y + 3.4, z + 3, 2.2, 0, 5, STRIPE),
    drum(x + 3.4, y - 3.4, z + 3, 2.2, 0, 5, STRIPE),
    ball(x + 3.4, y + 3.4, z - 1.4, 2.6, 2.6, 2, INK.mist),
    ball(x + 5.3, y + 5.3, z - 0.4, 0.8, 0.8, 0.7, INK.pink),
    ball(x + 2, y + 5, z + 1, 0.8, 0.8, 0.8, INK.soot),
    ball(x + 5, y + 2, z + 1, 0.8, 0.8, 0.8, INK.soot),
  ]
}

const BED = { x: 126, y: 158, z: 1 }

export const cat = (): Actor[] => [
  fixture('cat', catBody, BED),
  fixture('cat-head', catHead(), BED),
]

const duck: readonly Part[] = [
  ball(0, 0, 3.4, 5, 4, 3.4, 0xf4c63d),
  ball(-4, 0, 5, 2, 2, 1.6, 0xe0ad2c),
  ball(2, 0, 8.4, 3, 3, 3, 0xf4c63d),
  ball(5, 0, 7.8, 1.8, 1.5, 0.8, 0xe2763a),
  ball(3.6, 2.2, 9.2, 0.7, 0.7, 0.8, INK.soot),
  ball(3.6, -2.2, 9.2, 0.7, 0.7, 0.8, INK.soot),
]

// Without its lids, a drum shows its inside.
const hollow =
  (color: number, base = color): Painter =>
  (face, _, v) =>
    face !== SOUTH ? -1 : v > 4 ? base : color

const mug: readonly Part[] = [
  drum(0, 0, 0, 3.7, 4.3, 8, hollow(INK.paper, INK.violet)),
  drum(0, 0, 8, 4.3, 3.4, 0.3, hollow(INK.paper)),
  drum(0, 0, 6.8, 3.4, 3.4, 1.5, hollow(INK.lilac)),
  drum(0, 0, 6.8, 3.4, 3.4, 0.2, 0x5b3626),
  box(3.6, -0.8, 5.6, 2.8, 1.6, 1.2, INK.paper),
  box(6.4, -0.8, 2.2, 1.2, 1.6, 4.6, INK.paper),
  box(3.6, -0.8, 2.2, 2.8, 1.6, 1.2, INK.paper),
]

const gamepad: readonly Part[] = [
  box(-7, -4, 0, 14, 8, 3, (face, u, v) => {
    if (face !== TOP) return shade(INK.plum, 0.9)
    if ((u === 3 && v > 1 && v < 6) || (v === 3 && u > 1 && u < 6))
      return INK.soot
    if ((u === 10 && v === 4) || (u === 12 && v === 2)) return INK.star
    return INK.plum
  }),
]

const fern: readonly Part[] = [
  drum(0, 0, 0, 4, 5, 7, (face, _, v) =>
    face === TOP ? INK.bark : v === 3 ? INK.mist : INK.cyan,
  ),
  ...[...Array(9).keys()].flatMap((index) => {
    const angle = index * 2.4
    return [1.5, 3.2, 4.8].map((reach, step) =>
      ball(
        Math.cos(angle) * reach,
        Math.sin(angle) * reach,
        9 + step * 2.2 - (index % 3),
        1.7,
        1.7,
        1.2,
        index % 2 ? 0x6b9a55 : 0x7fb066,
      ),
    )
  }),
]

// Decoration, always in the same place.
export const toys = (): Actor[] => [
  fixture('mug', mug, { x: 118, y: 19, z: DESK.z }),
  fixture('duck', duck, { x: 112, y: 32, z: DESK.z, turn: 1 }),
  fixture('gamepad', gamepad, { x: 122, y: 118, z: 1 }),
  fixture('fern', fern, { x: 184, y: 12, z: 34 }),
]
