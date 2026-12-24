export type Point = { x: number; y: number }

type Handlers = {
  hover: (at: Point | null) => void
  tap: (at: Point) => void
  turn: (dx: number, dy: number) => void
  // Whether a finger that moves sideways goes somewhere, instead of turning the room.
  isWalking: () => boolean
  walk: (dx: number) => void
  // At the end of that gesture, with all of its way.
  release: (dx: number) => void
  slide: (dx: number, dy: number) => void
  zoom: (factor: number, at: Point) => void
  press: (code: string) => boolean
}

const SLOP = 5
// More on a Sign, where a thumb that trembles still means to press it.
const SIGN_SLOP = 12

// Turns mouse, touch and keyboard into the few gestures the room understands.
export function listen(canvas: HTMLCanvasElement, on: Handlers) {
  const pointers = new Map<number, Point>()
  let start: Point = { x: 0, y: 0 }
  let mode: 'idle' | 'undecided' | 'turn' | 'walk' | 'slide' | 'pinch' = 'idle'

  const pointOf = (event: MouseEvent): Point => ({
    x: event.clientX,
    y: event.clientY,
  })

  const pinch = () => {
    const [a, b] = [...pointers.values()]
    return {
      gap: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, pointOf(event))
    if (pointers.size === 2) {
      if (mode === 'walk') on.release(0)
      mode = 'pinch'
      on.hover(null)
      return
    }
    start = pointOf(event)
    // Under a finger, what it presses lights up.
    if (event.pointerType !== 'mouse') on.hover(start)
    mode = event.button === 0 ? 'undecided' : 'slide'
  })

  canvas.addEventListener('pointermove', (event) => {
    const at = pointOf(event)
    const last = pointers.get(event.pointerId)
    if (!last) {
      if (event.pointerType === 'mouse') on.hover(at)
      return
    }
    const before = mode === 'pinch' && pointers.size === 2 ? pinch() : null
    pointers.set(event.pointerId, at)
    if (before) {
      const after = pinch()
      on.zoom(before.gap / after.gap, after.middle)
      on.slide(
        after.middle.x - before.middle.x,
        after.middle.y - before.middle.y,
      )
      return
    }
    if (mode === 'undecided') {
      const [dx, dy] = [at.x - start.x, at.y - start.y]
      if (Math.hypot(dx, dy) < SLOP) return
      const isAcross = Math.abs(dx) > Math.abs(dy)
      const isTouch = event.pointerType !== 'mouse'
      mode = isTouch && isAcross && on.isWalking() ? 'walk' : 'turn'
      on.hover(null)
    }
    if (mode === 'walk') on.walk(at.x - last.x)
    if (mode === 'turn') on.turn(at.x - last.x, at.y - last.y)
    if (mode === 'slide') on.slide(at.x - last.x, at.y - last.y)
  })

  const lift = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return
    if (event.pointerType !== 'mouse') on.hover(null)
    if (mode === 'undecided' && event.type === 'pointerup')
      on.tap(pointOf(event))
    if (mode === 'walk') on.release(event.clientX - start.x)
    // The finger left after a pinch must not start turning the room.
    mode = 'idle'
  }
  canvas.addEventListener('pointerup', lift)
  canvas.addEventListener('pointercancel', lift)

  // A swipe may start on a Sign: the room takes the finger over once it moves.
  const isOnSign = ({ target, pointerType }: PointerEvent) =>
    pointerType !== 'mouse' &&
    target instanceof Element &&
    target.closest('[data-spot]') !== null
  document.addEventListener('pointerdown', (event) => {
    if (!isOnSign(event) || pointers.size > 0) return
    start = pointOf(event)
    pointers.set(event.pointerId, start)
    mode = 'undecided'
  })
  document.addEventListener('pointermove', (event) => {
    if (!isOnSign(event) || !pointers.has(event.pointerId)) return
    const at = pointOf(event)
    if (Math.hypot(at.x - start.x, at.y - start.y) >= SIGN_SLOP)
      canvas.setPointerCapture(event.pointerId)
  })
  const forget = (event: PointerEvent) => {
    if (isOnSign(event) && pointers.delete(event.pointerId)) mode = 'idle'
  }
  document.addEventListener('pointerup', forget)
  document.addEventListener('pointercancel', forget)

  // The browser's own click comes after the tap, and would land on the page that the tap has just opened.
  canvas.addEventListener('touchend', (event) => {
    if (event.cancelable) event.preventDefault()
  })
  canvas.addEventListener('pointerleave', () => on.hover(null))
  canvas.addEventListener('contextmenu', (event) => event.preventDefault())
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault()
      const lines = event.deltaMode === 1 ? 24 : 1
      on.zoom(Math.exp(event.deltaY * lines * 0.0012), pointOf(event))
    },
    { passive: false },
  )

  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
    if (on.press(event.code)) event.preventDefault()
  })

  return {
    isTouching: () => mode !== 'idle' && mode !== 'undecided',
  }
}
