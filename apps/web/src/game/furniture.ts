import { type Actor, fixture } from './actor'
import { CHANNELS, FM } from './channels'
import { deskChair } from './desk-chair'
import { WINDOW } from './light'
import { art, byFace, framed, INK, noise, planks, shade, wood } from './paint'
import {
  ball,
  box,
  drum,
  dual,
  EAST,
  glow,
  type Paint,
  type Painter,
  type Part,
  SOUTH,
  tilted,
  TOP,
  type Vector,
  Y,
} from './parts'
import { ROOM } from './space'

const WALL = 6
const WAINSCOT = 36

// A big star or a small one in each square of the wallpaper.
function starAt(u: number, v: number) {
  const row = Math.floor(v / 14)
  const across = u + (row % 2) * 9
  const isBig = (Math.floor(across / 18) + row) % 3 === 0
  const x = Math.abs((across % 18) - 9)
  const y = Math.abs((v % 14) - 7)
  return isBig ? (x === 0 && y < 3) || (y === 0 && x < 3) : x + y === 0
}

function panelling(u: number, z: number) {
  if (z <= 5) return INK.walnut
  if (z === 6) return shade(INK.walnut, 1.2)
  if (z === WAINSCOT) return INK.bark
  if (z > WAINSCOT) return INK.walnut
  const seam = u % 14
  if (seam === 0) return shade(INK.mist, 0.86)
  return seam === 1 ? shade(INK.mist, 1.03) : INK.mist
}

const wallpaper =
  (color: number, motif: number): Painter =>
  (face, u, v) => {
    if (face === TOP) return INK.bark
    const z = ROOM.z - v
    if (z < WAINSCOT + 3) return panelling(u, z)
    return z < ROOM.z - 4 && starAt(u, v) ? motif : color
  }

function floor(): Part[] {
  const boards = planks(INK.oak, 12, 58)
  const slab: Paint = (face, u, v) => {
    if (face === TOP) return boards(face, u, v)
    return v < 2 ? INK.walnut : v < 7 ? INK.bark : shade(INK.bark, 0.8)
  }
  return [
    box(-WALL, -WALL, -10, ROOM.x + WALL * 2, ROOM.y + WALL * 2, 10, slab),
  ]
}

const paper = wallpaper(0x6f78c9, 0xb9bcf2)

function northWall(): Part[] {
  const isGlass = (u: number, v: number) => {
    const z = ROOM.z - v
    return u >= WINDOW.x0 && u < WINDOW.x1 && z > WINDOW.z0 && z <= WINDOW.z1
  }
  return [
    box(0, -WALL, 0, ROOM.x, WALL, ROOM.z, (face, u, v) =>
      face === SOUTH && isGlass(u, v) ? -1 : paper(face, u, v),
    ),
  ]
}

const wall = (x: number, y: number, width: number, depth: number): Part[] => [
  box(x, y, 0, width, depth, ROOM.z, paper),
]

const isGround = (u: number, v: number, height: number) => {
  const ridge = 3 * Math.sin(u / 7) + 2 * Math.sin(u / 3.1 + 1)
  return v > height - 9 - Math.round(ridge)
}

type Planet = { ring: number; bands: readonly [number, number, number] }

// By day it is only a pale shape in the blue.
const DAY_PLANET: Planet = {
  ring: 0xe9f3ff,
  bands: [0xc9d9ff, 0xb4c8fb, 0xa3b8f6],
}
const NIGHT_PLANET: Planet = {
  ring: INK.star,
  bands: [INK.pink, 0xd765b4, INK.plum],
}

function planetAt(x: number, y: number, { ring, bands }: Planet) {
  const tilt = y + x * 0.35
  const isRing = Math.abs(tilt) < 1 && Math.abs(x) < 13
  const isPlanet = Math.hypot(x, y) < 7.5
  if (isRing && (!isPlanet || tilt > -0.4)) return ring
  if (!isPlanet) return null
  return bands[y < -2 ? 0 : y < 3 ? 1 : 2]
}

// Above the ground, in the pane next to the planet: the sun by day, a crescent by night.
function sunAt(x: number, y: number) {
  const far = Math.hypot(x, y)
  if (far < 5) return 0xfff6c9
  return far < 6.5 ? INK.star : far < 9 ? 0xc9e2ff : null
}

const crescentAt = (x: number, y: number) =>
  Math.hypot(x, y) < 5.5 && Math.hypot(x - 3, y + 2) > 5 ? 0xfff0c2 : null

const CLOUDS = [
  { u: 13, v: 33, width: 9 },
  { u: 36, v: 29, width: 6 },
  { u: 29, v: 4, width: 7 },
]

// Ragged on top, flat below.
function cloudAt(u: number, v: number) {
  for (const cloud of CLOUDS) {
    const across = (u - cloud.u) / cloud.width
    const up = cloud.v - v
    const top =
      5 * Math.sqrt(1 - Math.min(1, across ** 2)) - (u % 5 === 0 ? 1 : 0)
    if (up >= 0 && up < top) return up < 1 ? 0xd9e2ff : 0xfbfaff
  }
  return null
}

