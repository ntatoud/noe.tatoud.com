import type { Chart, Part } from './parts'

const ROOM_VERTEX = `#version 300 es
in vec3 a_at;
in vec2 a_uv;
in float a_side;
uniform mat4 u_camera;
uniform mat4 u_model;
out vec2 v_uv;
flat out float v_side;
void main() {
  v_uv = a_uv;
  v_side = a_side;
  gl_Position = u_camera * u_model * vec4(a_at, 1.0);
}`

const ROOM_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
flat in float v_side;
uniform sampler2D u_day;
uniform sampler2D u_night;
uniform float u_dark;
uniform float u_fade;
uniform float u_id;
uniform float u_marked;
layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_data;
const float BAYER[16] = float[16](
  0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
  3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0
);
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
  if ((BAYER[cell.y * 4 + cell.x] + 0.5) / 16.0 > u_fade) discard;
  ivec2 at = ivec2(floor(v_uv));
  vec4 day = texelFetch(u_day, at, 0);
  if (day.a < 0.5) discard;
  o_color = vec4(mix(day.rgb, texelFetch(u_night, at, 0).rgb, u_dark), 1.0);
  o_data = vec4(u_id / 255.0, v_side / 255.0, u_marked, 1.0);
}`

const SPECK_VERTEX = `#version 300 es
in vec3 a_at;
in vec4 a_color;
in float a_size;
uniform mat4 u_camera;
out vec4 v_color;
void main() {
  v_color = a_color;
  gl_Position = u_camera * vec4(a_at, 1.0);
  gl_PointSize = a_size;
}`

const SPECK_FRAGMENT = `#version 300 es
precision highp float;
in vec4 v_color;
layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_data;
void main() {
  o_color = v_color;
  o_data = vec4(0.0, 0.0, 0.0, 0.0);
}`

const INK_VERTEX = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  gl_Position = vec4(corner * 4.0 - 1.0, 0.0, 1.0);
}`

