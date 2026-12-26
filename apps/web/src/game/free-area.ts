import type { Shape } from '@/lib/shape'

import type { Lens, Rect } from './camera'
import type { Vector } from './parts'
import { ROOM } from './space'

const rect = (left: number, top: number, right: number, bottom: number) => ({
  x: left,
  y: top,
  width: Math.max(160, right - left),
  height: Math.max(160, bottom - top),
})

// Where an element rests, whatever moves it for now. Null when it is not shown.
export function restOf(element: HTMLElement | null) {
  if (!element?.offsetWidth) return null
  const { offsetWidth, offsetHeight } = element
  let [x, y] = [0, 0]
  let at: Element | null = element
  for (; at instanceof HTMLElement; at = at.offsetParent) {
    x += at.offsetLeft
    y += at.offsetTop
  }
  return {
    x,
    y,
    width: offsetWidth,
    height: offsetHeight,
    right: x + offsetWidth,
    bottom: y + offsetHeight,
  }
}

const boxOf = (selector: string) =>
  restOf(document.querySelector<HTMLElement>(selector))

// Upright, the paper of a page slides over the room: what counts is where it starts, not where it has been pulled to.
function paperTop() {
  const bar = document.querySelector('.panel-bar')
  const beside = boxOf('.panel[data-beside]')
  if (beside) return beside.y
  return bar ? Number.parseFloat(getComputedStyle(bar).marginTop) : null
}

// What lies between the toolbar and the sheet, or the paper of a page.
function gapOf(isHome: boolean) {
  const top = boxOf('.hud-name')?.bottom ?? 0
  const sheet = boxOf('.dialog[open]') ?? boxOf('.hud-nav')
  return { top, bottom: (isHome ? sheet?.y : paperTop()) ?? innerHeight }
}

// The room goes on behind both, so it is never shrunk to fit.
function strip(isHome: boolean): Rect {
  const { top, bottom } = gapOf(isHome)
  const height = Math.max(isHome ? innerWidth : 220, bottom - top)
  const middle = (top + bottom) / 2
  return rect(0, middle - height / 2, innerWidth, middle + height / 2)
}

// Exactly what is left of the room to look at, however small.
export function clearing(shape: Shape, isHome: boolean): Rect {
  const { x, y, width, height } =
    shape === 'tall'
      ? { ...strip(isHome), y: gapOf(isHome).top }
      : freeArea(shape, isHome)
  const bottom = shape === 'tall' ? gapOf(isHome).bottom : y + height
  const walker = isHome ? boxOf('.walker') : null
  return { x, y, width, height: Math.min(bottom, walker?.y ?? bottom) - y }
}

// The part of the screen that no panel covers.
export function freeArea(shape: Shape, isHome: boolean): Rect {
  if (shape === 'tall') return strip(isHome)
  const left = boxOf('.hud-nav')?.right ?? 0
  const cover = boxOf('[data-cover]')
  if (!cover) return rect(left, 0, innerWidth, innerHeight)
  if (!isHome) return rect(left, 0, cover.x, innerHeight)
  const isOpen = document.querySelector('.dialog[open]') !== null
  // The dialog only covers a corner, so the room moves away without shrinking as much.
  const aside = isOpen ? cover.right * (shape === 'side' ? 0.86 : 0.7) : left
  return rect(aside, 0, innerWidth, innerHeight)
}

const EDGES = [...Array(25).keys()].flatMap((step): Vector[] => [
  [(ROOM.x * step) / 24, 0, ROOM.z],
  [0, (ROOM.y * step) / 24, ROOM.z],
])

// Lower than this, a sky has no room for its stars: they go on behind the walls.
const LOWEST_SKY = 44

// How high the walls go on the screen, on average. Null when none of them is in view.
function skylineOf(lens: Lens) {
  const seen = EDGES.map(lens.toScreen).filter(
    ({ x, isAhead }) => isAhead && x > 0 && x < innerWidth,
  )
  if (seen.length === 0) return null
  return seen.reduce((sum, { y }) => sum + y, 0) / seen.length
}

// What the sky is stretched over: the screen around the room, or what is seen of it above the walls.
export function skyArea(shape: Shape, lens: Lens, isUpThere: boolean): Rect {
  const left = boxOf('.hud-nav')?.right ?? 0
  const whole =
    shape === 'wide'
      ? { x: left, y: 0, width: innerWidth - left, height: innerHeight }
      : { x: 0, y: 0, width: innerWidth, height: innerHeight }
  if (shape === 'wide' && !isUpThere) return whole
  const skyline = skylineOf(lens)
  if (skyline === null) return whole
  const { x, width } =
    isUpThere && shape !== 'tall' ? freeArea(shape, false) : whole
  const top = boxOf('.hud-name')?.bottom ?? 0
  return { x, y: top, width, height: Math.max(LOWEST_SKY, skyline - top) }
}
