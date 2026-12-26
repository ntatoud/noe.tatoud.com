import type { Actor } from './actor'
import type { Lens } from './camera'
import type { Dials } from './dials'
import type { Daylight } from './light'
import { createPacer } from './pace'
import {
  type Bounds,
  boundsOf,
  enter,
  type Part,
  type Ray,
  type Vector,
} from './parts'
import {
  type Area,
  type Ball,
  createRenderer,
  type Lantern,
  type Mat4,
  pixelOf,
  type Slot,
  type Speck,
  type Veil,
} from './renderer'
import type { SkyView } from './sky'
import { colorOf, createSpace, dyeOf } from './space'

type Body = Actor & {
  number: number
  // Of the model itself, before it is turned and moved.
  bounds: Bounds
  // Out of its place: it throws its own shadow, instead of the one baked around it.
  isLoose: boolean
}

// Bodies lit again in one frame.
const SHARE = 6

// A part as one ball, or a row of them along its longest side.
function ballsOf(body: Body): Ball[] {
  const matrix = modelMatrix(body)
  const place = ([x, y, z]: Vector) =>
    [0, 1, 2].map(
      (row) =>
        matrix[row] * x +
        matrix[row + 4] * y +
        matrix[row + 8] * z +
        matrix[row + 12],
    ) as Vector
  if (body.casts)
    return body.casts.map(([x, y, z, size]) => [...place([x, y, z]), size])
  return body.parts.flatMap(({ bounds: [x0, y0, z0, x1, y1, z1] }) => {
    const sides = [x1 - x0, y1 - y0, z1 - z0]
    const longest = sides.indexOf(Math.max(...sides))
    const thick = Math.sqrt(sides[(longest + 1) % 3] * sides[(longest + 2) % 3])
    if (thick < 1.6) return []
    const count = Math.min(3, Math.max(1, Math.round(sides[longest] / thick)))
    return Array.from({ length: count }, (_, index): Ball => {
      const at: Vector = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]
      at[longest] += ((index + 0.5) / count - 0.5) * sides[longest]
      return [...place(at), thick * 0.55 * body.scale]
    })
  })
}

type Hit = { id: string; at: Vector }