function dayAt(u: number, v: number, height: number) {
  if (isGround(u, v, height))
    return noise(Math.floor(u / 4), Math.floor(v / 3), 6) > 0.7
      ? 0xb9a3ee
      : 0xd3c4fb
  const sky =
    v < 12 ? 0x6ba4f6 : v < 24 ? 0x8bbcfb : v < 36 ? 0xb0d4fd : 0xffe2c6
  return (
    cloudAt(u, v) ??
    sunAt(u - 10, v - 11) ??
    planetAt(u - 32, v - 17, DAY_PLANET) ??
    sky
  )
}

function nightAt(u: number, v: number, height: number) {
  if (isGround(u, v, height))
    return noise(Math.floor(u / 4), Math.floor(v / 3), 6) > 0.7
      ? 0x2a2660
      : 0x393478
  const sky = v < 14 ? 0x090a22 : v < 30 ? 0x10103a : 0x1d1850
  const star = noise(u, v, 5)
  return (
    crescentAt(u - 10, v - 11) ??
    planetAt(u - 32, v - 17, NIGHT_PLANET) ??
    (star > 0.975 ? 0xf3efff : star > 0.95 ? 0x6d68b8 : sky)
  )
}

function windowParts(): Part[] {
  const { x0, x1, z0, z1 } = WINDOW
  const width = x1 - x0
  const height = z1 - z0
  const view: Paint = (_, u, v) =>
    dual(glow(dayAt(u, v, height)), glow(nightAt(u, v, height)))
  const frame = byFace(shade(INK.mist, 1.04), INK.mist, INK.lilac)
  const middle = x0 + width / 2
  return [
    box(x0, -5, z0, width, 1, height, view),
    box(x0 - 3, -1, z0 - 3, 3, 3, height + 6, frame),
    box(x1, -1, z0 - 3, 3, 3, height + 6, frame),
    box(x0, -1, z1, width, 3, 3, frame),
    box(x0 - 5, -1, z0 - 5, width + 10, 7, 3, frame),
    box(middle - 1, -3, z0, 2, 3, height, frame),
    box(x0, -3, z0 + height * 0.62, width, 3, 2, frame),
    box(x0 - 14, 2, z1 + 5, width + 28, 2, 2, INK.bark),
    ...[x0 - 12, x1].flatMap((x) => [
      box(x, 1, z0 - 9, 12, 4, height + 14, (face, u, v) =>
        face === TOP
          ? INK.violet
          : u % 4 === 0
            ? shade(INK.violet, 0.8)
            : v > height + 9
              ? INK.mist
              : u % 4 === 1
                ? shade(INK.violet, 1.1)
                : INK.violet,
      ),
    ]),
  ]
}

export const SHELF = { y0: 20, y1: 92, x: 22, rows: [4, 32, 60, 88] }

function bookcase(): Part[] {
  const { y0, y1, x, rows } = SHELF
  const width = y1 - y0
  const body = wood(INK.walnut, 2)
  const parts = [
    box(0, y0, 0, 2, width, 114, shade(INK.walnut, 0.62)),
    box(0, y0, 0, x, 2, 114, body),
    box(0, y1 - 2, 0, x, 2, 114, body),
    box(0, y0 - 1, 114, x + 1, width + 2, 2, wood(shade(INK.walnut, 1.12))),
    box(0, y0, 0, x - 1, width, 2, body),
  ]
  for (const z of rows) parts.push(box(0, y0 + 2, z - 2, x, width - 4, 2, body))
  return parts
}

const MUTED = [0x7d6bb0, 0x5f74a8, 0x9a86c8, 0x5a5585, 0x8a5a9e, 0x6a90b0]

// Set dressing between the real books, dull on purpose.
function oldBooks(): Part[] {
  const parts: Part[] = []
  const row = (z: number, from: number, to: number, seed: number) => {
    let y = from
    for (let index = 0; y < to - 5; index++) {
      const thick = 4 + Math.floor(noise(index, seed) * 4)
      const tall = 15 + Math.floor(noise(index, seed, 2) * 8)
      const color = MUTED[Math.floor(noise(index, seed, 3) * MUTED.length)]
      const spine: Paint = (_, __, v) =>
        v === 3 || v === tall - 4 ? shade(color, 1.35) : color
      parts.push(
        box(4, y, z, 14, thick, tall, byFace(INK.lilac, color, spine, color)),
      )
      y += thick
    }
  }
  row(88, 24, 62, 1)
  row(32, 50, 90, 4)
  row(4, 22, 56, 7)
  return [
    ...parts,
    box(4, 66, 88, 14, 20, 4, byFace(MUTED[2], INK.lilac, INK.lilac)),
    box(5, 67, 92, 13, 18, 4, byFace(MUTED[4], INK.lilac, INK.lilac)),
    ball(11, 76, 101, 5, 5, 5, (_, u, v) =>
      noise(Math.floor(u / 3), Math.floor(v / 3), 9) > 0.5
        ? INK.blue
        : INK.cyan,
    ),
    box(4, 60, 4, 15, 28, 16, (face, u, v) =>
      face === EAST && v > 4 && v < 8 && u > 9 && u < 18
        ? INK.bark
        : (u + v) % 4 < 2
          ? INK.lilac
          : shade(INK.lilac, 0.88),
    ),
  ]
}

