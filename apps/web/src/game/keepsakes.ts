import { type Actor, fixture } from './actor'
import { HANG, SHOW } from './furniture'
import { INK, noise, shade } from './paint'
import {
  boundsOf,
  box,
  drum,
  dual,
  glow,
  type Paint,
  type Painter,
  type Part,
  slab,
  SOUTH,
  TOP,
} from './parts'

// Cuts shapes out of a logo: `points` are in the coordinates of its own file, as in an SVG.
const cutter =
  (scale: number, middle: number, bottom: number, lift = 0) =>
  (points: string, y: number, depth: number, paint: Paint) =>
    slab(
      points.split(' ').map((point) => {
        const [x, down] = point.split(',').map(Number)
        return [(x - middle) * scale, (bottom - down) * scale + lift] as const
      }),
      y,
      depth,
      paint,
    )

// The front ignores the light: the exact color of the brand by day, a dimmer one by night.
const flatColor = (color: number) => dual(glow(color), glow(shade(color, 0.7)))

const brand =
  (color: number): Painter =>
  (face) =>
    face === SOUTH ? flatColor(color) : color

const stand = drum(0, 0, 0, 4.6, 4, 2, INK.soot)

const BEAR = brand(0xffbf0f)

// The four scratches of a claw across a ball.
function bearStudio(): readonly Part[] {
  const cut = cutter(0.0285, 320, 556, 1)
  return [
    stand,
    ...[
      '130,138 201,164 201,136 314,190 377,233 431,276 496,342 535,390 550,304 528,229 480,167 413,120 336,92 257,84 186,98',
      '237,202 237,232 173,211 101,197 90,255 181,264 254,282 253,258 312,280 411,336 452,367 517,429 533,395 488,349 389,277 301,229',
      '295,342 207,325 92,329 111,397 168,388 229,387 223,365 258,366 323,378 380,398 429,422 492,466 514,434 438,378 335,326 289,309',
      '261,408 267,432 197,439 143,454 177,493 217,524 261,545 307,556 355,554 402,540 448,512 490,469 428,438 392,425 327,412',
    ].map((points) => cut(points, -2, 4, BEAR)),
  ]
}

const FORK = brand(0xebff11)

function forkIt(): readonly Part[] {
  const cut = cutter(0.084, 130, 187)
  return [
    '136,187 136,117 66,187 48,169 118,99 48,99 48,73 146,73 162,89 162,187',
    '187,73 212,73 212,142 187,142',
    '187,162 212,162 212,187 187,187',
  ].map((points) => cut(points, -2, 4, FORK))
}

const CLAUDE = brand(0xd97757)

const claude = (): readonly Part[] => [
  stand,
  cutter(0.059, 124, 242, 1)(
    '52,163 99,137 99,133 17,130 11,129 6,122 11,115 100,122 26,67 24,57 31,50 41,51 98,93 63,31 61,17 68,7 82,7 86,11 125,96 133,23 137,14 144,10 154,19 142,89 188,37 193,33 203,33 211,44 207,55 168,110 232,99 240,102 238,114 162,132 229,137 242,148 241,153 229,159 161,144 216,195 217,201 214,205 160,165 188,208 187,222 175,223 136,163 128,235 118,242 109,230 123,156 86,205 65,224 58,221 59,214 109,148 47,189 36,190 31,185 31,178',
    -1.5,
    3,
    CLAUDE,
  ),
]

// The washed sky of the logo: nearly white at the top, a blue wave at the bottom left.
const sky: Painter = (face, u, v) => {
  if (face !== SOUTH) return INK.paper
  const wash = v - u * 0.35 + noise(Math.floor(u / 3), v, 4) * 2.4
  if (wash > 11) return flatColor(0x8ccbf0)
  if (wash > 8) return flatColor(0xb4e0fa)
  return flatColor(wash > 4 ? 0xd9f1fd : 0xf6fcff)
}

