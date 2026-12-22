import { type Actor, fixture } from './actor'
import { DESK, SCREEN, SHELF } from './furniture'
import { art, INK, shade } from './paint'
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