export const DESK = { x0: 34, x1: 126, y: 40, z: 44 }

function desk(): Part[] {
  const { x0, x1, y, z } = DESK
  const width = x1 - x0
  const drawer = (face: number, u: number, v: number) => {
    if (face !== SOUTH) return INK.walnut
    if (v % 13 === 0) return INK.bark
    return v % 13 === 6 && u > 8 && u < 14 ? INK.star : INK.walnut
  }
  return [
    box(x0, 0, z - 4, width, y, 4, byFace(planks(INK.oak, 10, 70, 6), INK.oak)),
    box(x0 + 2, 2, 0, 22, y - 6, z - 4, drawer),
    box(x1 - 5, 2, 0, 3, 3, z - 4, INK.walnut),
    box(x1 - 5, y - 6, 0, 3, 3, z - 4, INK.walnut),
    box(x1 - 24, 4, 0, 14, 28, 30, (face, u, v) => {
      if (face !== SOUTH) return INK.soot
      if (u > 2 && u < 11 && v > 3 && v < 8) return INK.steel
      return u === 6 && v === 12 ? glow(0x8ee6a0) : INK.soot
    }),
  ]
}

const MAT = { x: 53, y: 17, width: 60, depth: 22, thick: 0.6 }

// Deep space in blues: a galaxy across it, a ringed planet on the left, stars.
function spaceAt(u: number, v: number) {
  const [x, y] = [u - 6.5, v - 8.5]
  if (Math.abs(y + x * 0.4) < 0.8 && Math.abs(x) < 6) return INK.sky
  if (Math.hypot(x, y) < 4) return y < 0 ? INK.cyan : INK.blue
  if (noise(u, v, 12) > 0.95) return INK.paper
  const far = Math.abs(v - 21 + u * 0.24 + Math.sin(u / 5) * 1.6)
  if (far < 1.6) return INK.sky
  if (far < 3.4) return INK.blue
  return far < 5.6 ? INK.indigo : INK.navy
}

function deskMat(): Part[] {
  const { x, y, width, depth, thick } = MAT
  return [
    box(x, y, DESK.z, width, depth, thick, (face, u, v) => {
      const isRim = u === 0 || v === 0 || u === width - 1 || v === depth - 1
      return face !== TOP || isRim ? INK.cyan : spaceAt(u, v)
    }),
  ]
}

const BLACK = 0x1c1930
const KEYS = 0x3d3958

function deskThings(): Part[] {
  const z = DESK.z + MAT.thick
  return [
    ...deskMat(),
    box(66, 25, z, 32, 10, 2, (face, u, v) => {
      if (face !== TOP || u % 3 === 0 || v % 3 === 0) return BLACK
      if (u === 31) return BLACK
      return noise(Math.floor(u / 3), Math.floor(v / 3), 3) > 0.88
        ? INK.cyan
        : KEYS
    }),
    ball(104.5, 30, z, 2.6, 4, 2.6, BLACK),
    box(104, 27, z + 1.6, 1, 2, 0.9, INK.cyan),
  ]
}

// Sits left of the monitor; its cone is lit from inside at night.
function deskLamp(): Part[] {
  const { z } = DESK
  return [
    drum(45, 24, z, 6, 6, 2, INK.blue),
    box(44, 23, z + 2, 2, 2, 20, INK.indigo),
    drum(45, 24, z + 16, 8, 3, 9, (face) =>
      face === TOP ? INK.indigo : dual(INK.blue, glow(0xf2d98a)),
    ),
  ]
}

export const SCREEN = { x: 57, y: 14, z: 53, width: 54, height: 32 }

const DOCK = [INK.violet, INK.cyan, INK.star, INK.pink, INK.paper]

// Small apps on a bar in the middle.
function dock(u: number) {
  if ((u - 18) % 4 === 3) return glow(0x141638)
  return glow(DOCK[Math.floor((u - 18) / 4)])
}

// A nebula across the desktop, with a few stars.
function wallpaperAt(u: number, v: number) {
  if ((u * 7 + v * 13) % 61 === 0) return glow(0xb9b4ff)
  const wave = v - u * 0.45 + Math.sin(u / 6) * 3
  if (wave > 8) return glow(0x1c2158)
  return glow(wave > 2 ? 0x3a2f8c : wave > -5 ? 0x5a3cae : 0x2a2c74)
}

const desktop: Paint = (_, u, v) =>
  v > 27 && v < 31 && u > 17 && u < 37 ? dock(u) : wallpaperAt(u, v)

const screen = (): Part[] => [
  box(
    SCREEN.x,
    SCREEN.y - 1,
    SCREEN.z,
    SCREEN.width,
    1.5,
    SCREEN.height,
    desktop,
  ),
]

