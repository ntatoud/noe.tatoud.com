import { play } from '@/game/sound'

type State = 'title' | 'play' | 'pause' | 'end'

const STEP = 1 / 120
const GOAL = 5
const PIXEL = 3
const MOON = { inset: 10, half: 13, pace: 0.85 }
const RIVAL_PACE = 0.52
const PLANET = { radius: 11, reach: 46, pull: 2.6 }
const COMET = { start: 0.62, faster: 1.06, most: 1.35, steepest: 0.75 }
const INK = {
  sky: '#141433',
  star: '#4a4a86',
  you: '#ffc93c',
  rival: '#8f7bff',
  comet: '#fff6d8',
  tail: '#ff8f6b',
  planet: '#e0709a',
  band: '#ffd9a0',
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

type Hooks = { isPlaying: () => boolean; pause: () => void }

const KEYS: Record<string, number> = {
  ArrowUp: -1,
  KeyW: -1,
  ArrowDown: 1,
  KeyS: 1,
}

// Where the player wants their moon: a direction from the keys, or a height from the pointer.
function createControls(
  canvas: HTMLCanvasElement,
  { isPlaying, pause }: Hooks,
  signal: AbortSignal,
) {
  const held = new Set<string>()
  const asked = { height: null as number | null, way: 0 }

  const readKeys = () => {
    asked.way = [...held].reduce((sum, code) => sum + KEYS[code], 0)
  }
  // Captured first: the room behind has its own use for these keys.
  addEventListener(
    'keydown',
    (event) => {
      if (!isPlaying() || event.ctrlKey || event.metaKey) return
      if (event.code === 'Escape' || event.code === 'KeyP') pause()
      else if (event.code in KEYS) {
        held.add(event.code)
        asked.height = null
        readKeys()
      } else return
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    { signal, capture: true },
  )
  addEventListener(
    'keyup',
    (event) => {
      if (held.delete(event.code)) readKeys()
    },
    { signal },
  )
  addEventListener('blur', pause, { signal })
  for (const type of ['pointerdown', 'pointermove'] as const)
    canvas.addEventListener(
      type,
      (event) => {
        asked.height = event.offsetY / canvas.clientHeight
      },
      { signal },
    )
  return {
    asked,
    release() {
      held.clear()
      asked.way = 0
      asked.height = null
    },
  }
}

// Two moons send a comet back and forth; the planet between them bends its way.
export function start(root: HTMLElement) {
  const canvas = root.querySelector('canvas')
  const context = canvas?.getContext('2d')
  if (!canvas || !context) return () => {}
  const paper = context
  const listening = new AbortController()
  const { signal } = listening

  const field = { width: 1, height: 1 }
  const comet = { x: 0, y: 0, vx: 0, vy: 0 }
  const moons = { you: 0.5, rival: 0.5 }
  const score = { you: 0, rival: 0 }
  let tail: { x: number; y: number }[] = []
  let state: State = 'title'
  let wait = 0

  const controls = createControls(
    canvas,
    {
      isPlaying: () => state === 'play',
      pause: () => {
        if (state === 'play') enter('pause')
      },
    },
    signal,
  )

  function write(name: string, text: string) {
    const line = root.querySelector(`[data-hud=${name}]`)
    if (line) line.textContent = text
  }

  function enter(next: State) {
    state = next
    root.dataset.state = next
    controls.release()
    root
      .querySelector<HTMLElement>(`[data-screen=${next}] [data-first]`)
      ?.focus({ preventScroll: true })
  }

  function serve(towards: number) {
    comet.x = field.width / 2
    comet.y = field.height * (0.25 + Math.random() * 0.5)
    comet.vx = towards * field.width * COMET.start
    comet.vy = (Math.random() - 0.5) * field.height * 0.4
    tail = []
    wait = 0.7
  }

  function begin() {
    score.you = score.rival = 0
    moons.you = moons.rival = 0.5
    write('score', '0 : 0')
    serve(Math.random() < 0.5 ? 1 : -1)
    enter('play')
  }

  function win(side: 'you' | 'rival') {
    score[side] += 1
    write('score', `${score.you} : ${score.rival}`)
    play(side === 'you' ? 'point' : 'miss')
    serve(side === 'you' ? 1 : -1)
    if (score[side] < GOAL) return
    write('result', side === 'you' ? 'You win' : 'The far moon wins')
    enter('end')
  }

  const room = () => MOON.half / field.height
  const keepIn = (height: number) => clamp(height, room(), 1 - room())

  function moveMoons() {
    const { height, way } = controls.asked
    moons.you = keepIn(height ?? moons.you + way * MOON.pace * STEP)
    const goal = comet.vx > 0 ? comet.y / field.height : 0.5
    const reach = RIVAL_PACE * STEP
    moons.rival = keepIn(moons.rival + clamp(goal - moons.rival, -reach, reach))
  }

  function bend() {
    const dx = field.width / 2 - comet.x
    const dy = field.height / 2 - comet.y
    const near = 1 - Math.hypot(dx, dy) / PLANET.reach
    // Only up and down: sideways, the comet could stay in orbit for ever.
    if (near > 0)
      comet.vy += Math.sign(dy) * near * PLANET.pull * field.height * STEP
  }

  function bounceOff(side: 'you' | 'rival') {
    const isYou = side === 'you'
    const edge = isYou ? MOON.inset : field.width - MOON.inset
    const isPast = isYou ? comet.x < edge : comet.x > edge
    const isLeaving = isYou ? comet.vx > 0 : comet.vx < 0
    if (!isPast || isLeaving || Math.abs(comet.x - edge) > 6) return
    const off = (comet.y - moons[side] * field.height) / (MOON.half + 2)
    if (Math.abs(off) > 1) return
    const pace = Math.min(
      Math.abs(comet.vx) * COMET.faster,
      field.width * COMET.most,
    )
    comet.vx = isYou ? pace : -pace
    comet.vy = off * field.height * COMET.steepest
    play('rally')
  }

  function advance() {
    moveMoons()
    wait -= STEP
    if (wait > 0) return
    bend()
    comet.x += comet.vx * STEP
    comet.y += comet.vy * STEP
    if (comet.y < 2 || comet.y > field.height - 2) {
      comet.vy = Math.abs(comet.vy) * (comet.y < 2 ? 1 : -1)
      comet.y = clamp(comet.y, 2, field.height - 2)
    }
    bounceOff('you')
    bounceOff('rival')
    if (comet.x < -6) win('rival')
    else if (comet.x > field.width + 6) win('you')
  }

  const dot = (x: number, y: number, size: number, color: string) => {
    paper.fillStyle = color
    const half = size / 2
    paper.fillRect(Math.round(x - half), Math.round(y - half), size, size)
  }

  // A crescent, one row of pixels at a time.
  function drawMoon(side: 'you' | 'rival') {
    const isYou = side === 'you'
    paper.fillStyle = INK[side]
    const middle = Math.round(moons[side] * field.height)
    for (let row = -MOON.half; row <= MOON.half; row++) {
      const bulge = Math.sqrt(1 - (row / (MOON.half + 1)) ** 2)
      const back = MOON.inset - 6 + Math.round(bulge * 2)
      const front = MOON.inset - 5 + Math.round(bulge * 5)
      const thick = front - back
      const x = isYou ? back : field.width - front
      paper.fillRect(x, middle + row, thick, 1)
    }
  }

  function drawPlanet() {
    const [cx, cy] = [field.width / 2, field.height / 2].map(Math.round)
    const { radius } = PLANET
    for (let row = -radius; row <= radius; row++) {
      const half = Math.round(Math.sqrt(radius ** 2 - row ** 2))
      paper.fillStyle = row === -4 || row === 3 ? INK.band : INK.planet
      paper.fillRect(cx - half, cy + row, half * 2, 1)
    }
  }

  function draw() {
    paper.fillStyle = INK.sky
    paper.fillRect(0, 0, field.width, field.height)
    for (let star = 1; star < 60; star++)
      dot(
        ((star * 0.618) % 1) * field.width,
        ((star * 0.367) % 1) * field.height,
        1,
        INK.star,
      )
    drawPlanet()
    drawMoon('you')
    drawMoon('rival')
    if (state === 'title') return
    tail.forEach(({ x, y }, age) => dot(x, y, age > 7 ? 2 : 1, INK.tail))
    dot(comet.x, comet.y, 4, INK.comet)
  }

  let last = performance.now()
  let late = 0
  let next = 0
  function frame(now: number) {
    next = requestAnimationFrame(frame)
    late += Math.min(0.1, (now - last) / 1000)
    last = now
    for (; late >= STEP; late -= STEP) if (state === 'play') advance()
    if (state === 'play')
      tail = [...tail, { x: comet.x, y: comet.y }].slice(-14)
    draw()
  }

  const commands: Record<string, () => void> = {
    start: begin,
    resume: () => enter('play'),
    pause: () => enter('pause'),
  }
  root.addEventListener(
    'click',
    ({ target }) => {
      const button = (target as Element).closest<HTMLElement>('[data-command]')
      commands[button?.dataset.command ?? '']?.()
    },
    { signal },
  )

  const sizes = new ResizeObserver(() => {
    const before = { ...field }
    field.width = canvas.width = Math.ceil(canvas.clientWidth / PIXEL)
    field.height = canvas.height = Math.ceil(canvas.clientHeight / PIXEL)
    const [wider, taller] = [
      field.width / before.width,
      field.height / before.height,
    ]
    comet.x *= wider
    comet.vx *= wider
    comet.y *= taller
    comet.vy *= taller
    tail = []
  })
  sizes.observe(canvas)
  enter('title')
  next = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(next)
    listening.abort()
    sizes.disconnect()
  }
}
