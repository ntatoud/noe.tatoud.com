import type { Actor } from './actor'
import { FRONT, HIND, NECK, TAIL } from './dog'
import { type Vector, X, Y, Z } from './parts'
import { type Mat4, STILL } from './renderer'

const RADIANS = Math.PI / 180

// How the dog holds itself, in degrees, and in units away from how it lies.
export type Posture = {
  rise: number
  pitch: number
  roll: number
  // Its paws, ahead of its middle and above the floor.
  front: number
  frontUp: number
  hind: number
  hindUp: number
  // Its head, along its back.
  forward: number
  up: number
  nod: number
  // Folded back.
  ears: number
  tail: number
  curl: number
  // 1 when its eyes are closed.
  lids: number
}

const LYING: Posture = {
  rise: 0,
  pitch: 0,
  roll: 0,
  front: 11,
  frontUp: 1.6,
  hind: -2,
  hindUp: 1.6,
  forward: 0,
  up: 0,
  nod: 0,
  ears: 0,
  tail: 0,
  curl: 0,
  lids: 0,
}

export const POSTURES = {
  lie: LYING,
  stand: { ...LYING, rise: 6, front: 5, hind: -9, forward: 1 },
  sit: {
    ...LYING,
    pitch: 42,
    front: 2.6,
    hind: -0.6,
    forward: 4.6,
    up: -2.6,
    tail: -34,
  },
  nap: {
    ...LYING,
    front: 9,
    forward: 5,
    up: -8,
    nod: -6,
    ears: 26,
    curl: 70,
    lids: 1,
  },
  flank: {
    ...LYING,
    roll: 80,
    front: 7,
    frontUp: -5,
    hind: -8,
    hindUp: -5,
    forward: 4,
    up: -7,
    ears: 20,
    tail: -60,
    lids: 1,
  },
  belly: {
    ...LYING,
    roll: 172,
    front: 6,
    frontUp: 0,
    hind: -5,
    hindUp: 0,
    forward: 3,
    up: -8,
    nod: 24,
    tail: -60,
  },
  bow: {
    ...LYING,
    rise: 6,
    pitch: -26,
    front: 13,
    hind: -9,
    forward: 1,
    nod: 14,
  },
  // Nose on the floor.
  sniff: {
    ...LYING,
    rise: 5.4,
    pitch: -14,
    front: 6,
    hind: -9,
    forward: 5,
    up: -7,
    nod: -30,
    tail: 12,
  },
  // Up on its hind legs.
  beg: {
    ...LYING,
    rise: 2,
    pitch: 62,
    front: 8,
    frontUp: 13,
    hind: -4,
    forward: 5,
    up: -4,
    tail: -40,
  },
} satisfies Record<string, Posture>

const placed = (frame: Mat4, [x, y, z]: Vector): Mat4 => {
  const next = frame.slice()
  for (const row of [0, 1, 2])
    next[12 + row] += frame[row] * x + frame[4 + row] * y + frame[8 + row] * z
  return next
}

const spun = (frame: Mat4, axis: number, degrees: number): Mat4 => {
  const next = frame.slice()
  const [a, b] = [((axis + 1) % 3) * 4, ((axis + 2) % 3) * 4]
  const [cos, sin] = [Math.cos(degrees * RADIANS), Math.sin(degrees * RADIANS)]
  for (const row of [0, 1, 2]) {
    next[a + row] = frame[a + row] * cos + frame[b + row] * sin
    next[b + row] = frame[b + row] * cos - frame[a + row] * sin
  }
  return next
}

// Where the back turns when it sits down.
const HIPS: Vector = [0, -6.6, 5.6]

// Of the line it rolls around, above the floor.
const MIDDLE = 6

// What a full breath adds to its height.
const BREATH = 0.035

// How far to swing both halves of a leg for its paw to reach a place. Straight down is 0.
function reach(
  ahead: number,
  up: number,
  [thigh, shin]: readonly [number, number],
  bend: number,
) {
  const far = Math.min(thigh + shin - 0.05, Math.max(2, Math.hypot(ahead, up)))
  const cosine = (thigh ** 2 + far ** 2 - shin ** 2) / (2 * thigh * far)
  const inner = Math.acos(Math.min(1, Math.max(-1, cosine)))
  const upper = Math.atan2(ahead, -up) + bend * inner
  const lower = Math.atan2(
    ahead - Math.sin(upper) * thigh,
    -Math.cos(upper) * thigh - up,
  )
  return [upper / RADIANS, lower / RADIANS]
}