function peinture(): readonly Part[] {
  const cut = cutter(0.068, 150, 250)
  return [
    cut('52,52 248,52 248,250 52,250', -1.5, 2, sky),
    ...[
      '75,75 225,75 225,190 204,190 204,96 96,96 96,190 75,190',
      '137,136 164,136 204,225 179,225 150,157 122,225 97,225',
    ].map((points) => cut(points, 0.5, 1, brand(0x17151f))),
  ]
}

const trophy = (color: number): readonly Part[] => [
  drum(0, 0, 0, 5, 4.4, 3, INK.walnut),
  drum(0, 0, 3, 1.4, 1.4, 4, INK.star),
  drum(0, 0, 7, 2.6, 5, 8, (face, _, v) =>
    face === TOP ? INK.grape : v > 2 && v < 5 ? color : INK.star,
  ),
]

const INSA = 0xe42713

function insa(): readonly Part[] {
  const cut = cutter(0.145, 69, 65)
  return [
    ...[
      '6,16 19,16 19,65 6,65',
      '23,16 37,16 44.5,45 45.5,45 45.5,16 57,16 57,65 43.5,65 35.5,36 34,36 34,65 23,65',
      '92.5,30 92,24 89,18.5 84,16 76,15 68,17 62,22 60.5,29 61,36 64,41 70,44.5 77,47.5 80.5,50 81.5,53 80,57 76.5,58.5 73,57 72,51 60,51 61,57 64,62 70,65 77,65.5 85,64 90.5,60 93,54 93,48 90,42 85,38 77,34.5 73,31.5 72,27.5 73.5,24 76.5,22.8 79.5,24.5 81,30',
      '112.5,16 120.5,16 132,65 119,65 117.5,56 106.5,56 105.5,65 93,65 104.5,16 112.5,16 112.5,25 108.5,47 116.5,47 112.5,25',
    ].map((points) => cut(points, 1, 0.8, INSA)),
    cut('124,16 132,16 132,52', 1, 0.8, 0x58585a),
  ]
}

const ALMERIA = 0x316094

const MOTTO = '·IN LUMINE SAPIENTIA·UNIVERSITAS ALMERIENSIS'

// Around the middle of the seal, clockwise from the top; a full turn is 1.
const around = (reach: number, turn: number) =>
  [
    Math.sin(turn * Math.PI * 2) * reach,
    8 + Math.cos(turn * Math.PI * 2) * reach,
  ] as const

const ring = (reach: number, from: number, to: number) =>
  [...Array(33).keys()].map((step) =>
    around(reach, from + ((to - from) * step) / 32),
  )

const face = cutter(0.035, 390, 430, 8)

// The sun of Portocarrero in its ring.
function almeria(): readonly Part[] {
  const rays = [...Array(20).keys()].map((index) => {
    const at = (reach: number, side: number) =>
      around(reach, (index + side) / 20)
    return slab(
      [
        at(2.5, 0),
        at(3.8, -0.3),
        at(5, -0.34),
        at(5.4, 0),
        at(5, 0.34),
        at(3.8, 0.16),
      ],
      1,
      0.3,
      ALMERIA,
    )
  })
  const letters = [...MOTTO].flatMap((letter, index) => {
    if (letter === ' ') return []
    const at = (reach: number, side: number) =>
      around(reach, (index + side) / MOTTO.length - 0.25)
    const tall = letter === '·' ? 0.2 : 0.45
    return slab(
      [
        at(6.5 - tall, -0.27),
        at(6.5 + tall, -0.27),
        at(6.5 + tall, 0.27),
        at(6.5 - tall, 0.27),
      ],
      1.6,
      0.3,
      INK.paper,
    )
  })
  return [
    slab([...ring(7.2, 0, 1), ...ring(5.7, 1, 0)], 1, 0.6, ALMERIA),
    ...rays,
    ...letters,
    face(
      '330,390 350,350 390,335 440,345 465,385 465,450 440,500 400,520 360,505 330,455',
      1,
      0.6,
      INK.paper,
    ),
    ...[
      '340,395 385,385 385,410 350,415',
      '410,385 460,390 450,412 410,410',
      '392,410 408,410 415,455 378,455',
      '380,472 425,472 415,492 390,492',
      '440,345 485,350 505,420 480,500 430,525 400,520 440,500 465,450 465,385',
    ].map((points) => face(points, 1.6, 0.3, ALMERIA)),
  ]
}

