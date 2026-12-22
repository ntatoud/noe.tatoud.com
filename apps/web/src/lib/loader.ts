const LINE_DURATION = 1100

// Moves the loading screen of `layout/loader.tsx`; CSS takes it away once the room is ready.
export function createLoader() {
  const loader = document.querySelector<HTMLElement>('[data-slot=loader]')
  const lines = [
    ...(loader?.querySelectorAll<HTMLElement>('[data-line]') ?? []),
  ]
  let shown = 0

  return (progress: number) => {
    loader?.style.setProperty('--progress', progress.toFixed(2))
    const next = Math.floor(performance.now() / LINE_DURATION) % lines.length
    if (next === shown) return
    lines[shown].hidden = true
    lines[next].hidden = false
    shown = next
  }
}
