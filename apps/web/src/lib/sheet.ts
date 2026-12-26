import { shapeOf } from './shape'

const SLOP = 6
// How far, or how fast in pixels per millisecond, is a throw.
const FAR = 56
const FAST = 0.4

// The introduction of the home page follows the thumb, down to put it away and up to bring it back.
export function setUpSheet(onPull: () => void) {
  let sheet: HTMLDetailsElement | null = null
  let start = { y: 0, time: 0 }
  let pull = 0

  const isDragged = () => Math.abs(pull) > SLOP

  document.addEventListener('pointerdown', (event) => {
    pull = 0
    const target = event.target as Element
    const found = target.closest<HTMLDetailsElement>('.dialog')
    if (!found || target.closest('a') || shapeOf() !== 'tall') return
    sheet = found
    start = { y: event.clientY, time: event.timeStamp }
  })

  document.addEventListener('pointermove', (event) => {
    if (!sheet) return
    pull = event.clientY - start.y
    if (!isDragged()) return
    const shown = sheet.open ? Math.max(0, pull) : Math.min(0, pull) / 3
    sheet.style.translate = `0 ${shown.toFixed(0)}px`
    sheet.style.transition = 'none'
  })

  function drop(event: PointerEvent) {
    if (!sheet) return
    const speed = pull / Math.max(1, event.timeStamp - start.time)
    const isThrown = Math.abs(pull) > FAR || Math.abs(speed) > FAST
    if (isDragged() && isThrown && sheet.open === pull > 0) {
      sheet.open = !sheet.open
      onPull()
    }
    sheet.style.translate = ''
    sheet.style.transition = ''
    sheet = null
  }
  document.addEventListener('pointerup', drop)
  document.addEventListener('pointercancel', drop)

  // The click at the end of a drag would fold what the drag has just unfolded.
  document.addEventListener('click', (event) => {
    if (isDragged()) event.preventDefault()
  })
}
