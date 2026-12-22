import type { Actor } from './actor'
import type { Lens } from './camera'
import { illuminate } from './light'
import {
  type Bounds,
  boundsOf,
  enter,
  type Part,
  type Ray,
  turned,
  type Vector,
} from './parts'
import { createRenderer, type Speck } from './renderer'
import { createSpace } from './space'

type Body = Actor & {
  number: number
  // Of the model itself, before it is turned and moved.
  bounds: Bounds
}

const SLICE = 10

type Hit = { id: string; at: Vector }

function modelMatrix({ x, y, z, turn, lift, slide, squash, scale }: Actor) {
  const angle = (turn * Math.PI) / 2
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const wide = (2 - squash) * scale
  return new Float32Array([
    cos * wide,
    sin * wide,
    0,
    0,
    -sin * wide,
    cos * wide,
    0,
    0,
    0,
    0,
    squash * scale,
    0,
    x + slide[0],
    y + slide[1],
    z + slide[2] + lift,
    1,
  ])
}

export function createStage(
  canvas: HTMLCanvasElement,
  actors: readonly Actor[],
  // Drawn first and never outlined: floor and walls.
  plain: number,
) {
  const space = createSpace()
  const bodies: Body[] = actors.map((actor, index) =>
    Object.assign(actor, {
      number: index + 1,
      bounds: boundsOf(actor.parts),
    }),
  )
  const byId = new Map(bodies.map((body) => [body.id, body]))
  const size = { width: 1, height: 1 }
  let renderer = start()
  let lighting = 0

  function start() {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
    })
    if (!gl) throw new Error('[game] WebGL 2 is not available')
    const made = createRenderer(gl, plain)
    made.load(bodies.map((body) => body.parts))
    return made
  }

  function find(id: string) {
    const body = byId.get(id)
    if (!body) throw new Error(`[game] nothing is called ${id}`)
    return body
  }

  // Short tasks, so the page stays responsive meanwhile.
  async function lightUp() {
    lighting += 1
    const run = lighting
    let since = performance.now()
    for (const body of bodies) {
      for (const slot of renderer.slotsOf(body.number)) {
        renderer.upload(slot, illuminate(slot.chart, body, space))
        if (performance.now() - since < SLICE) continue
        await new Promise((resume) => setTimeout(resume))
        if (run !== lighting) return
        since = performance.now()
      }
    }
  }

  for (const body of bodies) if (!body.sheer && !body.hidden) space.add(body)

  // Same shapes with another paint: a screen that changes, a clock that ticks.
  function repaint(id: string, parts: readonly Part[]) {
    const body = find(id)
    const slots = renderer.slotsOf(body.number)
    const charts = parts.flatMap((part) => part.charts)
    const before = body.parts.flatMap((part) => part.charts)
    charts.forEach((chart, index) => {
      const slot = slots.find(({ chart: old }) => old === before[index])
      if (!slot) return
      slot.chart = chart
      renderer.upload(slot, illuminate(chart, body, space))
    })
    body.parts = parts
  }

  function draw(options: {
    lens: Lens
    dark: number
    marked: ReadonlySet<string>
    sky: readonly [x: number, y: number, twinkle: number]
    specks: readonly Speck[]
  }) {
    const { lens, dark, marked, sky, specks } = options
    renderer.draw({
      camera: lens.matrix,
      near: lens.near,
      far: lens.far,
      dark,
      sky,
      items: bodies
        .filter((body) => !body.hidden && body.fade > 0.02)
        .map((body) => ({
          id: body.number,
          model: modelMatrix(body),
          fade: body.fade,
          marked: marked.has(body.id),
        })),
      specks,
    })
  }

  // Parts are tested as boxes: exact enough to point at a teddy bear.
  function pick(ray: Ray) {
    let best: Hit | null = null
    let nearest = Infinity
    for (const body of bodies) {
      if (body.hidden || body.fade < 0.5) continue
      const { turn, slide } = body
      const from: Vector = [
        ...turned(
          ray.from[0] - body.x - slide[0],
          ray.from[1] - body.y - slide[1],
          -turn,
        ),
        ray.from[2] - body.z - body.lift - slide[2],
      ]
      const along: Vector = [
        ...turned(ray.along[0], ray.along[1], -turn),
        ray.along[2],
      ]
      const local = { from, along }
      if (enter(local, body.bounds).distance >= nearest) continue
      for (const part of body.parts) {
        const { distance } = enter(local, part.bounds)
        if (distance >= nearest) continue
        nearest = distance
        const at = ray.from.map(
          (start, index) => start + ray.along[index] * distance,
        ) as Vector
        best = { id: body.id, at }
      }
    }
    return best as Hit | null
  }

  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => {
    renderer = start()
    renderer.resize(size.width, size.height)
    void lightUp()
  })

  return {
    find: (id: string): Actor => find(id),
    has: (id: string) => byId.has(id),
    walls: () => bodies.filter((body) => body.outward !== null),
    lightUp,
    repaint,
    draw,
    pick,
    resize(width: number, height: number) {
      size.width = canvas.width = width
      size.height = canvas.height = height
      renderer.resize(width, height)
    },
  }
}