// Writing and a wax seal, for a school without a model.
const diploma = (color: number): readonly Part[] => [
  box(0, 1, 0, 14, 0.3, 10, (_, u, v) => {
    if (Math.hypot(u - 10.5, v - 7) < 2) return color
    return v % 2 && v < 8 && u > 1 && u < 8 ? INK.lilac : INK.paper
  }),
]

type Model = (color: number) => readonly Part[]

// Each one is the logo of its organization, made solid.
const KEEPSAKES: [RegExp, string, Model][] = [
  [/bearstudio/i, 'Claw-marked ball', bearStudio],
  [/fork it/i, 'Neon arrow', forkIt],
  [/peinture/i, 'Painted canvas', peinture],
  [/anthropic/i, 'Claude spark', claude],
]

// Schools hang on the wall: these are flat, to go in a frame.
const DIPLOMAS: [RegExp, string, Model][] = [
  [/insa/i, 'Big red letters', insa],
  [/almer/i, 'Sun of Portocarrero', almeria],
]

type Owner = { id: string; name: string; color: number; isSchool: boolean }

const modelOf = ({ name, isSchool }: Pick<Owner, 'name' | 'isSchool'>) =>
  (isSchool ? DIPLOMAS : KEEPSAKES).find(([word]) => word.test(name)) ??
  (isSchool
    ? (['', 'Diploma', diploma] as const)
    : (['', 'Trophy', trophy] as const))

export const keepsakeName = (owner: Pick<Owner, 'name' | 'isSchool'>) =>
  modelOf(owner)[1]

// Side by side with even gaps, the most recent on the left as seen from the room.
function onShelf(owners: readonly Owner[]): Actor[] {
  const models = owners.map((owner) => {
    const parts = modelOf(owner)[2](owner.color)
    const [left, , , right] = boundsOf(parts)
    return { parts, left, width: right - left }
  })
  const taken = models.reduce((sum, { width }) => sum + width, 0)
  const gap = (SHOW.y1 - SHOW.y0 - taken) / owners.length
  let from = SHOW.y1 - gap / 2
  return models.map(({ parts, left, width }, index) => {
    const y = from + left
    from -= width + gap
    return fixture(`keepsake:${owners[index].id}`, parts, {
      x: SHOW.x,
      y,
      z: SHOW.z,
      turn: 3,
    })
  })
}

const FRAME = { margin: 2.6, border: 1.2, gap: 2 }

// One above the other next to the shelf, the most recent at the top.
function onWall(owners: readonly Owner[]): Actor[] {
  const { margin, border, gap } = FRAME
  let top = HANG.top
  return owners.map((owner) => {
    const drawing = modelOf(owner)[2](owner.color)
    const [left, , low, right, , high] = boundsOf(drawing)
    const [x, z] = [left - margin, low - margin]
    const width = right - left + margin * 2
    const height = high - low + margin * 2
    const parts = [
      box(x + 1, 0, z + 1, width - 2, 1, height - 2, INK.paper),
      box(x, 0, z, width, 2.2, border, INK.walnut),
      box(x, 0, z + height - border, width, 2.2, border, INK.walnut),
      box(x, 0, z, border, 2.2, height, INK.walnut),
      box(x + width - border, 0, z, border, 2.2, height, INK.walnut),
      ...drawing,
    ]
    const place = { y: HANG.y + (left + right) / 2, z: top - height - z }
    top -= height + gap
    return fixture(`keepsake:${owner.id}`, parts, {
      ...place,
      turn: 3,
      outward: [-1, 0, 0],
    })
  })
}

export const keepsakes = (owners: readonly Owner[]): Actor[] => [
  ...onShelf(owners.filter(({ isSchool }) => !isSchool)),
  ...onWall(owners.filter(({ isSchool }) => isSchool)),
]
