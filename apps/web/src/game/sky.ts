import { gapOf, type Star } from '@ntatoud/sky/star'

import type { Rect } from './camera'
import {
  kindNumber,
  LINK_FRAGMENT,
  LINK_VERTEX,
  MOON_FRAGMENT,
  MOON_VERTEX,
  STAR_FRAGMENT,
  STAR_VERTEX,
} from './glsl-sky'
import type { Program } from './renderer'

export type SkyView = {
  // The part of the screen that the sky is stretched over, in pixels of the room.
  rect: Rect
  // The room as an ellipse, for the stars to stay around it. Null where they are all above it.
  hole: { x: number; y: number; width: number; height: number } | null
  time: number
}

// Only the newest stars are tied to another: with thousands of them, the sky speaks for itself.
const LINKS = 80

// How many of the newest have a halo, then all their rays, then a few.
const NEWEST = 9
const NEAR = 70
const MIDDLE = 260

const MOON = [0.83, 0.3]

const MONTH = 29.530588853
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

// From 0 to 1: new, then full at the half.
const phaseAt = (now: number) => ((now - NEW_MOON) / 86_400_000 / MONTH) % 1

// Always the same for a star.
const seedOf = ({ name }: Star) => {
  let sum = 7
  for (const letter of name) sum = (sum * 31 + letter.charCodeAt(0)) % 9973
  return sum / 9973
}

function nearnessOf(rank: number) {
  if (rank <= NEWEST) return 2
  if (rank <= NEAR) return 1
  return rank <= NEAR + MIDDLE ? 0.5 : 0
}

// Each star holds on to the closest of those that were there before: together they grow like a branch.
function linksOf(stars: readonly Star[]) {
  const from = Math.max(1, stars.length - LINKS)
  return stars.slice(from).flatMap((star, index) => {
    const older = stars.slice(0, from + index)
    const closest = older.reduce((best, other) =>
      gapOf(star, other) < gapOf(star, best) ? other : best,
    )
    return [star, closest].flatMap(({ x, y }) => [x, y, 1, 0, 0, 0])
  })
}

const FLOATS = 6

// How the shader knows the star being placed, or looked at, and one that falls.
const MARKED = 3
const FALLING = 2.2

// The tail of a falling star, in points.
const TAIL = 20

export type Mark = Pick<Star, 'x' | 'y' | 'kind'>

// How far it has fallen, from 0 to 1.
export type Falling = { star: Star; share: number }

function tailOf({ star, share }: Falling) {
  const seed = seedOf(star)
  const side = seed < 0.5 ? -0.42 : 0.42
  return Array.from({ length: TAIL }, (_, index) => {
    const left = (1 - Math.max(0, share - index * 0.011)) ** 3
    return [
      star.x + side * left,
      star.y - 0.6 * left,
      kindNumber(star.kind),
      seed,
      index === 0 ? 1 : 0,
      index === 0 ? FALLING : (index / TAIL - 1) * (1 - share * 0.5),
    ]
  })
    .reverse()
    .flat()
}

export function createSky(
  gl: WebGL2RenderingContext,
  link: (
    vertex: string,
    fragment: string,
    attributes: readonly string[],
  ) => Program,
) {
  const attributes = ['a_place', 'a_look']
  const compile = () => ({
    star: link(STAR_VERTEX, STAR_FRAGMENT, attributes),
    branch: link(LINK_VERTEX, LINK_FRAGMENT, attributes),
    moon: link(MOON_VERTEX, MOON_FRAGMENT, attributes),
  })
  let programs: ReturnType<typeof compile> | null = null

  const layer = () => {
    const shape = gl.createVertexArray()
    const buffer = gl.createBuffer()
    gl.bindVertexArray(shape)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, FLOATS * 4, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FLOATS * 4, 8)
    let count = 0
    return {
      fill(data: readonly number[]) {
        count = data.length / FLOATS
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
      },
      draw(mode: number) {
        if (count === 0) return
        gl.bindVertexArray(shape)
        gl.drawArrays(mode, 0, count)
      },
    }
  }

  const stars = layer()
  const branches = layer()
  const tails = layer()
  const disc = layer()
  disc.fill([...MOON, 0, 0, 0, 0])

  return {
    // The room does not wait for its sky: the shaders are only asked for once it is there.
    async open(compiled: (programs: readonly Program[]) => Promise<void>) {
      const asked = compile()
      await compiled(Object.values(asked))
      programs = asked
    },

    // From the oldest to the newest. Those whose visitor is here now shine brighter.
    hang(all: readonly Star[], here: ReadonlySet<string>, mark: Mark | null) {
      const marked = mark
        ? [mark.x, mark.y, kindNumber(mark.kind), 0, 0, MARKED]
        : []
      stars.fill(
        all
          .flatMap((one, index) => [
            one.x,
            one.y,
            kindNumber(one.kind),
            seedOf(one),
            here.has(one.name) ? 1 : 0,
            here.has(one.name) ? 2 : nearnessOf(all.length - index),
          ])
          .concat(marked),
      )
      branches.fill(all.length > 1 ? linksOf(all) : [])
    },

    fall: (falling: readonly Falling[]) => tails.fill(falling.flatMap(tailOf)),

    // Behind the room, once it is drawn: `u_color` is bound to the first unit and says where it is.
    draw(
      { rect, hole, time }: SkyView,
      dark: number,
      screen: { width: number; height: number },
    ) {
      if (!programs) return
      const { star, branch, moon } = programs
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      const use = (program: Program) => {
        gl.useProgram(program.program)
        gl.uniform1i(program.at('u_color'), 0)
        gl.uniform2f(program.at('u_screen'), screen.width, screen.height)
        gl.uniform4f(
          program.at('u_rect'),
          rect.x,
          rect.y,
          rect.width,
          rect.height,
        )
        gl.uniform4f(
          program.at('u_hole'),
          hole?.x ?? 0,
          hole?.y ?? 0,
          hole?.width ?? 0,
          hole?.height ?? 0,
        )
        gl.uniform1f(program.at('u_dark'), dark)
        gl.uniform1f(program.at('u_time'), time)
      }
      if (dark > 0) {
        use(moon)
        gl.uniform1f(moon.at('u_phase'), phaseAt(Date.now()))
        disc.draw(gl.POINTS)
        use(branch)
        branches.draw(gl.LINES)
      }
      use(star)
      stars.draw(gl.POINTS)
      tails.draw(gl.POINTS)
      gl.disable(gl.BLEND)
    },
  }
}
