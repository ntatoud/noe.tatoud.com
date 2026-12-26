import type { Shape } from '@/lib/shape'

import type { Rect } from './camera'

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
  return bar ? Number.parseFloat(getComputedStyle(bar).marginTop) : null
}

// The strip between the toolbar and whatever lies below. The room goes on behind both, so it is never shrunk to fit.
function strip(isHome: boolean): Rect {
  const top = boxOf('.hud-name')?.bottom ?? 0
  const sheet = boxOf('.dialog[open]') ?? boxOf('.hud-nav')
  const bottom = (isHome ? sheet?.y : paperTop()) ?? innerHeight
  const height = Math.max(isHome ? innerWidth : 220, bottom - top)
  const middle = (top + bottom) / 2
  return rect(0, middle - height / 2, innerWidth, middle + height / 2)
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