// Dark outline where an object ends, light ridge where its top meets its front.
const INK_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D u_color;
uniform sampler2D u_data;
// Without a precision a sampler is lowp: Safari then draws steps of depth as outlines.
uniform highp sampler2D u_depth;
uniform vec2 u_range;
uniform float u_plain;
uniform vec3 u_sky;
uniform float u_dark;
out vec4 o_color;
float random(vec2 at) {
  return fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453);
}
// One star or none in each square, some with rays; they drift with the camera and twinkle.
vec4 starAt(vec2 pixel) {
  vec2 at = floor(pixel + u_sky.xy);
  vec2 square = floor(at / 22.0);
  float chance = random(square);
  if (chance > 0.6) return vec4(0.0);
  vec2 star = 4.0 + floor(vec2(random(square + 3.1), random(square + 7.7)) * 14.0);
  vec2 away = abs(at - square * 22.0 - star);
  float reach = chance < 0.05 ? 2.0 : 0.0;
  if (min(away.x, away.y) > 0.0 || max(away.x, away.y) > reach) return vec4(0.0);
  float shine = 0.65 + 0.35 * sin(u_sky.z + chance * 60.0);
  if (max(away.x, away.y) > 0.0) shine *= 0.55;
  vec3 tone = chance < 0.2 ? vec3(1.0, 0.85, 0.45) : vec3(0.92, 0.9, 1.0);
  return vec4(tone * shine, shine);
}
const vec2 FIELD = vec2(150.0, 74.0);
// One cloud or none in each field: bumps on a flat base, carried by the wind.
vec4 cloudAt(vec2 pixel) {
  vec2 at = floor(pixel + u_sky.xy + vec2(u_sky.z * 0.7, 0.0));
  float row = floor(at.y / FIELD.y);
  at.x += floor(random(vec2(row, 4.2)) * FIELD.x);
  vec2 field = floor(at / FIELD);
  if (random(field + 1.7) > 0.55) return vec4(0.0);
  float size = 0.6 + 0.4 * random(field + 5.3);
  vec2 from = at - field * FIELD - vec2(FIELD.x * 0.5, 22.0);
  if (from.y < 0.0) return vec4(0.0);
  float inside = -1.0;
  for (int bump = 0; bump < 5; bump++) {
    float chance = random(field + float(bump) * 2.9);
    float side = float(bump) - 2.0;
    float wide = (8.0 + chance * 13.0 - abs(side) * 1.5) * size;
    inside = max(inside, wide - length(from - vec2(side * 13.0 * size, 0.0)));
  }
  if (inside < 0.0) return vec4(0.0);
  bool isShaded = from.y < 3.0 || (from.y < 6.0 && mod(from.x + from.y, 2.0) < 1.0);
  return vec4(isShaded ? vec3(0.83, 0.82, 0.98) : vec3(0.98, 0.97, 1.0), 1.0);
}
vec4 skyAt(vec2 pixel) {
  return mix(cloudAt(pixel) * 0.9, starAt(pixel), u_dark);
}
float distanceAt(ivec2 at) {
  float depth = texelFetch(u_depth, at, 0).r * 2.0 - 1.0;
  return 2.0 * u_range.x * u_range.y /
    (u_range.y + u_range.x - depth * (u_range.y - u_range.x));
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  ivec2 last = textureSize(u_color, 0) - 1;
  vec4 color = texelFetch(u_color, at, 0);
  vec4 own = texelFetch(u_data, at, 0);
  float id = floor(own.r * 255.0 + 0.5);
  float side = floor(own.g * 255.0 + 0.5);
  float far = distanceAt(at);
  float ink = 1.0;
  bool halo = false;
  for (int step = 0; step < 4; step++) {
    ivec2 shift = ivec2(step == 0 ? 1 : step == 1 ? -1 : 0, step == 2 ? 1 : step == 3 ? -1 : 0);
    ivec2 there = clamp(at + shift, ivec2(0), last);
    vec4 other = texelFetch(u_data, there, 0);
    if (other.b > 0.5 && own.b < 0.5) halo = true;
    if (id <= u_plain) continue;
    float gap = distanceAt(there) - far;
    bool elsewhere = abs(other.r - own.r) > 0.002;
    if (gap > (elsewhere ? 1.6 : 7.0)) ink = 0.6;
    else if (step == 3 && side == 0.0 && !elsewhere && other.g > 0.002 && other.g < 0.018 && ink == 1.0)
      ink = 1.16;
  }
  if (halo) o_color = vec4(1.0, 0.97, 0.9, 1.0);
  else if (color.a == 0.0) o_color = skyAt(gl_FragCoord.xy);
  else o_color = vec4(color.rgb * ink, color.a);
}`

type Program = {
  program: WebGLProgram
  at: (name: string) => WebGLUniformLocation | null
}

export type Mat4 = Float32Array

type DrawItem = {
  id: number
  model: Mat4
  fade: number
  marked: boolean
}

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
  dark: number
  // How far the sky has drifted, in pixels, and the time that moves its stars and clouds.
  sky: readonly [x: number, y: number, time: number]
  items: readonly DrawItem[]
  specks: readonly Speck[]
}

type Slot = { chart: Chart; x: number; y: number }

type Model = { first: number; count: number; slots: Slot[] }

const ATLAS_WIDTH = 2048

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

  const room = link(ROOM_VERTEX, ROOM_FRAGMENT, ['a_at', 'a_uv', 'a_side'])
  const speck = link(SPECK_VERTEX, SPECK_FRAGMENT, [
    'a_at',
    'a_color',
    'a_size',
  ])
  const ink = link(INK_VERTEX, INK_FRAGMENT, [])

  // Asking about a program blocks the page until the GPU has caught up, so this waits for it first.
  async function compiled() {
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    const programs = [room, speck, ink].map(({ program }) => program)
    const until = async (isDone: () => boolean) => {
      while (!gl.isContextLost() && !isDone())
        await new Promise((resume) => setTimeout(resume, 8))
    }
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
    if (fence)
      await until(
        () => gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED,
      )
    for (const program of programs) {
      if (parallel)
        await until(() =>
          gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR),
        )
      const isLinked = gl.getProgramParameter(program, gl.LINK_STATUS)
      if (!isLinked && !gl.isContextLost())
        throw new Error(`[game] ${gl.getProgramInfoLog(program)}`)
    }
  }

  const models: Model[] = []
  const roomShape = gl.createVertexArray()
  const speckShape = gl.createVertexArray()
  const speckBuffer = gl.createBuffer()
  let atlas: { day: WebGLTexture; night: WebGLTexture } | null = null

  function load(bodies: readonly (readonly Part[])[]) {
    const { slots, height } = layOut(
      bodies.flatMap((parts) => parts.flatMap((part) => part.charts)),
    )
    atlas = {
      day: picture(ATLAS_WIDTH, height),
      night: picture(ATLAS_WIDTH, height),
    }
    const vertices: number[] = []
    for (const parts of bodies) {
      const model: Model = { first: vertices.length / 6, count: 0, slots: [] }
      for (const chart of parts.flatMap((part) => part.charts)) {
        const slot = slots.get(chart)!
        model.slots.push(slot)
        const { triangles, side, width, height: rows } = chart
        const inset = (value: number, size: number) =>
          Math.min(size - 0.01, Math.max(0.01, value))
        for (let index = 0; index < triangles.length; index += 5)
          vertices.push(
            triangles[index],
            triangles[index + 1],
            triangles[index + 2],
            slot.x + inset(triangles[index + 3], width),
            slot.y + inset(triangles[index + 4], rows),
            side,
          )
      }
      model.count = vertices.length / 6 - model.first
      models.push(model)
    }
    gl.bindVertexArray(roomShape)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
    ;[3, 2, 1].forEach((size, index) => {
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(
        index,
        size,
        gl.FLOAT,
        false,
        24,
        [0, 12, 20][index],
      )
    })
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
  }

  function upload(
    { chart, x, y }: Slot,
    lit: { day: Uint8ClampedArray; night: Uint8ClampedArray },
  ) {
    if (!atlas) return
    for (const theme of ['day', 'night'] as const) {
      gl.bindTexture(gl.TEXTURE_2D, atlas[theme])
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        x,
        y,
        chart.width,
        chart.height,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        lit[theme],
      )
    }
  }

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
    gl.viewport(0, 0, width, height)
  }

  const bind = (unit: number, made: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, made)
  }

  function drawItems(frame: Frame) {
    gl.useProgram(room.program)
    gl.bindVertexArray(roomShape)
    gl.uniformMatrix4fv(room.at('u_camera'), false, frame.camera)
    gl.uniform1i(room.at('u_day'), 0)
    gl.uniform1i(room.at('u_night'), 1)
    gl.uniform1f(room.at('u_dark'), frame.dark)
    for (const item of frame.items) {
      const { first, count } = models[item.id - 1]
      gl.uniformMatrix4fv(room.at('u_model'), false, item.model)
      gl.uniform1f(room.at('u_id'), item.id)
      gl.uniform1f(room.at('u_fade'), item.fade)
      gl.uniform1f(room.at('u_marked'), item.marked ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, first, count)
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
    bind(0, atlas.day)
    bind(1, atlas.night)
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
    gl.uniform3fv(ink.at('u_sky'), frame.sky)
    gl.uniform1f(ink.at('u_dark'), frame.dark)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  return {
    compiled,
    load,
    upload,
    resize,
    draw,
    slotsOf: (id: number) => models[id - 1].slots,
  }
}
