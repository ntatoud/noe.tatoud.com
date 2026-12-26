import type { Dials } from './dials'
import {
  BAKE_FRAGMENT,
  BAKE_VERTEX,
  CASTERS,
  INK_FRAGMENT,
  INK_VERTEX,
  ROOM_FRAGMENT,
  ROOM_VERTEX,
  SPECK_FRAGMENT,
  SPECK_VERTEX,
} from './glsl'
import { type Daylight, LAMPS } from './light'
import {
  type Bounds,
  type Chart,
  isGlowing,
  type Part,
  resolve,
  STRIDE,
  type Vector,
} from './parts'
import { createSky, type SkyView } from './sky'
import { GRID } from './space'

export type Program = {
  program: WebGLProgram
  at: (name: string) => WebGLUniformLocation | null
}

export type Mat4 = Float32Array

// Neither moved nor turned.
export const STILL: Mat4 = new Float32Array([
  1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
])

type DrawItem = {
  id: number
  model: Mat4
  fade: number
  marked: boolean
  // Of its own paint, for a lamp that is on by day or off by night.
  dark: number
  // Of what shines by itself.
  glow: number
  // It throws no shadow on itself.
  isCaster: boolean
}

// Red, green, blue and how much it covers, already multiplied.
export type Veil = readonly [r: number, g: number, b: number, a: number]

export type Ball = readonly [x: number, y: number, z: number, radius: number]

// A lamp that moves: its light is worked out in every frame.
export type Lantern = { at: Vector; color: Vector }

export type Speck = {
  x: number
  y: number
  z: number
  size: number
  color: readonly [r: number, g: number, b: number, a: number]
}

type Frame = {
  camera: Mat4
  near: number
  far: number
  eye: Vector
  // From a corner of the screen to the way it looks.
  view: Float32Array
  dark: number
  daylight: Daylight
  // How strong each lamp is.
  lamps: readonly number[]
  casters: readonly Ball[]
  lantern: Lantern
  veil: Veil
  // How far the sky has drifted, in pixels, and the time that moves its stars and clouds.
  sky: readonly [x: number, y: number, time: number]
  heavens: SkyView
  items: readonly DrawItem[]
  specks: readonly Speck[]
  dials: Dials
}

export type Slot = { chart: Chart; x: number; y: number }

// A range of corners to draw it, and one to light it, unfolded.
type Model = {
  slots: Slot[]
  drawn: readonly [first: number, count: number]
  unfolded: readonly [first: number, count: number]
}

const CORNER = 24

const ATLAS_WIDTH = 2048

// Where the textures lie once unrolled: their first corner, and the size of a texel.
const SHEET = [-380, -120, 0.5]

// Never bound to anything else.
const SPACE_UNIT = 7

const LAMP_PLACES = LAMPS.flatMap(({ at, reach }) => [...at, reach])

export type Area = { x: number; y: number; width: number; height: number }

// How the shader tells paint from what shines by itself.
const PAINT = 0xbf000000
const SHINING = 0xff000000

// A texel as the GPU stores it.
export function pixelOf(code: number, night: boolean) {
  const color = resolve(code, night)
  const channels =
    ((color >> 16) & 255) | (color & 0xff00) | ((color & 255) << 16)
  return ((isGlowing(color) ? SHINING : PAINT) | channels) >>> 0
}

// The corners of a model are kept in this order: first what is seen, then the rest of what is painted.
function piecesOf(parts: readonly Part[]) {
  const own = parts.flatMap((part, index) =>
    part.charts.map((chart) => ({ chart, bounds: part.bounds, index })),
  )
  const cut = own.filter(({ chart }) => chart.sheet)
  const whole = own.filter(({ chart }) => !chart.sheet)
  return { own, cut, whole }
}

// Pushes a point away from the middle of a box until it meets its sides: a rim that lies on one of them becomes its edge.
function ontoBox(at: Vector, bounds: Bounds): Vector {
  const sides = at.map((value, axis) => {
    const half = (bounds[axis + 3] - bounds[axis]) / 2
    const away = half > 0 ? (value - bounds[axis]) / half - 1 : 0
    return { away, half, isThere: Math.abs(away) > 0.99 }
  })
  const most = Math.max(
    ...sides.map(({ away, isThere }) => (isThere ? 0 : Math.abs(away))),
  )
  return sides.map(({ away, half, isThere }, axis) => {
    const pushed = isThere || most < 0.01 ? away : away / most
    return bounds[axis] + (pushed + 1) * half
  }) as Vector
}