const ARM = { x: 103, elbow: 126, y: 5 }

// From a clamp on the desk out to an elbow beside the screen, then back up behind it.
function monitorArm(): Part[] {
  const { x, elbow, y } = ARM
  const { z } = DESK
  const middle = SCREEN.x + SCREEN.width / 2
  const height = SCREEN.z + SCREEN.height / 2
  const reach = elbow - middle
  const upper = box(middle, y - 1.5, z + 15, reach, 3, 4, INK.silver)
  const rise = Math.atan2(height - z - 17, reach) * (180 / Math.PI)
  return [
    box(x - 5, 0, z, 10, 10, 1.5, INK.soot),
    drum(x, y, z + 1.5, 2, 2, 12, INK.silver),
    drum(x, y, z + 8, 3, 3, 5, INK.soot),
    box(x, y - 1.5, z + 9, elbow - x, 3, 3.5, INK.silver),
    drum(elbow, y, z + 8.5, 2.2, 2.2, 11, (_, __, v) =>
      v > 3 && v < 7 ? INK.soot : INK.silver,
    ),
    tilted(upper, Y, rise, [elbow, y, z + 17]),
    box(middle - 2.5, y - 2, height - 3, 5, 4, 6, INK.soot),
    box(middle - 6, y + 2, height - 6, 12, 4, 12, INK.soot),
  ]
}

function monitor(): Part[] {
  const { x, y, z, width, height } = SCREEN
  return [
    ...monitorArm(),
    box(x - 1, y - 3, z - 1, width + 2, 3, height + 2, (face) =>
      face === SOUTH ? INK.soot : INK.silver,
    ),
  ]
}

export const TV = { x: 18, y: 122, z: 36, width: 72, height: 42 }

// A ringed planet, and the arrow that says there is something to watch.
const picture: Paint = (_, u, v) => {
  const [x, y] = [u - 35.5, v - 20.5]
  if (x > -5 && x < 6 && Math.abs(y) <= (6 - x) / 1.7) return glow(INK.paper)
  const ring = Math.hypot(x + y * 0.5, (y - x * 0.3) * 3.4)
  const isInFront = y > x * 0.3
  if (ring > 23 && ring < 28 && (isInFront || Math.hypot(x, y) > 14))
    return glow(INK.star)
  if (Math.hypot(x, y) < 14) return glow(y - x > 8 ? 0x5a3cae : INK.violet)
  if ((u * 11 + v * 17) % 83 === 0) return glow(0xb9b4ff)
  return glow(v > 30 ? 0x1c2158 : 0x171a48)
}

const tvPicture = (): Part[] => [
  box(TV.x - 1, TV.y, TV.z, 1.5, TV.width, TV.height, picture),
]

function television(): Part[] {
  const { x, y, z, width, height } = TV
  const foot = z - 2
  return [
    box(x - 4, y - 1, z - 1, 4, width + 2, height + 2, (face) =>
      face === EAST ? INK.soot : INK.dusk,
    ),
    ...[y + 12, y + width - 15].map((at) =>
      box(x - 8, at, foot - 2, 12, 3, 3, INK.soot),
    ),
  ]
}

function tvStand(): Part[] {
  const wide = planks(INK.oak, 9, 60, 8)
  return [
    box(0, 118, 26, 32, 80, 4, byFace(wide, INK.oak)),
    box(0, 118, 4, 30, 3, 22, INK.oak),
    box(0, 195, 4, 30, 3, 22, INK.oak),
    box(0, 156, 4, 30, 3, 22, INK.oak),
    box(0, 118, 4, 2, 80, 22, INK.bark),
    box(0, 118, 2, 30, 80, 3, INK.oak),
    ...[120, 192].flatMap((y) => [
      box(2, y, 0, 3, 3, 2, INK.bark),
      box(26, y, 0, 3, 3, 2, INK.bark),
    ]),
  ]
}

// A games console with its pad in front, and a light that says it is on.
function gamesConsole(): Part[] {
  return [
    box(4, 162, 5, 21, 30, 7, (face, u, v) => {
      if (face === TOP)
        return u > 3 && u < 17 && v % 3 === 1 ? INK.lilac : INK.mist
      if (face !== EAST) return INK.lilac
      if (v === 3 && u > 3 && u < 17) return INK.soot
      return v > 1 && v < 5 && u > 21 && u < 25 ? glow(INK.star) : INK.mist
    }),
    box(26, 170, 5, 4, 12, 2, (face, u, v) => {
      if (face !== TOP) return INK.violet
      if (v === 2 || v === 9) return u === 1 || u === 2 ? INK.soot : INK.violet
      return INK.violet
    }),
  ]
}

