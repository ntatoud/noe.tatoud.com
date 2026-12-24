// Degrees the phone turns before the room stops following.
const REACH = 24

// iOS asks the visitor first, and only lets that happen during a tap.
type Asking = { requestPermission?: () => Promise<'granted' | 'denied'> }

type Lean = { across: number; up: number }

const AXES = ['across', 'up'] as const

const isHandheld = matchMedia('(hover: none)')

// How the phone leans, whichever way up it is held.
function leanOf(beta: number, gamma: number): Lean {
  const angle = globalThis.screen.orientation?.angle ?? 0
  if (angle === 90) return { across: beta, up: -gamma }
  if (angle === 270) return { across: -beta, up: gamma }
  return { across: gamma, up: beta }
}

// Looks around with the phone itself, like through a window held in the hand.
export function createTilt(onTurn: () => void) {
  const { dataset } = document.documentElement
  const sensor = globalThis.DeviceOrientationEvent as Asking | undefined
  // From -1 to 1 on each axis.
  const lean: Lean = { across: 0, up: 0 }
  // The way the hand holds it, which is not flat.
  let rest: Lean | null = null

  function read({ beta, gamma }: DeviceOrientationEvent) {
    if (beta === null || gamma === null) return
    dataset.tilt = 'on'
    const now = leanOf(beta, gamma)
    rest ??= { ...now }
    for (const axis of AXES) {
      const away = now[axis] - rest[axis]
      // The hand has moved for good, at once or little by little.
      rest[axis] += Math.abs(away) > REACH * 2 ? away : away * 0.004
      const next = Math.max(-1, Math.min(1, away / REACH))
      // A hand is never still: only what can be seen is worth a new picture.
      if (Math.abs(next - lean[axis]) < 0.015) continue
      lean[axis] = next
      onTurn()
    }
  }

  function start() {
    rest = null
    addEventListener('deviceorientation', read)
  }

  function stop() {
    removeEventListener('deviceorientation', read)
    dataset.tilt = 'off'
    lean.across = 0
    lean.up = 0
    onTurn()
  }

  // The button that asks only shows where there is something to ask.
  if (sensor?.requestPermission && isHandheld.matches) dataset.tilt = 'off'
  else if (sensor && isHandheld.matches) start()

  return {
    lean: lean as Readonly<Lean>,
    async toggle() {
      if (dataset.tilt === 'on') stop()
      else if ((await sensor?.requestPermission?.()) !== 'denied') start()
    },
  }
}
