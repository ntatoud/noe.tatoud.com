import { fixture } from '../actor'
import { INK, noise, shade, byPlace } from '../paint'
import { ball, box, drum, type Part, TOP, tilted, Y } from '../parts'
import { houseplant } from '../plants'
import { litter, pumpkin, scarf } from './props'
import type { Season } from './season'

const LEAVES = [0xd9622b, 0xe9a13b, 0xb5402f, 0xc98a2e]

function heap(): Part[] {
  const [x, y] = [220, 160]
  const leaves = (px: number, py: number, pz: number) =>
    LEAVES[
      Math.floor(
        noise(Math.floor(px / 2), Math.floor(py / 2), Math.floor(pz / 1.5)) *
          LEAVES.length,
      )
    ]
  return [
    byPlace(ball(x, y, 0, 21, 18, 9, 0), leaves),
    byPlace(ball(x - 6, y + 3, 5, 11, 10, 8, 0), leaves),
  ]
}

// Stuck in the heap.
function rake(): Part[] {
  const [x, y] = [228, 152]
  const parts = [
    box(x - 0.8, y - 0.8, 6, 1.6, 1.6, 50, INK.oak),
    box(x - 8, y - 0.8, 55, 16, 1.6, 1.6, 0xb5402f),
    ...[0, 1, 2, 3, 4].map((tooth) =>
      box(x - 8 + tooth * 3.6, y - 0.8, 56, 1.6, 1.6, 6, 0xb5402f),
    ),
  ]
  return parts.map((part) => tilted(part, Y, 14, [x, y, 6]))
}

function basket(): Part[] {
  const [x, y] = [201, 187]
  const weave = (face: number, u: number, v: number) =>
    face === TOP ? INK.bark : (u + v) % 4 < 2 ? 0xb98a52 : 0x9c7040
  const apples = [
    [0, 0],
    [4.5, 1],
    [-4, 2],
    [1, -4.6],
    [0.6, 5],
  ]
  return [
    drum(x, y, 0, 8, 10, 9, weave),
    ...apples.map(([across, along], index) =>
      ball(
        x + across,
        y + along,
        index === 0 ? 12.5 : 10,
        2.8,
        2.8,
        2.6,
        index % 2 ? 0x9fb84a : 0xc93f3a,
      ),
    ),
  ]
}

const FELT = 0xb5402f

const beret = [
  drum(0, -0.6, 4.4, 4.6, 5.2, 1.4, shade(FELT, 0.8)),
  ball(0.8, -0.6, 6.4, 6, 5.6, 2.1, FELT),
  box(0.4, -1, 8, 0.9, 0.9, 1.8, shade(FELT, 0.8)),
]

export const autumn: Season = {
  fabric: { main: 0xcf7a38, deep: 0x8a3f33, trim: 0xf6dfba, spark: INK.star },
  pennants: LEAVES.concat(0xf6dfba),
  view: {
    day: {
      sky: [0x8a9fe0, 0xb9b4e6, 0xe6c3cf, 0xffc99a],
      ground: [0xd08a44, 0xb5602f],
    },
    night: {
      sky: [0x120a22, 0x22102e, 0x3a1c38],
      ground: [0x4a2e3a, 0x381f30],
      planet: { ring: 0xf6dfba, bands: [0xf0b458, 0xd9702f, 0xa53f2c] },
    },
  },
  plant: () => houseplant(LEAVES),
  outfit: { head: beret, neck: scarf(0xe9a13b, 0x8a3f33) },
  decor: () => [
    fixture('leaf-heap', heap()),
    fixture('rake', rake()),
    fixture('basket', basket()),
    fixture('pumpkins', [
      ...pumpkin([238, 186], 9),
      ...pumpkin([222, 194], 6.5),
    ]),
    fixture('leaves', [litter(LEAVES, 3, 0.03)]),
  ],
  weather: { colors: LEAVES, count: 90, fall: 14, sway: 18, size: 2 },
}