function cabinet(): Part[] {
  const front: Paint = (face, u, v) => {
    if (face !== SOUTH) return INK.cyan
    const x = u % 28
    const isEdge = x < 2 || x > 25 || v < 3 || v > 26
    if (x === (u < 28 ? 22 : 5) && v > 11 && v < 17) return INK.star
    if (isEdge) return shade(INK.cyan, 1.08)
    return x === 2 || v === 3 ? shade(INK.cyan, 0.78) : shade(INK.cyan, 0.94)
  }
  return [
    box(138, 1, 4, 56, 22, 28, front),
    box(136, 0, 32, 60, 25, 2, byFace(planks(INK.oak, 9, 40, 3), INK.oak)),
    ...[140, 189].flatMap((x) => [
      box(x, 3, 0, 3, 3, 4, INK.bark),
      box(x, 19, 0, 3, 3, 4, INK.bark),
    ]),
  ]
}

const DOOR = { x0: 220, x1: 254 }

function door(): Part[] {
  const { x0, x1 } = DOOR
  const width = x1 - x0
  const leaf: Paint = (face, u, v) => {
    if (face !== SOUTH) return INK.violet
    if (Math.hypot(u - width / 2 + 0.5, (v - 18) * 0.95) < 7)
      return v === 18 || u === width / 2
        ? INK.grape
        : dual(glow(0xa9d2ff), glow(0x181c48))
    const panel = u > 5 && u < width - 6 && v > 52 && v < 84
    if (panel) return u === 6 || v === 53 ? INK.grape : shade(INK.violet, 0.94)
    if (v > 36 && v < 41 && u > 11 && u < width - 12)
      return v === 38 ? INK.soot : INK.star
    return u % 8 === 0 ? shade(INK.violet, 0.93) : INK.violet
  }
  return [
    box(x0 - 4, 0, 0, 4, 3, 98, INK.mist),
    box(x1, 0, 0, 4, 3, 98, INK.mist),
    box(x0 - 4, 0, 94, width + 8, 3, 5, INK.mist),
    box(x0, 0, 0, width, 1.5, 94, leaf),
    ball(x1 - 5, 3, 46, 2, 2, 2, INK.star),
  ]
}

function doormat(): Part[] {
  const width = DOOR.x1 - DOOR.x0
  return [
    box(DOOR.x0 - 2, 10, 0, width + 4, 20, 1, (face, u, v) => {
      const rim = u < 2 || v < 2 || u > width + 1 || v > 17
      if (face !== TOP || rim) return INK.bark
      return noise(u, v, 2) > 0.7 ? 0x7a6cb0 : 0x6b5ea0
    }),
  ]
}

function mailbox(): Part[] {
  const front: Paint = (face, u, v) => {
    if (face !== SOUTH) return INK.grape
    if (v === 4 && u > 1 && u < 12) return INK.soot
    if (v > 7 && v < 15 && u > 2 && u < 11) {
      const flap = Math.abs(u - 6.5) + (v - 8) * 1.1
      return flap > 4.4 && flap < 5.6 ? INK.lilac : INK.paper
    }
    return INK.grape
  }
  return [
    box(201, 0, 52, 14, 8, 20, front),
    box(200, 0, 72, 16, 10, 2, shade(INK.grape, 1.15)),
    box(215, 5, 60, 1, 2, 10, INK.star),
    box(215, 5, 67, 1, 5, 4, INK.star),
    box(204, 5, 68, 8, 1, 7, INK.paper),
  ]
}

const SWATCHES = [
  0xe0d6ff, 0xb79cff, 0x8b62ee, 0x4a2f96, 0xfff0b8, 0xffd257, 0xd99a1e,
  0x7a5210,
]

function poster(): Part[] {
  const print: Paint = (_, u, v) => {
    const column = Math.floor((u - 2) / 5)
    const row = Math.floor((v - 20) / 6)
    const inGrid = v >= 20 && row < 2 && u >= 2 && column < 4
    if (inGrid && (u - 2) % 5 < 4 && (v - 20) % 6 < 5)
      return SWATCHES[row * 4 + column]
    const [x, y] = [Math.abs(u - 11.5), Math.abs(v - 10)]
    const isStar = x + y < 4 || (x < 1 && y < 8) || (y < 1 && x < 8)
    if (isStar) return u < 12 ? shade(INK.star, 1.1) : INK.star
    if (v < 19) return noise(u, v, 9) > 0.96 ? INK.paper : INK.navy
    return INK.paper
  }
  return [box(44, 0, 80, 28, 2, 38, framed(INK.bark, print, 28, 38))]
}

const CLOCK_SLICES = [
  [0, 2, 10],
  [2, 3, 14],
  [5, 8, 18],
  [13, 3, 14],
  [16, 2, 10],
] as const

export function clock(date: Date): Part[] {
  const minutes = date.getMinutes()
  const hours = (date.getHours() % 12) + minutes / 60
  const hand = (turn: number, length: number, u: number, v: number) => {
    const angle = turn * Math.PI * 2
    const along = u * Math.sin(angle) - v * Math.cos(angle)
    const across = u * Math.cos(angle) + v * Math.sin(angle)
    return along > -0.5 && along < length && Math.abs(across) < 0.75
  }
  const face = (x: number, y: number) => {
    const far = Math.hypot(x, y)
    if (far > 7.2) return INK.bark
    if (hand(hours / 12, 4, x, y)) return INK.soot
    if (hand(minutes / 60, 6.2, x, y)) return INK.violet
    const tick = far > 5.8 && (Math.abs(x) < 0.8 || Math.abs(y) < 0.8)
    return tick ? INK.steel : INK.paper
  }
  // Slices from top to bottom: the frame is round, seen from the side too.
  return CLOCK_SLICES.map(([top, height, width]) =>
    box(
      101 - width / 2,
      0,
      114 - top - height,
      width,
      2,
      height,
      (side, u, v) =>
        side === SOUTH ? face(u + 0.5 - width / 2, v + top - 8.5) : INK.bark,
    ),
  )
}

