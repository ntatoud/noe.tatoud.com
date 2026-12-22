export type Point = { x: number; y: number }

type Handlers = {
  hover: (at: Point | null) => void
  tap: (at: Point) => void
  turn: (dx: number, dy: number) => void
  slide: (dx: number, dy: number) => void
  zoom: (factor: number, at: Point) => void
  press: (code: string) => boolean
}

const SLOP = 5

// Turns mouse, touch and keyboard into the few gestures the room understands.
export function listen(canvas: HTMLCanvasElement, on: Handlers) {
  const pointers = new Map<number, Point>()
  let start: Point = { x: 0, y: 0 }
  let mode: 'idle' | 'undecided' | 'turn' | 'slide' | 'pinch' = 'idle'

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
      mode = 'pinch'
      return
    }
    start = pointOf(event)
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
      if (Math.hypot(at.x - start.x, at.y - start.y) < SLOP) return
      mode = 'turn'
      on.hover(null)
    }
    if (mode === 'turn') on.turn(at.x - last.x, at.y - last.y)
    if (mode === 'slide') on.slide(at.x - last.x, at.y - last.y)
  })

  const lift = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return
    if (mode === 'undecided' && event.type === 'pointerup')
      on.tap(pointOf(event))
    // The finger left after a pinch must not start turning the room.
    mode = 'idle'
  }
  canvas.addEventListener('pointerup', lift)
  canvas.addEventListener('pointercancel', lift)
  // The browser's own click comes after the tap, and would land on the page that the tap has just opened.
  canvas.addEventListener('touchend', (event) => event.preventDefault())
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
    isTouching: () => mode === 'turn' || mode === 'slide' || mode === 'pinch',
  }
}
