import { angleBetween, type Lens, type Rect } from './camera'
import { isCalm } from './effects'
import { createFloor, gap, type Spot } from './floor'
import { type Daylight, WINDOW } from './light'
import type { Vector } from './parts'
import type { Lantern, Mat4 } from './renderer'
import { createRig, inMouth, type Posture, POSTURES, type Stance } from './rig'
import type { Stage } from './stage'

const RADIANS = Math.PI / 180

// Units of the room in a second.
const WALK = 24
const TROT = 46
const RUN = 96

// Degrees in a second.
const TURN = 420

// How far it goes while each leg moves once.
const STRIDE = 17

// Frames in a second, while it moves and while it does not.
const LIVELY = 30
const QUIET = 11

// A pause that long is a place to stop, for a visitor who wants nothing to move.
const LONG = 4

const BED: Spot = [136, 186]
const BY_THE_LAMP: Spot = [40, 112]

const LANTERN: Vector = [1.7, 1.15, 0.3]

// A few seconds of its life. Each `yield` waits for the next frame, and answers how long it took.
type Script = Generator<void, void, number>

type Sight = { lens: Lens; area: Rect }

type View = {
  // Where the visitor is going to look from, and the part of the screen that nothing covers.
  sight: () => Sight
  daylight: () => Daylight
  // 0 by day, 1 by night.
  dark: () => number
  hearts: (at: Vector) => void
  snore: (at: Vector) => void
  // It sits next to a book for the visitor to open it, or it has just left it.
  suggest: (isThere: boolean) => void
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

const between = (low: number, high: number) =>
  low + Math.random() * (high - low)

const headingTo = ([ax, ay]: Spot, [bx, by]: readonly number[]) =>
  Math.atan2(bx - ax, by - ay) / RADIANS

const KEYS = Object.keys(POSTURES.lie) as (keyof Posture)[]

// Where a paw is in its step, from 0 to 1: on the floor going back, then in the air.
function stepAt(phase: number, length: number) {
  const at = phase - Math.floor(phase)
  if (at < 0.55) return { ahead: length * (1 - (2 * at) / 0.55), up: 0 }
  const through = (at - 0.55) / 0.45
  return {
    ahead: length * (2 * through - 1),
    up: Math.sin(through * Math.PI) * length * 0.62,
  }
}

// Diagonal pairs when it trots; when it runs, both front legs then both hind ones.
const TROTTING = [0, 0.5, 0.5, 0]
const RUNNING = [0, 0.09, 0.5, 0.59]

// The dog: what it does, and what it makes of the visitor.
export function createCompanion(stage: Stage, view: View) {
  const floor = createFloor(stage.isFull)
  const rig = createRig(stage.find)
  const duck = stage.find('duck')

  const stance: Stance = {
    x: BED[0],
    y: BED[1],
    heading: 60,
    yaw: 0,
    look: 0,
    tilt: 0,
    wag: 0,
    breath: 0,
    twitch: [0, 0],
    steps: [],
  }
  const pose: Posture = { ...POSTURES.nap }
  let posture: Posture = POSTURES.nap
  let gaze: (() => readonly number[]) | null = null
  // Something up there that it cannot help looking at, and until when.
  let sighting: { at: Vector; until: number } | null = null
  let tilt = 0
  // From 0 to 1: how much its tail wags.
  let mood = 0
  let speed = 0
  let phase = 0
  let time = 0
  let isHolding = false
  let isMoving = false
  let head: Mat4 = stage.find('dog-head').matrix!
  // The duck in the air.
  let flight: Script | null = null
  let current: Script = pause(Infinity)
  // It is going to stay as it is for a while.
  let isSettled = false

  const here = (): Spot => [stance.x, stance.y]
  const visitor = () => view.sight().lens.eye
  const facing = (spot: Spot) => headingTo(spot, visitor())

  // ————— What it sees —————

  // All of it: from its paws to its ears, and from one side to the other.
  function isInSight([x, y]: Spot, { lens, area } = view.sight()) {
    const { eye } = lens
    const away = Math.hypot(eye[0] - x, eye[1] - y)
    const [across, along] = [(y - eye[1]) / away, (eye[0] - x) / away]
    const places = [
      [0, 26],
      [-9, 4],
      [9, 4],
    ].map(([aside, up]): Vector => [x + across * aside, y + along * aside, up])
    return (
      places.every((at) => isOnScreen(lens, area, at)) &&
      !places.some((at) => isHidden(lens, at))
    )
  }

  function isOnScreen(lens: Lens, area: Rect, at: Vector) {
    const { x, y, isAhead } = lens.toScreen(at)
    return (
      isAhead &&
      x > area.x &&
      x < area.x + area.width &&
      y > area.y &&
      y < area.y + area.height
    )
  }

  function isHidden(lens: Lens, at: Vector) {
    const { x, y } = lens.toScreen(at)
    const hit = stage.pick(lens.rayAt(x, y))
    if (!hit || hit.id.startsWith('dog')) return false
    const far = (to: Vector) =>
      Math.hypot(...lens.eye.map((value, axis) => value - to[axis]))
    return far(hit.at) < far(at) - 5
  }

  // The first of them that the visitor sees, from the closest to the farthest.
  function firstSeen(offOf: (spot: Spot) => number, girth?: number) {
    const sight = view.sight()
    return floor
      .free(girth)
      .map((spot) => ({ spot, off: offOf(spot) }))
      .filter(({ off }) => off < Infinity)
      .sort((a, b) => a.off - b.off)
      .find(({ spot }) => isInSight(spot, sight))?.spot
  }

  const closestTo = (target: Spot) =>
    floor
      .free()
      .reduce((best, spot) =>
        gap(spot, target) < gap(best, target) ? spot : best,
      )

  // Part of the way across the clearing, and part of the way down.
  function spotIn(across: number, down: number) {
    const { lens, area } = view.sight()
    return firstSeen(([x, y]) => {
      const at = lens.toScreen([x, y, 6])
      return Math.hypot(
        at.x - area.x - area.width * across,
        at.y - area.y - area.height * down,
      )
    })
  }

  const feet = () => spotIn(0.46, 0.88) ?? here()

  // Right in the middle, where nobody can miss it.
  const inTheWay = () => spotIn(0.5, 0.6)

  // The middle of the light that the window throws on the floor.
  function inTheSun() {
    const [across, , up] = view.daylight().sun
    const isLit = ([x, y]: Spot) => {
      for (let at = 6; at < y - 8; at += 4)
        if (stage.isFull(x + across * at, y - at, up * at)) return false
      return true
    }
    const middle = (WINDOW.z0 + WINDOW.z1) / 2 / up
    const target: Spot = [(WINDOW.x0 + WINDOW.x1) / 2 - across * middle, middle]
    return firstSeen((spot) => {
      const off = gap(spot, target)
      return off < 40 && isLit(spot) ? off : Infinity
    }, 13)
  }

  // ————— What it can do —————

  function* pause(seconds: number): Script {
    isSettled = seconds >= LONG
    for (let left = seconds; left > 0;) left -= yield
  }

  function* hold(name: keyof typeof POSTURES, seconds: number): Script {
    posture = POSTURES[name]
    yield* pause(seconds)
  }

  // On the spot, with small steps.
  function* turnTo(heading: () => number): Script {
    for (;;) {
      const seconds = yield
      const off = angleBetween(stance.heading, heading())
      if (Math.abs(off) < 4) return
      const turned = clamp(off, -TURN * 0.6 * seconds, TURN * 0.6 * seconds)
      stance.heading += turned
      speed = 14
      phase += Math.abs(turned) / 90
    }
  }

  function* stepTo(target: Spot, pace: number, isLast: boolean): Script {
    while (gap(here(), target) > 1.5) {
      const seconds = yield
      const left = gap(here(), target)
      const off = angleBetween(stance.heading, headingTo(here(), target))
      stance.heading += clamp(off, -TURN * seconds, TURN * seconds)
      const isAhead = Math.max(0.08, Math.cos(off * RADIANS))
      const wanted =
        pace * isAhead * (isLast ? Math.min(1, left / 18 + 0.25) : 1)
      speed += (wanted - speed) * Math.min(1, seconds * 9)
      const step = Math.min(left, speed * seconds)
      stance.x += ((target[0] - stance.x) / left) * step
      stance.y += ((target[1] - stance.y) / left) * step
      phase += step / (speed > 70 ? STRIDE * 2 : STRIDE)
    }
  }

  function* go(to: Spot, pace: number): Script {
    if (gap(here(), to) < 5) return
    const wasDown = pose.rise < 3
    posture = POSTURES.stand
    if (wasDown) yield* pause(0.22)
    const corners = floor.route(here(), to)
    for (const [index, corner] of corners.entries())
      yield* stepTo(corner, pace, index === corners.length - 1)
  }

  function* shake(): Script {
    posture = POSTURES.stand
    for (let left = 0.7; left > 0;) {
      const seconds = yield
      left -= seconds
      stance.tilt = Math.sin(left * 46) * 16
    }
  }

  // ————— The duck —————

  function grip(next: boolean) {
    if (next === isHolding) return
    if (next) {
      isHolding = true
      stage.loosen('duck', true)
      return
    }
    // With reduced motion nothing was posed on the way: only this puts its mouth where it stands.
    show()
    isHolding = false
    const matrix = duck.matrix!
    duck.matrix = null
    putDuck(matrix[12], matrix[13])
  }

  function putDuck(x: number, y: number) {
    Object.assign(duck, { x, y, z: 0, lift: 0 })
    stage.loosen('duck', false)
  }

  function* fly(to: Spot): Script {
    const [x, y, z] = [duck.x, duck.y, duck.z]
    stage.loosen('duck', true)
    // Three bounces: until when, how far along the way, how high.
    const bounces = [
      [0, 0, 0],
      [0.55, 0.74, 34],
      [0.85, 0.93, 9],
      [1.02, 1, 3],
    ]
    for (let at = 0; at < 1.02; at += yield) {
      const next = bounces.findIndex(([until]) => at < until)
      const [from, start] = bounces[next - 1]
      const [until, end, height] = bounces[next]
      const t = (at - from) / (until - from)
      const along = start + (end - start) * t
      const ground = next === 1 ? z * (1 - t * t) : 0
      Object.assign(duck, {
        x: x + (to[0] - x) * along,
        y: y + (to[1] - y) * along,
        z: ground,
        lift: Math.sin(t * Math.PI) * height,
      })
    }
    putDuck(...(to as [number, number]))
  }

  // ————— What it wants —————

  // Runs after it, picks it up and drops it in front of the visitor.
  function* fetch(): Script {
    posture = POSTURES.stand
    mood = 1
    gaze = () => [duck.x, duck.y, duck.z + duck.lift]
    yield* pause(0.3)
    while (flight) yield* pause(0.1)
    yield* pickUp()
    yield* bringDuck()
  }

  function* pickUp(): Script {
    const [x, y] = [duck.x, duck.y]
    const away = gap(here(), [x, y])
    const short = Math.max(0, away - 15) / (away || 1)
    yield* go(
      [stance.x + (x - stance.x) * short, stance.y + (y - stance.y) * short],
      RUN,
    )
    yield* turnTo(() => headingTo(here(), [x, y]))
    yield* hold('sniff', 0.35)
    grip(true)
    gaze = null
    yield* hold('stand', 0.25)
  }

  function* bringDuck(): Script {
    try {
      const place = feet()
      yield* go(place, TROT * 1.3)
      yield* turnTo(() => facing(here()))
      gaze = null
      yield* hold('sniff', 0.3)
    } finally {
      grip(false)
    }
    mood = 1
    yield* hold('bow', 0.9)
    gaze = visitor
    yield* hold('sit', 5)
    gaze = () => [duck.x, duck.y, 4]
    yield* pause(1.6)
    gaze = visitor
    yield* pause(6)
  }

  // The visitor is back: it brings the duck, and it is beside itself.
  function* greet(book?: string): Script {
    mood = 1
    yield* pause(0.9)
    const place = feet()
    try {
      yield* go(place, RUN)
      yield* turnTo(() => facing(here()))
    } finally {
      grip(false)
    }
    gaze = visitor
    for (let count = 0; count < 3; count++) {
      view.hearts(headAt(14))
      yield* hold('bow', 0.4)
      yield* hold('beg', 0.55)
    }
    yield* hold('sit', book ? 2.4 : 5)
    if (book) yield* lead(book)
  }

  // Sits in front of a book, looks at it, then at the visitor, then at it again.
  function* lead(id: string): Script {
    const book = stage.find(id)
    const at: Vector = [book.x + 8, book.y, book.z + 10]
    const below: Spot = [46, at[1]]
    const seen = firstSeen((spot) => {
      const off = gap(spot, below)
      return off < 80 ? off : Infinity
    })
    try {
      yield* go(seen ?? closestTo(below), TROT)
      gaze = () => at
      yield* turnTo(() => headingTo(here(), at))
      posture = POSTURES.sit
      yield* pause(0.5)
      for (let out = 0; out < 1; out += (yield) * 4)
        book.slide = [7 * Math.min(1, out), 0, 0]
      view.suggest(true)
      for (let turns = 0; turns < 10; turns++) {
        mood = 1
        gaze = visitor
        yield* turnTo(() => facing(here()) - 24)
        posture = POSTURES.sit
        yield* pause(4)
        gaze = () => at
        yield* pause(1.6)
      }
    } finally {
      book.slide = [0, 0, 0]
      view.suggest(false)
    }
  }

  function* come(to: Spot): Script {
    mood = 1
    gaze = () => [...to, 0]
    yield* go(to, gap(here(), to) > 60 ? RUN : TROT)
    gaze = visitor
    yield* turnTo(() => facing(here()))
    yield* hold('sit', 7)
  }

  let strokes = 0

  function* enjoy(): Script {
    strokes += 1
    mood = 1
    gaze = visitor
    view.hearts(headAt(12))
    if (strokes >= 3) {
      gaze = null
      yield* hold('belly', 5)
      strokes = 0
      yield* shake()
      return
    }
    yield* turnTo(() => facing(here()))
    yield* hold('sit', 6)
    strokes = 0
  }

  function* nap(spot: Spot, name: 'flank' | 'nap'): Script {
    yield* go(spot, WALK)
    yield* turnTo(() => facing(here()) + (name === 'flank' ? 70 : 30))
    gaze = null
    yield* hold('lie', 1.6)
    mood = 0
    yield* hold(name, between(24, 40))
    yield* hold('bow', 1.3)
    yield* shake()
  }

  // Lies down exactly where it is in the way.
  function* attend(): Script {
    const spot = isInSight(here()) ? null : inTheWay()
    if (spot) yield* go(spot, TROT)
    gaze = visitor
    yield* turnTo(() => facing(here()) + 22)
    yield* hold('sit', 3)
    yield* hold('lie', between(9, 14))
  }

  function* sniffAround(): Script {
    const near = floor
      .free()
      .filter((spot) => gap(spot, here()) < 80 && gap(spot, here()) > 24)
    const spot = near[Math.floor(Math.random() * near.length)]
    if (!spot || !isInSight(spot)) return
    gaze = null
    yield* go(spot, WALK)
    yield* hold('sniff', 1.8)
    yield* hold('stand', 0.6)
  }

  function* watch(): Script {
    gaze = visitor
    yield* turnTo(() => facing(here()))
    posture = POSTURES.sit
    tilt = Math.random() < 0.5 ? 15 : -15
    yield* pause(1.8)
    tilt = 0
    yield* pause(between(3, 6))
  }

  function* rest(): Script {
    const sunny = view.dark() < 0.5 ? inTheSun() : undefined
    if (sunny) yield* nap(sunny, 'flank')
    else {
      const warm = firstSeen((spot) => gap(spot, BY_THE_LAMP))
      yield* nap(warm ?? here(), 'nap')
    }
  }

  function* routine(): Script {
    for (;;) {
      gaze = null
      tilt = 0
      if (!isInSight(here())) yield* attend()
      yield* rest()
      yield* watch()
      yield* sniffAround()
      yield* sniffAround()
      yield* watch()
    }
  }

  // On a page that does not exist: this is its place, and it does not understand either.
  function* wonder(): Script {
    yield* go(BED, TROT)
    gaze = visitor
    yield* turnTo(() => facing(here()) - 20)
    posture = POSTURES.sit
    for (;;) {
      tilt = 17
      yield* pause(between(4, 6))
      tilt = -14
      yield* pause(between(4, 6))
    }
  }

  // ————— How it moves —————

  const headAt = (above: number): Vector => [
    head[12],
    head[13],
    head[14] + above,
  ]

  function lookAround(seconds: number) {
    const isUp = Math.abs(posture.roll) < 1
    if (sighting && time > sighting.until) sighting = null
    const target = isUp ? (sighting?.at ?? gaze?.()) : undefined
    let [yaw, look] = [0, 0]
    if (target) {
      const from: Spot = [head[12], head[13]]
      yaw = clamp(
        angleBetween(stance.heading, headingTo(from, target)),
        -72,
        72,
      )
      const away = Math.max(6, gap(from, [target[0], target[1]]))
      look = clamp(
        Math.atan2((target[2] ?? 0) - head[14], away) / RADIANS,
        -34,
        36,
      )
    }
    const t = 1 - Math.exp(-seconds * 9)
    stance.yaw += (yaw - stance.yaw) * t
    stance.look += (look - stance.look) * t
    stance.tilt += (tilt - stance.tilt) * t
  }

  function fidget(seconds: number) {
    mood = Math.max(0.12, mood - seconds * 0.06)
    const isAsleep = posture.lids === 1
    stance.wag = isAsleep ? 0 : Math.sin(time * (7 + mood * 13)) * mood * 34
    stance.breath = Math.sin(time * (isAsleep ? 1.7 : 2.6))
    if (Math.random() < seconds * 0.5)
      stance.twitch = Math.random() < 0.5 ? [-16, 0] : [0, 16]
    else if (Math.random() < seconds * 9) stance.twitch = [0, 0]
    if (isAsleep && Math.random() < seconds * 1.1) view.snore(headAt(8))
  }

  const isBlinking = () => time % 4.3 < 0.13

  function settle(seconds: number) {
    const t = 1 - Math.exp(-seconds * 8)
    let left = 0
    for (const key of KEYS) {
      const off = posture[key] - pose[key]
      left = Math.max(left, Math.abs(off))
      pose[key] += off * t
    }
    return left > 0.4
  }

  // How it holds itself, with what its gait adds.
  function carried(): Posture {
    const isRunning = speed > 70
    const length = clamp(speed / 30, 0, 1) * (isRunning ? 6 : 4.4)
    const gait = isRunning ? RUNNING : TROTTING
    stance.steps = gait.map((shift) => stepAt(phase + shift, length))
    const swing = Math.sin(phase * Math.PI * 2)
    const bounce = isRunning
      ? Math.max(0, swing) * 3
      : Math.abs(swing) * length * 0.16
    return {
      ...pose,
      rise: pose.rise + bounce,
      pitch: pose.pitch + (isRunning ? swing * 8 : 0),
      lids: isBlinking() ? 1 : pose.lids,
    }
  }

  function live(seconds: number) {
    time += seconds
    const before = speed
    if (flight?.next(seconds).done) flight = null
    if (current.next(seconds).done) current = routine()
    if (speed === before) speed = Math.max(0, speed - seconds * 160)
    const isShifting = settle(seconds)
    lookAround(seconds)
    fidget(seconds)
    isMoving = isShifting || speed > 0 || flight !== null
  }

  function show() {
    head = rig(carried(), stance)
    if (isHolding) duck.matrix = inMouth(head)
  }

  function step(seconds: number) {
    const wasMoving = isMoving
    live(seconds)
    show()
    if (isMoving || wasMoving) stage.relight('dog')
  }

  // Goes straight to where the script leads.
  function skipAhead() {
    isSettled = false
    for (let count = 0; count < 1500 && !(isSettled && !isMoving); count++)
      live(1 / LIVELY)
    show()
    stage.relight('dog')
  }

  function run(script: Script) {
    current.return()
    gaze = null
    tilt = 0
    current = script
    if (isCalm()) skipAhead()
  }

  let clock = 0

  show()

  return {
    lantern: (): Lantern => {
      const glow = view.dark() * (0.92 + Math.sin(time * 2) * 0.08)
      return {
        at: headAt(-7),
        color: LANTERN.map((channel) => channel * glow) as Vector,
      }
    },
    sign: () => headAt(18),
    // Answers whether it has moved enough to be drawn again before the next beat.
    update(seconds: number) {
      if (isCalm()) return false
      clock += seconds
      if (clock < 1 / (isMoving ? LIVELY : QUIET)) return false
      step(Math.min(0.12, clock))
      clock = 0
      return isMoving
    },
    call: ([x, y]: Vector) => run(come(closestTo([x, y]))),
    pet: () => run(enjoy()),
    throwDuck() {
      if (flight || isHolding) return
      const target = firstSeen((spot) =>
        gap(spot, here()) > 50 && gap(spot, [duck.x, duck.y]) > 40
          ? Math.random()
          : Infinity,
      )
      flight = fly(target ?? feet())
      run(fetch())
    },
    lead: (id: string) => run(lead(id)),
    attend: () => run(attend()),
    wonder: () => run(wonder()),
    notice(at: Vector) {
      sighting = { at, until: time + 3.2 }
      mood = Math.max(mood, 0.6)
    },
    // The visitor is back: it was waiting at the other end of the room, with the duck.
    greet(book?: string) {
      const far = firstSeen((spot) => -gap(spot, visitor() as unknown as Spot))
      if (far) [stance.x, stance.y] = far
      Object.assign(pose, POSTURES.stand)
      posture = POSTURES.stand
      stance.heading = facing(here())
      grip(true)
      run(greet(book))
      show()
    },
  }
}