export const SHOW = { x: 8, y0: 140, y1: 208, z: 86 }

// Between the shelf and the bookcase, under the pennants.
export const HANG = { y: 122, top: 110 }

function keepsakeShelf(): Part[] {
  const { y0, y1, z } = SHOW
  const width = y1 - y0
  return [
    box(0, y0, z - 3, 17, width, 3, byFace(wood(INK.oak, 5), INK.oak)),
    box(0, y0 + 10, z - 9, 9, 2, 6, INK.walnut),
    box(0, y1 - 12, z - 9, 9, 2, 6, INK.walnut),
  ]
}

function floorLamp(): Part[] {
  return [
    drum(12, 105, 0, 7, 6, 2, INK.soot),
    drum(12, 105, 2, 1, 1, 54, INK.soot),
    drum(12, 105, 54, 10, 7, 16, (face, _, v) =>
      face === TOP
        ? dual(INK.lilac, glow(0xffe9ae))
        : v === 0 || v > 14
          ? dual(INK.star, glow(0xe89c4a))
          : dual(INK.mist, glow(v > 9 ? 0xffd27a : 0xffe39c)),
    ),
  ]
}

const RADIO = { x: 142, y: 6, z: 34, width: 32, depth: 9, height: 14 }

// The glass in front of the needle, on the south side of the radio: one texel per megahertz.
export const DIAL = {
  x: RADIO.x + 10,
  y: RADIO.y + RADIO.depth,
  z: RADIO.z + 6,
  width: 20,
  height: 6,
}

export const RADIO_MIDDLE = [
  RADIO.x + RADIO.width / 2,
  RADIO.y + RADIO.depth,
  RADIO.z + RADIO.height / 2,
] as const

const CHANNEL_MARKS = CHANNELS.map(({ frequency }) =>
  Math.floor(((frequency - FM.low) / (FM.high - FM.low)) * DIAL.width),
)

// A tick every two megahertz above, the channels below.
function dialAt(across: number, down: number, isOn: boolean) {
  const isTick = down === 0 && across % 2 === 1
  const isChannel = down > 3 && CHANNEL_MARKS.includes(across)
  if (isTick || isChannel) return isOn ? glow(0xc9702e) : INK.oak
  return isOn ? glow(0xffd98a) : INK.lilac
}

export function radio(isOn: boolean): Part[] {
  const { x, y, z, width, depth, height } = RADIO
  const left = DIAL.x - x
  const isWithin = (value: number, low: number, high: number) =>
    value >= low && value < high
  const front: Painter = (_, u, v) => {
    if (isWithin(u, 2, 9) && isWithin(v, 2, 12))
      return (u + v) % 2 ? INK.soot : INK.lilac
    if (isWithin(u, left, left + DIAL.width) && isWithin(v, 2, 2 + DIAL.height))
      return dialAt(u - left, v - 2, isOn)
    if (isWithin(u, 27, 30) && isWithin(v, 9, 12)) return INK.mist
    return v === 10 && isWithin(u, 10, 25) ? INK.grape : INK.violet
  }
  return [
    box(x, y, z, width, depth, height, byFace(INK.violet, front, INK.violet)),
    ...[...Array(14).keys()].map((step) =>
      box(
        x + width - 5 + step * 0.45,
        y + 2,
        z + height + step,
        1,
        1,
        1.5,
        INK.silver,
      ),
    ),
  ]
}

export const radioNeedle = (): Part[] => [
  box(DIAL.x - 0.4, DIAL.y, DIAL.z, 0.8, 0.4, DIAL.height, glow(0xd9405f)),
]

function rug(): Part[] {
  const width = 104
  const depth = 84
  return [
    box(84, 118, 0, width, depth, 1, (face, u, v) => {
      if (face !== TOP) return INK.grape
      if (u < 2 || u > width - 3) return v % 2 ? INK.mist : INK.lilac
      const rim = Math.min(u - 2, width - 3 - u, v, depth - 1 - v)
      if (rim < 4) return INK.grape
      if (rim < 6) return INK.mist
      if (rim < 7) return INK.grape
      const a = Math.abs(((u + 4) % 24) - 12)
      const b = Math.abs(((v + 6) % 24) - 12)
      if (a + b < 4) return INK.star
      if (a + b < 6) return INK.grape
      return a + b > 14 && a + b < 17 ? INK.mist : INK.violet
    }),
  ]
}

const LEAF = [0x5d8a4a, 0x6f9c55, 0x4b7440]

