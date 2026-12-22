const SLICE = 8

// Not `scheduler.yield`: it goes before drawing, and the loading screen would stutter.
const breathe = () => new Promise<void>((resume) => setTimeout(resume))

// Cuts long work into short tasks, so the page stays responsive meanwhile.
export function createPacer() {
  let since = performance.now()
  return async () => {
    if (performance.now() - since < SLICE) return
    await breathe()
    since = performance.now()
  }
}
