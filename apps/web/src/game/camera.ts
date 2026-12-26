import type { Ray, Vector } from './parts'
import type { Mat4 } from './renderer'

export type Pose = {
  // What the camera looks at.
  x: number
  y: number
  z: number
  // Degrees; 45 and 30 give the classic isometric view.
  yaw: number
  pitch: number
  // Units of the room that fit in the smaller side of the free area.
  span: number
  // Narrow and far away looks isometric, wide and close is an eye.
  fov: number
}

export type Rect = { x: number; y: number; width: number; height: number }

const RADIANS = Math.PI / 180

const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export type Lens = {
  matrix: Mat4
  // From a place on the screen, -1 to 1, to the way that goes one unit deep.
  view: Float32Array
  eye: Vector
  near: number
  far: number
  toScreen: (at: Vector) => { x: number; y: number; isAhead: boolean }
  rayAt: (x: number, y: number) => Ray
}

// `free` is the part of the screen no panel covers: the target sits in its center.
export function lensOf(
  pose: Pose,
  free: Rect,
  screen: { width: number; height: number },
): Lens {
  const yaw = pose.yaw * RADIANS
  const pitch = pose.pitch * RADIANS
  const slope = Math.tan((pose.fov * RADIANS) / 2)
  const distance = pose.span / (2 * slope)
  const back: Vector = [
    Math.cos(pitch) * Math.cos(yaw),
    Math.cos(pitch) * Math.sin(yaw),
    Math.sin(pitch),
  ]
  const forward: Vector = [-back[0], -back[1], -back[2]]
  const eye: Vector = [
    pose.x + back[0] * distance,
    pose.y + back[1] * distance,
    pose.z + back[2] * distance,
  ]
  // The room is left-handed (x to the right, y towards the viewer), hence this order.
  const right: Vector = [Math.sin(yaw), -Math.cos(yaw), 0]
  const up = cross(forward, right)
  const near = Math.max(1.5, distance - 700)
  const far = distance + 900

  const smaller = Math.min(free.width, free.height)
  const scaleX = smaller / screen.width / slope
  const scaleY = smaller / screen.height / slope
  const offsetX = ((free.x + free.width / 2) / screen.width) * 2 - 1
  const offsetY = 1 - ((free.y + free.height / 2) / screen.height) * 2

  const rows = [right, up, forward].map((axis) => [...axis, -dot(axis, eye)])
  const depth = (far + near) / (far - near)
  const shift = (-2 * far * near) / (far - near)
  const matrix = new Float32Array(16)
  for (let column = 0; column < 4; column++) {
    const w = rows[2][column]
    matrix[column * 4] = rows[0][column] * scaleX + w * offsetX
    matrix[column * 4 + 1] = rows[1][column] * scaleY + w * offsetY
    matrix[column * 4 + 2] = w * depth + (column === 3 ? shift : 0)
    matrix[column * 4 + 3] = w
  }

  const view = new Float32Array([
    ...right.map((axis) => axis / scaleX),
    ...up.map((axis) => axis / scaleY),
    ...forward.map(
      (axis, index) =>
        axis -
        (right[index] * offsetX) / scaleX -
        (up[index] * offsetY) / scaleY,
    ),
  ])

  return {
    matrix,
    view,
    eye,
    near,
    far,
    toScreen(at) {
      const from: Vector = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]
      const w = dot(forward, from)
      const x = (dot(right, from) * scaleX) / w + offsetX
      const y = (dot(up, from) * scaleY) / w + offsetY
      return {
        x: ((x + 1) / 2) * screen.width,
        y: ((1 - y) / 2) * screen.height,
        isAhead: w > near,
      }
    },
    rayAt(x, y) {
      const a = ((x / screen.width) * 2 - 1 - offsetX) / scaleX
      const b = (1 - (y / screen.height) * 2 - offsetY) / scaleY
      const along = [0, 1, 2].map(
        (axis) => forward[axis] + right[axis] * a + up[axis] * b,
      ) as Vector
      const length = Math.hypot(...along)
      return {
        from: eye,
        along: along.map((value) => value / length) as Vector,
      }
    },
  }
}

// A flat thing to read from; `at` is its middle and `yaw` the way it faces.
export type Surface = {
  at: Vector
  yaw: number
  width: number
  height: number
}

const unitsPerPixel = (surface: Surface, panel: Rect) =>
  Math.min(surface.width / panel.width, surface.height / panel.height)

// Straight in front, at the distance where the surface fills the panel.
export const straightOn = (surface: Surface, panel: Rect): Pose => ({
  x: surface.at[0],
  y: surface.at[1],
  z: surface.at[2],
  yaw: surface.yaw,
  pitch: 0,
  span: unitsPerPixel(surface, panel) * Math.min(panel.width, panel.height),
  fov: 30,
})

// The transform that lays the panel on the surface, seen from anywhere; `none` once they match.
export function pinned(
  lens: Lens,
  surface: Surface,
  panel: Rect,
  screen: { width: number; height: number },
) {
  const units = unitsPerPixel(surface, panel)
  const angle = surface.yaw * RADIANS
  const across: Vector = [Math.sin(angle) * units, -Math.cos(angle) * units, 0]
  const down: Vector = [0, 0, -units]
  const origin = surface.at.map(
    (value, axis) =>
      value -
      (across[axis] * panel.width) / 2 -
      (down[axis] * panel.height) / 2,
  ) as Vector

  // From the room to pixels, before the division by the distance.
  const project = ([x, y, z]: Vector, w: number): Vector => {
    const at = (row: number) =>
      lens.matrix[row] * x +
      lens.matrix[row + 4] * y +
      lens.matrix[row + 8] * z +
      lens.matrix[row + 12] * w
    const depth = at(3)
    return [
      ((at(0) + depth) / 2) * screen.width - panel.x * depth,
      ((depth - at(1)) / 2) * screen.height - panel.y * depth,
      depth,
    ]
  }
  const start = project(origin, 1)
  const right = project(across, 0)
  const below = project(down, 0)

  const corners = [
    [0, 0],
    [panel.width, 0],
    [0, panel.height],
    [panel.width, panel.height],
  ].map(([x, y]) => {
    const [px, py, depth] = start.map(
      (value, axis) => value + right[axis] * x + below[axis] * y,
    )
    const off = Math.max(Math.abs(px / depth - x), Math.abs(py / depth - y))
    return { depth, off }
  })
  if (corners.some(({ depth }) => depth <= lens.near)) return null
  if (corners.every(({ off }) => off < 1)) return 'none'

  const cells = [right, below, [0, 0, 1], start].flatMap(([x, y, depth], at) =>
    at === 2 ? [0, 0, 1, 0] : [x, y, 0, depth].map((cell) => cell / start[2]),
  )
  return `matrix3d(${cells.map((cell) => cell.toFixed(8)).join()})`
}

// The short way round.
export const angleBetween = (from: number, to: number) =>
  ((((to - from) % 360) + 540) % 360) - 180

export function blend(from: Pose, to: Pose, t: number): Pose {
  const between = (a: number, b: number) => a + (b - a) * t
  const ratio = (a: number, b: number) => a * (b / a) ** t
  return {
    x: between(from.x, to.x),
    y: between(from.y, to.y),
    z: between(from.z, to.z),
    yaw: from.yaw + angleBetween(from.yaw, to.yaw) * t,
    pitch: between(from.pitch, to.pitch),
    // Along a ratio, otherwise the end of a zoom in feels slow.
    span: ratio(from.span, to.span),
    fov: ratio(from.fov, to.fov),
  }
}