function modelMatrix(actor: Actor) {
  if (actor.matrix) return actor.matrix
  const { x, y, z, turn, lift, slide, squash, scale } = actor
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

// The same ray, in the axes of a model.
function into(matrix: Mat4, { from, along }: Ray): Ray {
  const away = from.map((value, axis) => value - matrix[12 + axis])
  const back = (at: readonly number[]) =>
    [0, 4, 8].map((column) => {
      const axis = matrix.subarray(column, column + 3)
      const size = axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2
      return (at[0] * axis[0] + at[1] * axis[1] + at[2] * axis[2]) / size
    }) as Vector
  return { from: back(away), along: back(along) }
}

export type Stage = Awaited<ReturnType<typeof createStage>>

export async function createStage(
  canvas: HTMLCanvasElement,
  actors: readonly Actor[],
  // Drawn first and never outlined: floor and walls.
  plain: number,
) {
  const pace = createPacer()
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
  })
  if (!context) throw new Error('[game] WebGL 2 is not available')
  await pace()

  const space = createSpace()
  const bodies: Body[] = actors.map((actor, index) =>
    Object.assign(actor, {
      number: index + 1,
      bounds: boundsOf(actor.parts),
      isLoose: actor.matrix !== null,
    }),
  )
  const byId = new Map(bodies.map((body) => [body.id, body]))
  const size = { width: 1, height: 1 }
  // Where the sun was when it was last baked.
  let sun: Vector = [0, -1, 1]
  let renderer = createRenderer(context, plain)
  await pace()
  let atlas = renderer.load(bodies.map((body) => body.parts))
  await pace()

  function find(id: string) {
    const body = byId.get(id)
    if (!body) throw new Error(`[game] nothing is called ${id}`)
    return body
  }

  // Answers the sum of its colors, for the light that bounces on it.
  function paint(
    { chart }: Slot,
    { x, y }: { x: number; y: number },
    width: number,
    day: Uint32Array,
    night: Uint32Array,
  ) {
    const sum = [0, 0, 0, 0]
    for (let v = 0; v < chart.height; v++) {
      let index = (y + v) * width + x
      for (let u = 0; u < chart.width; u++, index++) {
        const code = chart.code(u, v)
        if (code < 0) continue
        const pixel = pixelOf(code, false)
        day[index] = pixel
        night[index] = pixelOf(code, true)
        sum[0] += pixel & 255
        sum[1] += (pixel >> 8) & 255
        sum[2] += (pixel >> 16) & 255
        sum[3] += 1
      }
    }
    return sum
  }

  const dyes = new Map<Part, number>()

  async function paintAll(report: (progress: number) => void) {
    const { width, height } = atlas
    const day = new Uint32Array(width * height)
    const night = new Uint32Array(width * height)
    for (const [index, body] of bodies.entries()) {
      const slots = new Map(
        renderer.slotsOf(body.number).map((slot) => [slot.chart, slot]),
      )
      for (const part of body.parts) {
        const total = [0, 0, 0, 0]
        for (const chart of part.charts) {
          const slot = slots.get(chart)!
          paint(slot, slot, width, day, night).forEach((value, channel) => {
            total[channel] += value
          })
          await pace()
        }
        const [red, green, blue] = total.map((value) => value / (total[3] || 1))
        dyes.set(part, dyeOf(red, green, blue))
      }
      report((index + 1) / bodies.length)
    }
    const area: Area = { x: 0, y: 0, width, height }
    renderer.color(area, day, night)
  }

  const dyesOf = (body: Body) => body.parts.map((part) => dyes.get(part) ?? 1)

  const lightOf = (body: Body) => ({
    id: body.number,
    model: modelMatrix({
      ...body,
      lift: 0,
      slide: [0, 0, 0],
      scale: 1,
      squash: 1,
    }),
  })

  // The bones of something that walks: their light goes with them.
  const astray = new Set<Body>()

  // Same shapes with another paint: a screen that changes, a clock that ticks. The light stays.
  function repaint(id: string, parts: readonly Part[]) {
    const body = find(id)
    const slots = renderer.slotsOf(body.number)
    const charts = parts.flatMap((part) => part.charts)
    const before = body.parts.flatMap((part) => part.charts)
    charts.forEach((chart, index) => {
      const slot = slots.find(({ chart: old }) => old === before[index])
      if (!slot) return
      slot.chart = chart
      const { width, height } = chart
      const day = new Uint32Array(width * height)
      const night = new Uint32Array(width * height)
      paint(slot, { x: 0, y: 0 }, width, day, night)
      renderer.color({ x: slot.x, y: slot.y, width, height }, day, night)
    })
    body.parts = parts
  }

  // What is still to be lit again: because the sun has moved, or something in the room.
  let sunless: Body[] = []
  let stale: Body[] = []

  // A few bodies for each frame, so that neither is a hitch.
  function follow(next: Vector) {
    if (next.some((value, axis) => Math.abs(value - sun[axis]) > 0.004)) {
      if (sunless.length === 0) sunless = [...bodies]
      sun = next
    }
    const share = [...astray].slice(0, SHARE)
    for (const body of share) astray.delete(body)
    if (share.length > 0) renderer.light(share.map(lightOf), sun, false)
    else if (stale.length > 0)
      renderer.light(stale.splice(0, SHARE).map(lightOf), sun, false)
    else if (sunless.length > 0)
      renderer.light(sunless.splice(0, SHARE).map(lightOf), sun, true)
  }

  // Whether a body stops the light: one that is gone must not leave its shadow behind.
  function weigh(body: Body, isThere: boolean) {
    if (body.sheer || isThere === space.has(body)) return
    if (isThere) space.add(body, dyesOf(body))
    else space.remove(body)
    renderer.fill(space.cells)
    stale = [...bodies]
  }

  function loosen(id: string, isLoose: boolean) {
    const body = find(id)
    if (body.isLoose === isLoose) return
    body.isLoose = isLoose
    weigh(body, !isLoose)
  }

  function draw(options: {
    lens: Lens
    dark: number
    daylight: Daylight
    lamps: readonly number[]
    // How lit a lamp or a screen is, whatever the hour.
    levelOf: (id: string) => number | null
    // Another sky than the one of the page, while a day goes by.
    veil: Veil
    lantern: Lantern
    marked: ReadonlySet<string>
    sky: readonly [x: number, y: number, time: number]
    heavens: SkyView
    specks: readonly Speck[]
    dials: Dials
  }) {
    const { lens, dark, marked, levelOf, dials } = options
    renderer.draw({
      ...options,
      lamps: options.lamps.map((power) => power * dials.lamps),
      camera: lens.matrix,
      near: lens.near,
      far: lens.far,
      eye: lens.eye,
      view: lens.view,
      casters: bodies
        .filter((body) => body.isLoose && !body.hidden)
        .flatMap(ballsOf),
      items: bodies
        .filter(
          (body) => !body.hidden && Math.max(body.fade, 1 - dials.folds) > 0.02,
        )
        .map((body) => {
          const level = levelOf(body.id)
          const lit = level === null ? null : level * dials.lamps
          return {
            id: body.number,
            model: modelMatrix(body),
            // Every texture is on the sheet, those of the walls that are out of the way too.
            fade: Math.max(body.fade, 1 - dials.folds),
            marked: marked.has(body.id),
            dark: body.sheer ? (lit ?? dark) : dark,
            glow: body.sheer ? 1 : 0.1 + 0.9 * (lit ?? dials.lamps),
            isCaster: body.isLoose,
          }
        }),
    })
  }

  // Parts are tested as boxes: exact enough to point at a teddy bear.
  function pick(ray: Ray) {
    let best: Hit | null = null
    let nearest = Infinity
    for (const body of bodies) {
      if (body.hidden || body.fade < 0.5) continue
      const local = into(modelMatrix(body), ray)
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

  let isPainted = false
  let isApart = false

  // A post may ask before the parts have their color.
  function takeApart() {
    if (!isPainted || !isApart) return
    renderer.takeApart(
      bodies.map((body) => ({
        parts: body.parts,
        dyes: dyesOf(body).map(colorOf),
      })),
    )
  }

  let sky: Parameters<typeof renderer.hang> = [[], new Set(), null]

  // The stars of the visitors, and which of them are here now.
  function hang(...stars: typeof sky) {
    sky = stars
    return renderer.hang(...sky)
  }

  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault())
  canvas.addEventListener('webglcontextrestored', async () => {
    renderer = createRenderer(context, plain)
    atlas = renderer.load(bodies.map((body) => body.parts))
    renderer.resize(size.width, size.height)
    await lightUp(sun)
    await renderer.hang(...sky)
  })

  async function lightUp(
    towards: Vector,
    report: (progress: number) => void = () => {},
  ) {
    await paintAll(report)
    isPainted = true
    takeApart()
    for (const id of ['floor', 'rug', 'north-wall', 'west-wall'])
      space.line(find(id).parts[0])
    for (const body of bodies) {
      if (!body.sheer && !body.hidden && !body.isLoose)
        space.add(body, dyesOf(body))
      await pace()
    }
    renderer.fill(space.cells)
    await renderer.compiled()
    sun = towards
    renderer.light(bodies.map(lightOf), sun, false)
    await renderer.caughtUp()
  }

  return {
    find: (id: string): Actor => find(id),
    has: (id: string) => byId.has(id),
    named: (start: string) =>
      bodies.map(({ id }) => id).filter((id) => id.startsWith(start)),
    isFull: space.isFull,
    // Lights again everything whose name starts like this, where it now stands.
    relight(name: string) {
      for (const body of bodies) if (body.id.startsWith(name)) astray.add(body)
    },
    walls: () => bodies.filter((body) => body.outward !== null),
    floaters: () => bodies.filter((body) => body.floats),
    lightUp,
    follow,
    loosen,
    weigh: (id: string, isThere: boolean) => weigh(find(id), isThere),
    repaint,
    // Before any post turns the dials.
    takeApart() {
      if (isApart) return
      isApart = true
      takeApart()
    },
    draw,
    hang,
    fall: (...falling: Parameters<typeof renderer.fall>) =>
      renderer.fall(...falling),
    pick,
    resize(width: number, height: number) {
      Object.assign(size, { width, height })
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      renderer.resize(width, height)
    },
  }
}
