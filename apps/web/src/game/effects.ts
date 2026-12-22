const calm = matchMedia('(prefers-reduced-motion: reduce)')

export const isCalm = () => calm.matches

export function createAnimator() {
  const running = new Set<(now: number) => boolean>()

  function animate(duration: number, step: (t: number) => void) {
    if (isCalm()) {
      step(1)
      return Promise.resolve()
    }
    return new Promise<void>((resolve) => {
      let start = 0
      running.add((now) => {
        start ||= now
        const t = Math.min(1, (now - start) / duration)
        step(t)
        if (t === 1) resolve()
        return t < 1
      })
    })
  }

  return {
    animate,
    wait: (duration: number) => animate(duration, () => {}),
    isBusy: () => running.size > 0,
    update(now: number) {
      for (const step of running) if (!step(now)) running.delete(step)
    },
  }
}
