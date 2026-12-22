import { type Actor, fixture } from './actor'
import type { Surface } from './camera'
import type { createAnimator } from './effects'
import { INK, shade } from './paint'
import { box, dual, EAST, glow, type Paint, type Vector } from './parts'
import type { createStage } from './stage'

const PAGE = { width: 33, height: 44 }
const AT: Vector = [64, 56, 71]
// A book on the shelf is smaller than the one being read.
const SHELVED = 0.5

export const SPREAD: Surface = {
  at: AT,
  yaw: 0,
  width: PAGE.width * 2,
  height: PAGE.height,
}

// Lit from the inside, with the faint lines of a screen.
const sheets: Paint = (_, u, v) => {
  const isLine = v % 4 === 0 || u % 11 === 0
  return dual(
    glow(isLine ? 0xe4defd : 0xf8f6ff),
    glow(isLine ? 0x2c2f66 : 0x1c1d3a),
  )
}

// Both halves turn around the spine; the right one lies towards smaller `y`.
function half(side: 'left' | 'right', color: number) {
  const { width, height } = PAGE
  const isLeft = side === 'left'
  const board = isLeft ? 0 : -width - 2
  // Its own light: working out the light of the room would take a tenth of a second.
  const cover: Paint = (face, u, v) => {
    if (face !== EAST)
      return dual(glow(shade(color, 0.75)), glow(shade(color, 0.5)))
    // A line of light runs between the cover and the page.
    const isRim = v > 0 && v < height + 3 && u !== (isLeft ? 0 : width + 1)
    return isRim
      ? dual(glow(INK.sky), glow(INK.cyan))
      : dual(glow(shade(color, 0.9)), glow(shade(color, 0.6)))
  }
  return [
    box(-4, board, -height / 2 - 2, 2, width + 2, height + 4, cover),
    box(-2, isLeft ? 0 : -width, -height / 2, 2, width, height, sheets),
  ]
}

export const openBook = (): Actor[] =>
  (['left', 'right'] as const).map((side) =>
    fixture(`open-book-${side}`, half(side, INK.violet), {
      x: AT[0],
      y: AT[1],
      z: AT[2],
      hidden: true,
    }),
  )

const ease = (t: number) => t * t * (3 - 2 * t)

const part = (t: number, from: number, to: number) =>
  ease(Math.min(1, Math.max(0, (t - from) / (to - from))))

export function createReader(
  stage: ReturnType<typeof createStage>,
  { animate }: ReturnType<typeof createAnimator>,
) {
  const left = stage.find('open-book-left')
  const right = stage.find('open-book-right')
  let shelved: Actor | null = null
  let color: number = INK.violet
  let turn = 0
  // How far out of the shelf, then how far open: 0 to 1 each.
  let progress = 0

  function hold(at: number) {
    progress = at
    const out = part(at, 0, 0.55)
    const open = part(at, 0.4, 1)
    for (const body of [left, right]) {
      body.scale = SHELVED + (1 - SHELVED) * out
      body.turn = (1 - open) * (body === left ? -1 : 1)
      body.hidden = at === 0
      if (!shelved) continue
      const from: Vector = [shelved.x - 6, shelved.y, shelved.z + 11]
      body.slide = from.map(
        (start, axis) => (start - AT[axis]) * (1 - out),
      ) as Vector
    }
    if (shelved) shelved.hidden = at > 0
  }

  async function move(to: number, duration: number) {
    const from = progress
    turn += 1
    const run = turn
    await animate(duration, (t) => {
      if (run === turn) hold(from + (to - from) * t)
    })
    return run === turn
  }

  return {
    // Answers whether the book is still wanted once it is open.
    async open(id: string, cover: number, isAtOnce: boolean) {
      const next = stage.find(id)
      if (shelved !== next) hold(0)
      shelved = next
      if (color !== cover) {
        color = cover
        stage.repaint(left.id, half('left', cover))
        stage.repaint(right.id, half('right', cover))
      }
      if (!isAtOnce) return move(1, 780)
      turn += 1
      hold(1)
      return true
    },
    close: () => (progress > 0 ? move(0, 420) : Promise.resolve(false)),
  }
}
