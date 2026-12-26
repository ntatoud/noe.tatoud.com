const SLICE = 8

// A message rather than a timeout, which browsers stretch to 4 ms: a third of the loading would be spent waiting.
const { port1, port2 } = new MessageChannel()
const waiting: (() => void)[] = []
port1.onmessage = () => waiting.shift()?.()

const breathe = () =>
  new Promise<void>((resume) => {
    waiting.push(resume)
    port2.postMessage(null)
  })

// Cuts long work into short tasks, so the page stays responsive meanwhile.
export function createPacer() {
  let since = performance.now()
  return async () => {
    if (performance.now() - since < SLICE) return
    await breathe()
    since = performance.now()
  }
}