// The ball that holds all the others.
function around(balls: readonly Ball[]) {
  const middle = [0, 1, 2].map(
    (axis) => balls.reduce((sum, ball) => sum + ball[axis], 0) / balls.length,
  )
  const reach = Math.max(
    ...balls.map(
      ([x, y, z, radius]) =>
        Math.hypot(x - middle[0], y - middle[1], z - middle[2]) + radius,
    ),
  )
  return [...middle, reach]
}

function layOut(charts: readonly Chart[]) {
  const slots = charts
    .map((chart) => ({ chart, x: 0, y: 0 }))
    .sort((a, b) => b.chart.height - a.chart.height)
  let x = 0
  let y = 0
  let tallest = 0
  for (const slot of slots) {
    const { width, height } = slot.chart
    if (x + width > ATLAS_WIDTH) {
      x = 0
      y += tallest
      tallest = 0
    }
    slot.x = x
    slot.y = y
    x += width
    tallest = Math.max(tallest, height)
  }
  return {
    slots: new Map(slots.map((slot) => [slot.chart, slot])),
    height: y + tallest,
  }
}

export function createRenderer(gl: WebGL2RenderingContext, plain: number) {
  const link = (
    vertex: string,
    fragment: string,
    attributes: readonly string[],
  ): Program => {
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    attributes.forEach((name, index) =>
      gl.bindAttribLocation(program, index, name),
    )
    gl.linkProgram(program)
    const known = new Map<string, WebGLUniformLocation | null>()
    return {
      program,
      at(name) {
        if (!known.has(name))
          known.set(name, gl.getUniformLocation(program, name))
        return known.get(name) ?? null
      },
    }
  }

  const texture = (
    format: number,
    width: number,
    height: number,
    source: number,
    type: number,
  ) => {
    const made = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, made)
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      format,
      width,
      height,
      0,
      source,
      type,
      null,
    )
    return made
  }
  const picture = (width: number, height: number) =>
    texture(gl.RGBA8, width, height, gl.RGBA, gl.UNSIGNED_BYTE)

  const bake = link(BAKE_VERTEX, BAKE_FRAGMENT, ['a_at', 'a_normal', 'a_uv'])
  const room = link(ROOM_VERTEX, ROOM_FRAGMENT, [
    'a_at',
    'a_normal',
    'a_uv',
    'a_box',
    'a_dye',
  ])
  const speck = link(SPECK_VERTEX, SPECK_FRAGMENT, [
    'a_at',
    'a_color',
    'a_size',
  ])
  const ink = link(INK_VERTEX, INK_FRAGMENT, [])
  const sky = createSky(gl, link)

  const until = async (isDone: () => boolean) => {
    while (!gl.isContextLost() && !isDone())
      await new Promise((resume) => setTimeout(resume, 4))
  }

  async function caughtUp() {
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    if (fence)
      await until(
        () => gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED,
      )
  }

  // Asking about a program blocks the page until the GPU has caught up, so this waits for it first.
  async function compiled(
    asked: readonly Program[] = [bake, room, speck, ink],
  ) {
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    await caughtUp()
    for (const { program } of asked) {
      if (parallel)
        await until(() =>
          gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
        )
      const isLinked = gl.getProgramParameter(program, gl.LINK_STATUS)
      if (!isLinked && !gl.isContextLost())
        throw new Error(`[game] ${gl.getProgramInfoLog(program)}`)
    }
  }

  let sight: Promise<void> | null = null

  // Answers once it can be seen.
  function hang(...stars: Parameters<typeof sky.hang>) {
    sky.hang(...stars)
    return (sight ??= sky.open(compiled))
  }

  const models: Model[] = []
  const roomShape = gl.createVertexArray()
  const speckShape = gl.createVertexArray()
  const speckBuffer = gl.createBuffer()
  const lightTarget = gl.createFramebuffer()
  let atlas: {
    height: number
    day: WebGLTexture
    night: WebGLTexture
    // What is around each texel, the light of the lamps, and the sun that bounces.
    light: readonly WebGLTexture[]
  } | null = null

  // Paints everything in memory first: one big upload is much faster than hundreds of small ones.
  function load(bodies: readonly (readonly Part[])[]) {
    const { slots, height } = layOut(
      bodies.flatMap((parts) => parts.flatMap((part) => part.charts)),
    )
    atlas = {
      height,
      day: picture(ATLAS_WIDTH, height),
      night: picture(ATLAS_WIDTH, height),
      light: [0, 1, 2, 3].map(() => picture(ATLAS_WIDTH, height)),
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightTarget)
    atlas.light.forEach((made, index) =>
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0 + index,
        gl.TEXTURE_2D,
        made,
        0,
      ),
    )
    const count = bodies.reduce(
      (sum, parts) =>
        sum +
        parts.reduce(
          (total, { charts }) =>
            total +
            charts.reduce(
              (all, { triangles, sheet = [] }) =>
                all + triangles.length + sheet.length,
              0,
            ),
          0,
        ),
      0,
    )
    const buffer = new ArrayBuffer((count / STRIDE) * CORNER)
    const floats = new Float32Array(buffer)
    const bytes = new Int8Array(buffer)
    let corner = 0
    // On the edge itself, a texel would be read from the next chart.
    const inset = (value: number, size: number) =>
      Math.min(size - 0.01, Math.max(0.01, value))
    const write = ({ x, y, chart }: Slot, numbers: readonly number[]) => {
      for (let at = 0; at < numbers.length; at += STRIDE) {
        const start = corner * 6
        floats[start] = numbers[at]
        floats[start + 1] = numbers[at + 1]
        floats[start + 2] = numbers[at + 2]
        bytes[start * 4 + 12] = numbers[at + 3] * 127
        bytes[start * 4 + 13] = numbers[at + 4] * 127
        bytes[start * 4 + 14] = numbers[at + 5] * 127
        bytes[start * 4 + 15] = chart.side
        floats[start + 4] = x + inset(numbers[at + 6], chart.width)
        floats[start + 5] = y + inset(numbers[at + 7], chart.height)
        corner += 1
      }
    }
    for (const parts of bodies) {
      const { own, cut, whole } = piecesOf(parts)
      const slotOf = ({ chart }: { chart: Chart }) => slots.get(chart)!
      const first = corner
      for (const piece of cut) write(slotOf(piece), piece.chart.triangles)
      const middle = corner
      for (const piece of whole) write(slotOf(piece), piece.chart.triangles)
      const drawn = corner
      for (const piece of cut) write(slotOf(piece), piece.chart.sheet!)
      models.push({
        slots: own.map(slotOf),
        drawn: [first, drawn - first],
        unfolded: [middle, corner - middle],
      })
    }
    gl.bindVertexArray(roomShape)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, buffer, gl.STATIC_DRAW)
    for (const [location, size, type, offset] of [
      [0, 3, gl.FLOAT, 0],
      [1, 4, gl.BYTE, 12],
      [2, 2, gl.FLOAT, 16],
    ]) {
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(
        location,
        size,
        type,
        type === gl.BYTE,
        CORNER,
        offset,
      )
    }
    gl.bindVertexArray(speckShape)
    gl.bindBuffer(gl.ARRAY_BUFFER, speckBuffer)
    for (const [location, size, offset] of [
      [0, 3, 0],
      [1, 4, 12],
      [2, 1, 28],
    ]) {
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, 32, offset)
    }
    return { width: ATLAS_WIDTH, height }
  }

  // What a post needs to turn the furniture back into boxes: nothing else asks for it.
  function takeApart(
    bodies: readonly { parts: readonly Part[]; dyes: readonly Vector[] }[],
  ) {
    const numbers: number[] = []
    for (const { parts, dyes } of bodies) {
      const { cut, whole } = piecesOf(parts)
      const write = (
        { bounds, index }: (typeof cut)[number],
        corners: readonly number[],
      ) => {
        for (let at = 0; at < corners.length; at += STRIDE) {
          const place = corners.slice(at, at + 3) as Vector
          numbers.push(...ontoBox(place, bounds), ...dyes[index])
        }
      }
      for (const piece of [...cut, ...whole])
        write(piece, piece.chart.triangles)
      for (const piece of cut) write(piece, piece.chart.sheet!)
    }
    gl.bindVertexArray(roomShape)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(numbers), gl.STATIC_DRAW)
    for (const [location, offset] of [
      [3, 0],
      [4, 12],
    ]) {
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset)
    }
  }

  function upload(
    texture: WebGLTexture,
    { x, y, width, height }: Area,
    pixels: Uint32Array,
  ) {
    const bytes = new Uint8Array(pixels.buffer)
    const kind = [gl.RGBA, gl.UNSIGNED_BYTE] as const
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    // Filled in one go: a browser clears a texture before it takes a part of it.
    if (width === ATLAS_WIDTH)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        width,
        height,
        0,
        ...kind,
        bytes,
      )
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, width, height, ...kind, bytes)
  }

  // The colors of an area of the atlas, by day and by night.
  function color(area: Area, day: Uint32Array, night: Uint32Array) {
    if (!atlas) return
    upload(atlas.day, area, day)
    upload(atlas.night, area, night)
  }

  const space = gl.createTexture()

  function fill(cells: Uint8Array) {
    const { columns, rows, layers } = GRID
    gl.activeTexture(gl.TEXTURE0 + SPACE_UNIT)
    gl.bindTexture(gl.TEXTURE_3D, space)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texImage3D(
      gl.TEXTURE_3D,
      0,
      gl.R8UI,
      columns,
      rows,
      layers,
      0,
      gl.RED_INTEGER,
      gl.UNSIGNED_BYTE,
      cells,
    )
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
  }

  // Lights models where they stand. For the sun alone, when only the hour has changed.
  function light(
    items: readonly { id: number; model: Mat4 }[],
    sun: Vector,
    isJustSun: boolean,
  ) {
    if (!atlas) return
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightTarget)
    const all = [0, 1, 2, 3].map((index) => gl.COLOR_ATTACHMENT0 + index)
    gl.drawBuffers(isJustSun ? [gl.NONE, gl.NONE, gl.NONE, all[3]] : all)
    // The last channel is not made of sun.
    gl.colorMask(true, true, true, !isJustSun)
    gl.viewport(0, 0, ATLAS_WIDTH, atlas.height)
    gl.disable(gl.DEPTH_TEST)
    gl.useProgram(bake.program)
    gl.bindVertexArray(roomShape)
    gl.uniform1i(bake.at('u_space'), SPACE_UNIT)
    gl.uniform2f(bake.at('u_atlas'), ATLAS_WIDTH, atlas.height)
    gl.uniform3fv(bake.at('u_sun'), sun)
    gl.uniform1i(bake.at('u_justSun'), isJustSun ? 1 : 0)
    gl.uniform4fv(bake.at('u_lamps'), LAMP_PLACES)
    for (const { id, model } of items) {
      gl.uniformMatrix4fv(bake.at('u_model'), false, model)
      gl.drawArrays(gl.TRIANGLES, ...models[id - 1].unfolded)
    }
    gl.colorMask(true, true, true, true)
    gl.viewport(0, 0, view.width, view.height)
  }

  const view = { width: 1, height: 1 }
  const target = gl.createFramebuffer()
  let surfaces: {
    color: WebGLTexture
    data: WebGLTexture
    depth: WebGLTexture
  } | null = null

  function resize(width: number, height: number) {
    if (surfaces)
      for (const surface of Object.values(surfaces)) gl.deleteTexture(surface)
    surfaces = {
      color: picture(width, height),
      data: picture(width, height),
      depth: texture(
        gl.DEPTH_COMPONENT24,
        width,
        height,
        gl.DEPTH_COMPONENT,
        gl.UNSIGNED_INT,
      ),
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    for (const [attachment, surface] of [
      [gl.COLOR_ATTACHMENT0, surfaces.color],
      [gl.COLOR_ATTACHMENT1, surfaces.data],
      [gl.DEPTH_ATTACHMENT, surfaces.depth],
    ] as const)
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        attachment,
        gl.TEXTURE_2D,
        surface,
        0,
      )
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    Object.assign(view, { width, height })
    gl.viewport(0, 0, width, height)
  }

  const bind = (unit: number, made: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, made)
  }

  function drawItems(frame: Frame) {
    if (!atlas) return
    const { daylight, casters, dials } = frame
    gl.useProgram(room.program)
    gl.bindVertexArray(roomShape)
    for (const name of ['light', 'paint', 'folds', 'curves'] as const)
      gl.uniform1f(room.at(`u_${name}`), dials[name])
    gl.uniform4fv(room.at('u_sheet'), [...SHEET, ATLAS_WIDTH])
    ;[atlas.day, atlas.night, ...atlas.light].forEach((made, unit) =>
      bind(unit, made),
    )
    ;['u_day', 'u_night', 'u_around', 'u_near', 'u_far', 'u_bounce'].forEach(
      (name, unit) => gl.uniform1i(room.at(name), unit),
    )
    gl.uniform1i(room.at('u_space'), SPACE_UNIT)
    gl.uniformMatrix4fv(room.at('u_camera'), false, frame.camera)
    gl.uniform3fv(room.at('u_sun'), daylight.sun)
    gl.uniform3fv(room.at('u_ambient'), daylight.ambient)
    gl.uniform3fv(room.at('u_key'), daylight.key)
    gl.uniform3fv(room.at('u_beam'), daylight.beam)
    gl.uniform4fv(room.at('u_lamps'), LAMP_PLACES)
    gl.uniform3fv(
      room.at('u_shine'),
      LAMPS.flatMap(({ color: tint }, index) =>
        tint.map((channel) => channel * frame.lamps[index]),
      ),
    )
    gl.uniform3fv(room.at('u_lantern'), frame.lantern.at)
    gl.uniform3fv(room.at('u_lanternTint'), frame.lantern.color)
    const balls = casters.slice(0, CASTERS)
    if (balls.length > 0) {
      gl.uniform4fv(room.at('u_casters'), balls.flat())
      gl.uniform4fv(room.at('u_zone'), around(balls))
    }
    for (const item of frame.items) {
      gl.uniformMatrix4fv(room.at('u_model'), false, item.model)
      gl.uniform1f(room.at('u_id'), item.id)
      gl.uniform1f(room.at('u_fade'), item.fade)
      gl.uniform1f(room.at('u_dark'), item.dark)
      gl.uniform1f(room.at('u_glow'), item.glow)
      gl.uniform1f(room.at('u_marked'), item.marked ? 1 : 0)
      gl.uniform1i(room.at('u_casterCount'), item.isCaster ? 0 : balls.length)
      gl.drawArrays(gl.TRIANGLES, ...models[item.id - 1].drawn)
    }
  }

  function drawSpecks(data: readonly number[], camera: Mat4) {
    if (data.length === 0) return
    gl.useProgram(speck.program)
    gl.bindVertexArray(speckShape)
    gl.bindBuffer(gl.ARRAY_BUFFER, speckBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STREAM_DRAW)
    gl.uniformMatrix4fv(speck.at('u_camera'), false, camera)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE)
    gl.depthMask(false)
    gl.drawArrays(gl.POINTS, 0, data.length / 8)
    gl.depthMask(true)
    gl.disable(gl.BLEND)
  }

  function draw(frame: Frame) {
    if (!atlas || !surfaces) return
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.DEPTH_TEST)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    drawItems(frame)
    drawSpecks(
      frame.specks.flatMap(({ x, y, z, color, size }) => [
        x,
        y,
        z,
        ...color,
        size,
      ]),
      frame.camera,
    )

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.disable(gl.DEPTH_TEST)
    gl.useProgram(ink.program)
    bind(0, surfaces.color)
    bind(1, surfaces.data)
    bind(2, surfaces.depth)
    gl.uniform1i(ink.at('u_color'), 0)
    gl.uniform1i(ink.at('u_data'), 1)
    gl.uniform1i(ink.at('u_depth'), 2)
    gl.uniform2f(ink.at('u_range'), frame.near, frame.far)
    gl.uniform1f(ink.at('u_plain'), plain)
    gl.uniform1f(ink.at('u_outlines'), frame.dials.outlines)
    gl.uniform3fv(ink.at('u_sky'), frame.sky)
    gl.uniform1f(ink.at('u_dark'), frame.dark)
    gl.uniform1i(ink.at('u_space'), SPACE_UNIT)
    gl.uniform4fv(ink.at('u_veil'), frame.veil)
    gl.uniform3fv(ink.at('u_eye'), frame.eye)
    gl.uniformMatrix3fv(ink.at('u_view'), false, frame.view)
    gl.uniform3fv(ink.at('u_sun'), frame.daylight.sun)
    gl.uniform3fv(
      ink.at('u_beam'),
      frame.daylight.beam.map((channel) => channel * frame.dials.light),
    )
    gl.uniform4fv(ink.at('u_lamps'), LAMP_PLACES)
    gl.uniform4fv(
      ink.at('u_halos'),
      LAMPS.flatMap(({ color: tint, halo }, index) => [
        ...tint,
        halo * frame.lamps[index] * frame.dials.light,
      ]),
    )
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    sky.draw(frame.heavens, frame.dark, view)
  }

  return {
    compiled: () => compiled(),
    hang,
    fall: sky.fall,
    caughtUp,
    load,
    takeApart,
    color,
    fill,
    light,
    resize,
    draw,
    slotsOf: (id: number) => models[id - 1].slots,
  }
}