// Away from where the paw stands.
type Step = { ahead: number; up: number }

export type Stance = {
  x: number
  y: number
  heading: number
  // Of its head, away from where it is heading.
  yaw: number
  look: number
  tilt: number
  wag: number
  // From -1 to 1.
  breath: number
  twitch: readonly [left: number, right: number]
  // Front left, front right, hind left, hind right.
  steps: readonly Step[]
}

// Puts every bone in its place, and answers where its head is.
export function createRig(find: (id: string) => Actor) {
  const move = (id: string, matrix: Mat4) => {
    find(id).matrix = matrix
  }

  // What the legs do happens in the upright plane of the dog, whatever its back does.
  function setLegs(
    root: Mat4,
    posture: Posture,
    { steps }: Stance,
    jointAt: (at: Vector) => Vector,
  ) {
    for (const [index, { ahead, up }] of steps.entries()) {
      const isFront = index < 2
      const { joint, lengths, bend } = isFront ? FRONT : HIND
      const [x, y, z] = joint
      const at = jointAt([index % 2 ? x : -x, y, z])
      const [upper, lower] = reach(
        (isFront ? posture.front : posture.hind) + ahead - at[1],
        (isFront ? posture.frontUp : posture.hindUp) + up - at[2],
        lengths,
        bend,
      )
      const thigh = spun(placed(root, at), X, upper)
      move(`dog-thigh-${index}`, thigh)
      const knee = placed(thigh, [0, 0, -lengths[0]])
      move(`dog-shin-${index}`, spun(knee, X, lower - upper))
    }
  }

  function setHead(at: Mat4, posture: Posture, stance: Stance) {
    const turned = spun(at, Z, -stance.yaw)
    const head = spun(
      spun(turned, X, posture.nod + stance.look),
      Y,
      stance.tilt,
    )
    move('dog-head', head)
    move('dog-lids', head)
    find('dog-lids').hidden = posture.lids < 0.5
    for (const [index, side] of [-1, 1].entries()) {
      const ear = spun(placed(head, [side * 4, -0.6, 3.4]), X, posture.ears)
      const aside = side * posture.ears * 0.6 + stance.twitch[index]
      move(`dog-ear-${index}`, spun(ear, Y, aside))
    }
    return head
  }

  return (posture: Posture, stance: Stance) => {
    const { pitch, rise } = posture
    const ground = spun(
      placed(STILL, [stance.x, stance.y, MIDDLE]),
      Z,
      -stance.heading,
    )
    const root = placed(spun(ground, Y, posture.roll), [0, 0, -MIDDLE])
    const hips = placed(root, [HIPS[0], HIPS[1], HIPS[2] + rise])
    const torso = placed(spun(hips, X, pitch), [-HIPS[0], -HIPS[1], -HIPS[2]])
    const chest = torso.slice()
    for (const row of [8, 9, 10]) chest[row] *= 1 + stance.breath * BREATH
    move('dog', chest)

    const [cos, sin] = [Math.cos(pitch * RADIANS), Math.sin(pitch * RADIANS)]
    const jointAt = ([x, y, z]: Vector): Vector => {
      const [ahead, up] = [y - HIPS[1], z - HIPS[2]]
      return [
        x,
        HIPS[1] + ahead * cos - up * sin,
        HIPS[2] + rise + ahead * sin + up * cos,
      ]
    }
    setLegs(root, posture, stance, jointAt)
    const tail = spun(placed(torso, TAIL), X, posture.tail)
    move('dog-tail', spun(tail, Z, stance.wag + posture.curl))
    const neck = jointAt([
      NECK[0],
      NECK[1] + posture.forward,
      NECK[2] + posture.up,
    ])
    return setHead(placed(root, neck), posture, stance)
  }
}

// From the head: what its mouth holds.
export const inMouth = (head: Mat4) => placed(head, [0, 9.4, -8])