function leaf(
  [x, y, z]: readonly [number, number, number],
  angle: number,
  length: number,
  color: number,
): Part[] {
  return [...Array(length).keys()].map((step) => {
    const reach = step * 1.6
    const wide = 1 + 2.6 * Math.sin(((step + 0.6) / length) * Math.PI)
    return ball(
      x + Math.cos(angle) * reach,
      y + Math.sin(angle) * reach,
      z + step * 1.5 - (step * step) / (length * 0.75),
      wide,
      wide,
      0.9,
      step % 3 === 0 ? shade(color, 1.12) : color,
    )
  })
}

function bigPlant(): Part[] {
  const [x, y] = [18, 204]
  const stems = [...Array(11).keys()].flatMap((index) => {
    const angle = index * 2.4
    const base = 24 + index * 3.4
    return leaf(
      [x + Math.cos(angle) * 2, y + Math.sin(angle) * 2, base],
      angle,
      index > 7 ? 7 : 9,
      LEAF[index % LEAF.length],
    )
  })
  return [
    drum(x, y, 0, 7, 10, 18, (face, _, v) =>
      face === TOP ? INK.bark : v < 3 ? shade(INK.violet, 1.1) : INK.violet,
    ),
    drum(x, y, 16, 1.5, 1, 40, INK.indigo),
    ...stems,
  ]
}

function armchair(): Part[] {
  const [x, y] = [92, 122]
  const cloth =
    (color: number): Paint =>
    (_, u, v) =>
      noise(u, v, 6) > 0.86 ? shade(color, 0.94) : color
  const body = cloth(INK.blue)
  const cushion = cloth(shade(INK.blue, 1.14))
  return [
    ...[
      [x + 1, y + 2],
      [x + 37, y + 2],
      [x + 1, y + 31],
      [x + 37, y + 31],
    ].map(([lx, ly]) => box(lx, ly, 1, 3, 3, 4, INK.bark)),
    box(x, y, 4, 41, 34, 10, body),
    box(x, y, 14, 41, 9, 22, body),
    box(x + 2, y + 1, 36, 37, 7, 2, body),
    box(x, y + 9, 14, 8, 25, 8, body),
    box(x + 33, y + 9, 14, 8, 25, 8, body),
    box(x + 8, y + 9, 14, 25, 26, 4, cushion),
    box(x + 9, y + 9, 18, 23, 4, 15, cushion),
    box(x + 13, y + 13, 18, 13, 5, 12, (face, u, v) =>
      face === SOUTH && (u + v) % 6 < 2 ? INK.mist : INK.violet,
    ),
  ]
}

function pennants(): Part[] {
  const colors = [INK.violet, INK.star, INK.blue, INK.cyan, INK.mist]
  return [...Array(11).keys()].flatMap((index) => {
    const y = 112 + index * 9
    const sag = Math.round(Math.sin((index / 10) * Math.PI) * 5)
    const color = colors[index % colors.length]
    return [
      box(0, y, 122 - sag, 1, 9, 1, INK.bark),
      box(0, y + 1, 114 - sag, 1, 7, 8, (face, u, v) =>
        face === EAST && Math.abs(u - 3) <= 3 - v * 0.45 ? color : -1,
      ),
    ]
  })
}

const NOTE = ['.....', '.##..', '.....', '.###.', '.....']

function pinboard(): Part[] {
  const notes = [
    { u: 3, v: 3, color: INK.star },
    { u: 11, v: 5, color: INK.pink },
    { u: 4, v: 12, color: INK.sky },
    { u: 12, v: 13, color: INK.paper },
  ]
  const cork: Paint = (face, u, v) => {
    for (const note of notes) {
      const inside =
        u >= note.u && u < note.u + 7 && v >= note.v && v < note.v + 6
      if (inside)
        return art(NOTE, { '#': shade(note.color, 0.7) }, note.color, [
          note.u + 1,
          note.v + 1,
        ])(face, u, v)
    }
    return noise(u, v, 4) > 0.75 ? 0x7466ac : 0x8274ba
  }
  return [box(112, 0, 68, 24, 2, 24, framed(INK.bark, cork, 24, 24))]
}

const HOOKS = [48, 62, 76, 90]

function coatRack(): Part[] {
  const cloth =
    (color: number): Paint =>
    (_, u, v) =>
      u % 5 === 2 && v > 6 ? shade(color, 0.86) : color
  return [
    box(ROOM.x - 2, 42, 82, 2, 56, 7, INK.walnut),
    ...HOOKS.map((y) => box(ROOM.x - 5, y, 84, 4, 2, 2, INK.star)),
    box(ROOM.x - 9, 44, 44, 7, 16, 40, cloth(INK.cyan)),
    box(ROOM.x - 8, 73, 60, 6, 9, 24, cloth(INK.violet)),
    ball(ROOM.x - 7, 91, 82, 5, 6, 5, INK.navy),
    box(ROOM.x - 13, 84, 0, 12, 7, 5, INK.grape),
    box(ROOM.x - 13, 94, 0, 12, 7, 5, INK.grape),
  ]
}

