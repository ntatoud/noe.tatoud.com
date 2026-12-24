import { recall, remember } from './memory'

// Where the eyes are, down the part of the page that shows.
const EYES = 0.35
// A post barely looked at is not one left unfinished.
const BEGUN = 0.04

// Laid on an object of the room, the page is seen in perspective: only offsets tell where things are in it.
function topOf(element: Element) {
  let top = 0
  let at: Element | null = element
  for (; at instanceof HTMLElement; at = at.offsetParent) top += at.offsetTop
  return top
}

function measure(scroller: Element) {
  const text = document.querySelector<HTMLElement>(
    '[data-slot=blog-post-content]',
  )
  // Shorter than the screen, there is no place to come back to.
  if (!text || text.offsetHeight < scroller.clientHeight) return null
  return {
    top: topOf(text) - topOf(scroller),
    height: text.offsetHeight,
    eyes: scroller.clientHeight * EYES,
  }
}

let furthest = 0
let isRead = false

// How far this post has been read, from 0 to 1.
export function followReading(scroller: Element) {
  const text = measure(scroller)
  if (!text) return
  const { scrollTop, clientHeight } = scroller
  furthest = Math.max(
    furthest,
    (scrollTop + text.eyes - text.top) / text.height,
  )
  isRead ||= scrollTop + clientHeight > text.top + text.height
}

export function keepPlace(path: string) {
  if (isRead && recall().reading?.path === path)
    remember({ reading: undefined })
  else if (!isRead && furthest > BEGUN)
    remember({ reading: { path, share: furthest } })
}

export function openBookmark(scroller: Element) {
  furthest = 0
  isRead = false
  const { reading } = recall()
  const text = measure(scroller)
  const isAsked =
    location.hash === '#resume' && reading?.path === location.pathname
  if (isAsked && text)
    scroller.scrollTop = text.top + text.height * reading.share - text.eyes
}