// Corners of the constellations, joined in this order.
const CONSTELLATIONS = [
  [
    [8, 30],
    [15, 21],
    [24, 24],
    [31, 14],
    [22, 8],
  ],
  [
    [44, 34],
    [52, 26],
    [62, 30],
    [66, 18],
    [54, 12],
  ],
]

const LINKS = CONSTELLATIONS.flatMap((stars) =>
  stars.slice(1).map((star, index) => [stars[index], star]),
)

function chart(): Part[] {
  const isNear = (u: number, v: number, [x, y]: readonly number[]) =>
    Math.abs(u - x) + Math.abs(v - y) < 2
  const isOnLink = (u: number, v: number, [a, b]: readonly number[][]) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const along = ((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy)
    const away = Math.hypot(u - a[0] - along * dx, v - a[1] - along * dy)
    return along > 0 && along < 1 && away < 0.6
  }
  const print: Paint = (_, u, v) => {
    if (CONSTELLATIONS.flat().some((star) => isNear(u, v, star)))
      return INK.star
    if (LINKS.some((link) => isOnLink(u, v, link))) return INK.sky
    if (noise(u, v, 8) > 0.98) return INK.paper
    return u % 12 === 0 || v % 10 === 0 ? 0x3a4290 : INK.navy
  }
  return [box(ROOM.x - 2, 118, 66, 2, 76, 46, framed(INK.bark, print, 76, 46))]
}

function pictures(): Part[] {
  const hills: Paint = (_, u, v) => {
    if (Math.hypot(u - 24, v - 9) < 5) return INK.star
    const ridge = 20 + Math.sin(u / 5) * 4
    return v > ridge + 6 ? INK.grape : v > ridge ? INK.violet : INK.pink
  }
  const sea: Paint = (_, u, v) => {
    if (v < 15) return Math.hypot(u - 12, v - 15) < 6 ? INK.paper : INK.sky
    return (u + v * 3) % 9 < 3 ? INK.sky : INK.cyan
  }
  const shapes: Paint = (_, u, v) => {
    if (Math.hypot(u - 11, v - 12) < 7) return INK.blue
    if (u > 13 && u < 25 && v > 15 && v < 30) return INK.navy
    return v > 32 && u % 4 < 2 ? INK.violet : INK.paper
  }
  return [
    box(62, ROOM.y - 2, 64, 36, 2, 30, framed(INK.bark, hills, 36, 30)),
    box(110, ROOM.y - 2, 58, 32, 2, 42, framed(INK.star, shapes, 32, 42)),
    box(154, ROOM.y - 2, 64, 36, 2, 30, framed(INK.bark, sea, 36, 30)),
  ]
}

const OUT = {
  north: [0, -1, 0],
  west: [-1, 0, 0],
  east: [1, 0, 0],
  south: [0, 1, 0],
} satisfies Record<string, Vector>

const span = ROOM.y + WALL * 2

// Floor and walls come first: the renderer leaves them without an outline.
export const SHELL_SIZE = 5

export const furniture = (now: Date): Actor[] => [
  fixture('floor', floor()),
  fixture('north-wall', northWall(), { outward: OUT.north }),
  fixture('west-wall', wall(-WALL, -WALL, WALL, span), { outward: OUT.west }),
  fixture('east-wall', wall(ROOM.x, -WALL, WALL, span), { outward: OUT.east }),
  fixture('south-wall', wall(0, ROOM.y, ROOM.x, WALL), { outward: OUT.south }),
  fixture('window', windowParts(), { outward: OUT.north }),
  fixture('door', door(), { outward: OUT.north }),
  fixture('doormat', doormat()),
  fixture('mailbox', mailbox(), { outward: OUT.north }),
  fixture('poster', poster(), { outward: OUT.north }),
  fixture('clock', clock(now), { outward: OUT.north }),
  fixture('pinboard', pinboard(), { outward: OUT.north }),
  fixture('pennants', pennants(), { outward: OUT.west }),
  fixture('coat-rack', coatRack(), { outward: OUT.east }),
  fixture('star-chart', chart(), { outward: OUT.east }),
  fixture('pictures', pictures(), { outward: OUT.south }),
  fixture('rug', rug()),
  fixture('bookcase', bookcase()),
  fixture('old-books', oldBooks()),
  fixture('desk', desk()),
  fixture('desk-things', deskThings()),
  fixture('desk-lamp', deskLamp(), { sheer: true }),
  fixture('tv-stand', tvStand()),
  fixture('console', gamesConsole()),
  fixture('monitor', monitor()),
  fixture('screen', screen()),
  fixture('tv', television()),
  fixture('tv-picture', tvPicture()),
  fixture('cabinet', cabinet()),
  fixture('keepsake-shelf', keepsakeShelf()),
  fixture('lamp', floorLamp(), { sheer: true }),
  fixture('desk-chair', deskChair(), { x: 84, y: 63 }),
  fixture('plant', bigPlant()),
  fixture('armchair', armchair()),
]
