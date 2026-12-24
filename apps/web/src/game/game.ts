import type { Star } from '@ntatoud/sky/star'

import { isJustIn, recall, remember } from '@/lib/memory'
import { shapeOf } from '@/lib/shape'

import type { Actor } from './actor'
import {
  angleBetween,
  blend,
  type Lens,
  lensOf,
  pinned,
  type Pose,
  type Rect,
  straightOn,
  type Surface,
} from './camera'
import { createCompanion } from './companion'
import { createDaytime } from './daytime'
import { blendDials, type Dials, gapBetween, WHOLE } from './dials'
import { createAnimator, isCalm } from './effects'
import { clearing, freeArea } from './free-area'
import { SHELL_SIZE } from './furniture'
import { createHeavens } from './heavens'
import { listen, type Point } from './input'
import { createReader, OPEN_BOOK, SPREAD } from './open-book'
import { createPacer } from './pace'
import { createParticles } from './particles'
import type { Vector } from './parts'
import { createRadio } from './radio'
import {
  BUILDERS,
  documentAt,
  documentOf,
  DOCUMENTS,
  HIDEABLE,
  LOST,
  nameOf,
  organizations,
  OVERVIEW,
  RADIO_VIEW,
  STATIONS,
  stationOf,
  suggestion,
} from './room'
import type { Season } from './seasons/season'
import { createSigns } from './signs'
import { bark, play, prepareBark } from './sound'
import { ROOM } from './space'
import { createStage } from './stage'
import { createTilt } from './tilt'
import { ALL_SPOTS, createWalk, PAGES_ON_THE_WAY } from './walk'
import { createWeather } from './weather'

const RADIANS = Math.PI / 180

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

const screenSize = () => ({ width: innerWidth, height: innerHeight })

// One pixel of the room, in pixels of the page: always a whole number of those of the screen.
function pixelSize() {
  if (shapeOf() !== 'wide')
    return Math.round(devicePixelRatio * 1.5) / devicePixelRatio
  return Math.min(innerWidth, innerHeight) > 1100 ? 3 : 2
}

// How long a page opened from the room ignores the pointer, in milliseconds.
const ARRIVAL = 600

const SKY = '/sky'

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 }

// Where a tap calls the dog.
const GROUND = ['floor', 'rug', 'doormat']

const placeOf = (path: string) => `/${path.split('/')[1]}`

const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/'

// What a post asks of the room while it is read.
export type Direction = {
  pose: Pose
  dials: Dials
  // The Station it looks at, for what stands in the way.
  place: string
}

// Whether the post on screen drives the room (`lib/scenes.ts`).
const hasScenes = () => document.querySelector('[data-scenes]') !== null

type Hooks = {
  isDark: () => boolean
  toggleTheme: () => void
  go: (path: string) => void
  // On the page of the sky: a place in it, and the star that is already there.
  pointAtSky: (at: { x: number; y: number; star: Star | null }) => void
  // Once the visitor walks around.
  leaveIntroduction: () => void
}

// The panel of a page that an object shows on itself. A phone has no room for that, except for a game.
const readingPanel = () =>
  document.querySelector<HTMLElement>(
    shapeOf() === 'wide'
      ? '.panel[data-surface]'
      : '.panel[data-surface]:has(.cartridge-game)',
  )

const rectOf = (panel: HTMLElement): Rect => ({
  x: panel.offsetLeft,
  y: panel.offsetTop,
  width: panel.offsetWidth,
  height: panel.offsetHeight,
})

export type Game = Awaited<ReturnType<typeof createGame>>

// Gives the canvas its size on the page, and answers how many pixels of the room fit in it.
function fit(canvas: HTMLCanvasElement) {
  const pixel = pixelSize()
  const width = Math.ceil(innerWidth / pixel)
  const height = Math.ceil(innerHeight / pixel)
  canvas.style.width = `${width * pixel}px`
  canvas.style.height = `${height * pixel}px`
  return { width, height }
}

async function furnish(canvas: HTMLCanvasElement, season: Season) {
  const pace = createPacer()
  // Before anything is drawn: later on, a new size blocks the page until the shaders are compiled.
  Object.assign(canvas, fit(canvas))
  const actors: Actor[] = []
  for (const build of BUILDERS) {
    actors.push(...build(season))
    await pace()
  }
  return createStage(canvas, actors, SHELL_SIZE)
}

export async function createGame(
  canvas: HTMLCanvasElement,
  season: Season,
  hooks: Hooks,
) {
  const stage = await furnish(canvas, season)
  const pace = createPacer()
  const weather = createWeather(season.weather)
  const particles = createParticles()
  const animator = createAnimator()
  const { animate } = animator
  const reader = createReader(stage, animator)
  const heavens = createHeavens(stage, canvas)
  const daytime = createDaytime(stage, animator, season, hooks.isDark)

  let path = '/'
  // Asked for from another page: it opens once the room is back.
  let isRadioNext = false
  let goal: Pose = { ...OVERVIEW }
  let pose: Pose = { ...OVERVIEW, yaw: 100, pitch: 62, span: 760 }
  let goalFree: Rect = { x: 0, y: 0, ...screenSize() }
  let free = goalFree
  let lens: Lens = lensOf(pose, free, screenSize())
  let marked: ReadonlySet<string> = new Set()
  let isStale = true
  let reading: { panel: HTMLElement; surface: Surface; rect: Rect } | null =
    null

  const radio = createRadio(stage, () => {
    isStale = true
  })

  const walk = createWalk()
  const signs = createSigns((spot) => {
    if (spot === 'dog') return isSuggesting ? companion.sign() : undefined
    return spot === 'radio' ? RADIO_VIEW.sign : STATIONS[spot]?.sign
  })
  // The Signs have to find their places again.
  let isPlanned = true
  // Nothing of the room is in sight.
  let isResting = false
  // The phone has been tilted.
  let isLeaning = false
  // The dog waits next to a book.
  let isSuggesting = false
  let suggested = suggestion(recall())
  let area: Rect = goalFree
  let direction: Direction | null = null
  let dials = WHOLE

  const companion = createCompanion(stage, {
    sight: () => ({ lens: lensOf(goal, goalFree, screenSize()), area }),
    daylight: daytime.daylight,
    dark: daytime.dark,
    hearts: (at) => {
      if (!isCalm()) particles.hearts(at, pixelsPerUnit())
    },
    snore: (at) => particles.snore(at),
    suggest: showSuggestion,
  })

  const isHome = () => path === '/'
  const station = () => STATIONS[direction?.place ?? placeOf(path)]
  const isOnFoot = () => shapeOf() !== 'wide'

  function homePose(): Pose {
    const pose = walk.pose(shapeOf())
    const isUprightTablet = pose === OVERVIEW && innerHeight > innerWidth
    // It shows the room by its width, so it can come closer.
    return { ...pose, span: isUprightTablet ? 420 : pose.span }
  }

  // Next to the text rather than under it.
  function pagePose(): Pose {
    if (direction) return { ...direction.pose }
    if (hasScenes()) return { ...OVERVIEW }
    const isBook = documentAt(path)?.cover !== undefined
    return { ...(isBook ? OPEN_BOOK : (station()?.pose ?? LOST)) }
  }

  const radioPose = (): Pose => ({
    ...RADIO_VIEW.pose,
    span: innerHeight > innerWidth ? 38 : RADIO_VIEW.pose.span,
  })

  const tilt = createTilt(() => {
    isLeaning = !isCalm() && !reading
  })

  // Where the camera is, and how the phone is held.
  function eyePose(): Pose {
    if (isCalm() || reading) return pose
    return {
      ...pose,
      yaw: pose.yaw - tilt.lean.across * 11,
      pitch: clamp(pose.pitch + tilt.lean.up * 8, Math.min(2, pose.pitch), 84),
    }
  }

  function jumpIfCalm() {
    isStale = true
    if (!isCalm()) return
    pose = { ...goal }
    free = goalFree
    heavens.follow(1)
    focus()
  }

  // The Sign of the dog says which book it waits next to.
  function showSuggestion(isThere: boolean) {
    isSuggesting = isThere
    const sign = document.querySelector<HTMLAnchorElement>('[data-spot=dog]')
    if (sign && isThere && suggested) {
      sign.href = suggested.path
      sign.querySelector('.sign-label')!.textContent = suggested.label
      sign.querySelector('.sign-about')!.textContent = suggested.title
    }
    signs.measure()
    isPlanned = isStale = true
  }

  // What the dog makes of where the visitor has gone.
  function callDog() {
    suggested = suggestion(recall())
    if (isHome() && suggested) companion.lead(suggested.book)
    else if (isHome() || station()) companion.attend()
    else companion.wonder()
    isStale = true
  }

  // Everything that follows the camera.
  function focus() {
    lens = lensOf(eyePose(), free, screenSize())
    pinPanel()
    radio.pin(lens)
  }

  // The furniture shows which document is open.
  function reflect(isFirst: boolean) {
    const open = hasScenes() ? undefined : documentAt(path)
    for (const { id } of DOCUMENTS)
      if (id.startsWith('tape:')) stage.find(id).hidden = open?.id === id
    if (open?.cover !== undefined) void read(open.id, open.cover, isFirst)
    else void reader.close()
  }

  // The text appears once the book is open.
  async function read(id: string, cover: number, isFirst: boolean) {
    const panel = readingPanel()
    if (!isFirst) panel?.setAttribute('data-closed', '')
    if (await reader.open(id, cover, isFirst))
      panel?.removeAttribute('data-closed')
  }

  // Where the camera goes for this page, given the room its panel leaves.
  function aim() {
    const panel = readingPanel()
    const place = station()
    reading = null
    goalFree = freeArea(shapeOf(), isHome())
    area = clearing(shapeOf(), isHome())
    signs.measure()
    isPlanned = true
    if (radio.isOpen()) goal = radioPose()
    else if (isHome()) goal = homePose()
    else if (panel && place) {
      const rect = rectOf(panel)
      const surface = place.surface ?? SPREAD
      reading = { panel, surface, rect }
      goalFree = rect
      goal = straightOn(surface, rect)
    } else goal = pagePose()
    lookUp()
    showStop()
  }

  // The stars spread out over what the camera is going to leave of the sky.
  function lookUp() {
    const next = lensOf(goal, goalFree, screenSize())
    heavens.aim(shapeOf(), next, path === SKY)
  }

  // The dots under the room.
  function showStop() {
    document
      .querySelector<HTMLElement>('[data-slot=walker]')
      ?.style.setProperty('--stop', String(walk.stop()))
    for (const [action, isEnd] of Object.entries(walk.ends()))
      document
        .querySelector(`[data-action=${action}]`)
        ?.toggleAttribute('data-end', isEnd)
  }

  // The page stays on its object while the camera travels.
  function pinPanel() {
    if (!reading) return
    const { panel, surface, rect } = reading
    const transform = pinned(lens, surface, rect, screenSize())
    panel.style.visibility = transform ? '' : 'hidden'
    panel.style.transform = transform ?? ''
    panel.toggleAttribute('data-travelling', transform !== 'none')
  }

  // The second tap of a double tap must not open what has just come under the finger.
  function settle() {
    const panel = document.querySelector('.panel')
    panel?.setAttribute('data-arriving', '')
    setTimeout(() => panel?.removeAttribute('data-arriving'), ARRIVAL)
  }

  // Where the camera starts when the site opens on this page.
  function standBack() {
    if (reading) {
      pose = { ...goal }
      free = goalFree
    } else if (!isHome())
      pose = { ...goal, span: goal.span * 1.8, yaw: goal.yaw + 26 }
  }

  // Back from a page, the visitor is still in front of its Station.
  function comeFrom(before: string) {
    if (before === '/' || !isOnFoot()) walk.reset()
    else walk.to(placeOf(before))
  }

  function visit(next: string, isFirst = false) {
    if (isHome() && !isFirst) settle()
    const isDeeper = next.length > path.length
    comeFrom(path)
    path = next
    direction = null
    marked = new Set()
    canvas.dataset.place = isHome() ? 'room' : 'station'
    if (isHome() && isRadioNext) radio.open()
    else radio.close()
    isRadioNext = false
    aim()

    if (isFirst) standBack()
    else play(documentAt(path) ? 'page' : isDeeper ? 'zoom' : 'back')

    reflect(isFirst)
    jumpIfCalm()
    focus()
    if (!isFirst) callDog()
  }

  function recenter() {
    if (!isHome()) {
      hooks.go('/')
      return
    }
    play('back')
    radio.close()
    walk.reset()
    aim()
    jumpIfCalm()
  }

  // To another place of the room, without opening it.
  function walkBy(steps: number) {
    if (!isHome() || radio.isOpen() || !walk.by(steps)) return
    play('zoom')
    aim()
    jumpIfCalm()
    follow()
  }

  // The dog comes along, unless it is already there.
  function follow() {
    if (!isSuggesting) companion.attend()
  }

  // A sign that has no room to be seen gets the visitor to come closer.
  function approach(spot: string) {
    if (!isHome() || !isOnFoot() || !walk.to(spot)) return
    aim()
    jumpIfCalm()
  }

  // On a page, the neighbor is another page.
  function goNext(dx: number) {
    const next = PAGES_ON_THE_WAY.indexOf(path) - Math.sign(dx)
    const isFar = Math.abs(dx) > innerWidth * 0.14
    if (isFar && PAGES_ON_THE_WAY.includes(path) && PAGES_ON_THE_WAY[next])
      hooks.go(PAGES_ON_THE_WAY[next])
    else aim()
  }

  function openRadio() {
    if (!isHome()) {
      // Browsers only let sound start during the click itself.
      radio.turnOn()
      isRadioNext = true
      hooks.go('/')
      return
    }
    radio.open()
    play('zoom')
    marked = new Set()
    aim()
    jumpIfCalm()
  }

  const useRadio = () => (radio.isOpen() ? radio.toggle() : openRadio())

  const pixelsPerUnit = () =>
    ((Math.min(free.width, free.height) / pose.span) * canvas.width) /
    innerWidth

  function pet() {
    void bark()
    companion.pet()
  }

  function throwDuck() {
    play('squeak')
    companion.throwDuck()
  }

  const DOG = stage.named('dog')

  const switches: Record<string, () => unknown> = {
    lamp: () => daytime.toggleLamp('lamp'),
    'desk-lamp': () => daytime.toggleLamp('desk-lamp'),
    clock: daytime.passDay,
    radio: useRadio,
    'radio-needle': useRadio,
    duck: throwDuck,
  }

  const switchOf = (id: string) => (id.startsWith('dog') ? pet : switches[id])

  async function hop(id: string) {
    const body = stage.find(id)
    if (body.lift > 0 || body.slide.some(Boolean)) return
    const { outward } = body
    stage.loosen(id, true)
    await animate(420, (t) => {
      const height = Math.sin(t * Math.PI)
      if (outward) {
        body.slide = outward.map((axis) => axis * height * -5) as Vector
        return
      }
      body.lift = height * 9
      body.squash = 1 + Math.sin(t * Math.PI * 2) * 0.08
    })
    body.lift = 0
    body.slide = [0, 0, 0]
    body.squash = 1
    stage.loosen(id, false)
  }

  // Its keepsake jumps, or comes off the wall, and its card comes into view in the panel.
  function showOrganization(id: string) {
    play('pick')
    void hop(id)
    document.querySelector(`[data-points-to="${id}"]`)?.scrollIntoView({
      block: 'center',
      behavior: isCalm() ? 'auto' : 'smooth',
    })
  }

  // Opens what belongs to the furniture on screen.
  function useHere(id: string) {
    const document = documentOf(id)
    if (id.startsWith('keepsake:')) showOrganization(id)
    else if (document)
      hooks.go(document.path === path ? parentOf(path) : document.path)
  }

  // From the room it leads to the page of the sky, and there to a place in it.
  function reachUp(point: Point) {
    if (isHome()) {
      hooks.go(SKY)
      return true
    }
    const at = path === SKY ? heavens.at(point, daytime.dark()) : null
    if (at) hooks.pointAtSky(at)
    return at !== null
  }

  // Around a text that drives the room, only what the text is about: a tap must not close it.
  function touched({ x, y }: Point) {
    const hit = stage.pick(lens.rayAt(x, y))
    if (!direction) return hit
    return hit && dials.folds === 1 && hit.id.endsWith('lamp') ? hit : null
  }

  function tap(point: Point) {
    if (document.querySelector('.panel[data-arriving]')) return
    const hit = touched(point)
    const id = hit?.id ?? ''
    const use = switchOf(id)
    if (use) {
      play('click')
      void use()
      isStale = true
      return
    }
    if (radio.isOpen()) {
      recenter()
      return
    }
    if (hit && isHome() && GROUND.includes(id)) {
      companion.call(hit.at)
      isStale = true
      return
    }
    if (!hit && (direction || reachUp(point))) return
    const target = stationOf(id)
    if (isSuggesting && id === suggested?.book) hooks.go(suggested.path)
    else if (target && target === placeOf(path)) useHere(id)
    else if (target) hooks.go(target)
    else if (!isHome()) hooks.go(parentOf(path))
  }

  // What lights up: a whole station from afar, one of its objects up close.
  function groupOf(id: string): readonly string[] {
    if (id.startsWith('dog')) return DOG
    if (id.startsWith('radio')) return ['radio', 'radio-needle']
    if (id in switches) return [id]
    if (radio.isOpen()) return []
    const target = stationOf(id)
    if (!target) return []
    if (target === placeOf(path)) return id.includes(':') ? [id] : []
    return membersOf(target)
  }

  function membersOf(target: string) {
    const { actors: own, items } = STATIONS[target]
    const keepsakes = organizations.map(({ id }) => `keepsake:${id}`)
    const all = [...DOCUMENTS.map(({ id }) => id), ...keepsakes]
    return [...own, ...all.filter((id) => items && id.startsWith(items))]
  }

  const tip = document.querySelector<HTMLElement>('[data-slot=room-tip]')

  function hover(point: Point | null) {
    const hit = point && touched(point)
    const id = hit?.id ?? ''
    const group = groupOf(id)
    if (group.some((member) => !marked.has(member))) play('hover')
    marked = new Set(group)
    isStale = true
    canvas.dataset.cursor = group.length === 0 ? 'none' : 'pointer'
    if (!tip) return
    const target = stationOf(id)
    const isAfar = target && target !== placeOf(path)
    const text = group.length > 0 && !isAfar ? nameOf(id) : null
    tip.hidden = !text
    if (!text || !point) return
    tip.textContent = text
    const right = Math.min(point.x + 16, innerWidth - tip.offsetWidth - 8)
    tip.style.translate = `${right}px ${point.y + 18}px`
  }

  function turn(dx: number, dy: number) {
    if (reading || radio.isOpen()) return
    const base = isHome() ? null : pagePose()
    goal.yaw += dx * 0.35
    goal.pitch = clamp(goal.pitch + dy * 0.25, 4, 82)
    if (base)
      goal.yaw = base.yaw + clamp(angleBetween(base.yaw, goal.yaw), -45, 45)
  }

  const controls = listen(canvas, {
    hover,
    tap,
    turn,
    isWalking: () => isOnFoot() && !reading && !radio.isOpen(),
    walk(dx) {
      if (!isHome()) {
        turn(dx * 0.5, 0)
        return
      }
      hooks.leaveIntroduction()
      walk.pull(-dx / (innerWidth * 0.8))
      goal = homePose()
    },
    release(dx) {
      if (!isHome()) {
        goNext(dx)
        return
      }
      const isElsewhere = walk.release()
      aim()
      if (!isElsewhere) return
      play('zoom')
      follow()
    },
    slide(dx, dy) {
      if (!isHome() || radio.isOpen()) return
      const units = goal.span / Math.min(goalFree.width, goalFree.height)
      const [sin, cos] = [
        Math.sin(goal.yaw * RADIANS),
        Math.cos(goal.yaw * RADIANS),
      ]
      const up = (dy * units) / Math.max(0.35, Math.sin(goal.pitch * RADIANS))
      goal.x = clamp(goal.x - sin * dx * units - cos * up, 0, ROOM.x)
      goal.y = clamp(goal.y + cos * dx * units - sin * up, 0, ROOM.y)
    },
    zoom(factor, point) {
      if (reading || radio.isOpen()) return
      const base = isHome() ? null : pagePose()
      const [low, high] = base ? [base.span * 0.4, base.span * 1.5] : [70, 560]
      const span = clamp(goal.span * factor, low, high)
      const hit = stage.pick(lens.rayAt(point.x, point.y))
      const pulled = 1 - span / goal.span
      goal.span = span
      if (!hit || pulled <= 0) return
      goal.x += (hit.at[0] - goal.x) * pulled
      goal.y += (hit.at[1] - goal.y) * pulled
      goal.z += (hit.at[2] - goal.z) * pulled
    },
    press(code) {
      if (code === 'KeyC' || (code === 'Escape' && radio.isOpen())) recenter()
      else if (code === 'Escape' && !isHome()) hooks.go(parentOf(path))
      else if (code in STEPS && isHome() && !radio.isOpen()) walkBy(STEPS[code])
      else return false
      return true
    },
  })

  function moveCamera(seconds: number) {
    const left =
      Math.abs(angleBetween(pose.yaw, goal.yaw)) +
      Math.abs(goal.pitch - pose.pitch) +
      Math.abs(goal.x - pose.x) +
      Math.abs(goal.y - pose.y) +
      Math.abs(goal.z - pose.z) +
      Math.abs(Math.log(goal.span / pose.span)) * 100 +
      Math.abs(goalFree.x - free.x) +
      Math.abs(goalFree.y - free.y) +
      Math.abs(goalFree.width - free.width) +
      Math.abs(goalFree.height - free.height)
    if (left < 0.05) return false
    const pace = controls.isTouching() ? 18 : direction ? 9 : 4.6
    const t = isCalm() ? 1 : 1 - Math.exp(-seconds * pace)
    pose = blend(pose, goal, t)
    const between = (from: number, to: number) => from + (to - from) * t
    free = {
      x: between(free.x, goalFree.x),
      y: between(free.y, goalFree.y),
      width: between(free.width, goalFree.width),
      height: between(free.height, goalFree.height),
    }
    heavens.follow(t)
    return true
  }

  // Answers whether the room is being taken apart, or put back together.
  function turnDials(seconds: number) {
    const target = direction?.dials ?? WHOLE
    daytime.hold(target.night)
    if (gapBetween(dials, target) < 0.002) {
      const isDone = dials === target
      dials = target
      return !isDone
    }
    const share = isCalm() ? 1 : 1 - Math.exp(-seconds * 9)
    dials = blendDials(dials, target, share, hooks.isDark())
    return true
  }

  // Whatever is between the camera and the room dissolves, like in a doll's house.
  function clearView(seconds: number) {
    const [x, y] = lens.eye
    let isMoving = false
    const step = isCalm() ? 1 : seconds * 5
    const towards = (body: Actor, target: number) => {
      if (body.fade === target) return
      body.fade =
        body.fade < target
          ? Math.min(target, body.fade + step)
          : Math.max(target, body.fade - step)
      isMoving = true
      if (body.fade === target) stage.weigh(body.id, target === 1)
    }
    for (const body of stage.walls()) {
      const [ox, oy] = body.outward!
      const isOutside =
        (ox > 0 && x > ROOM.x) ||
        (ox < 0 && x < 0) ||
        (oy > 0 && y > ROOM.y) ||
        (oy < 0 && y < 0)
      towards(body, isOutside ? 0 : 1)
    }
    for (const id of HIDEABLE)
      towards(stage.find(id), station()?.hides?.includes(id) ? 0 : 1)
    return isMoving
  }

  let beat = 0

  // Small signs of life, a few times per second.
  function live() {
    beat += 1
    daytime.beat(beat, radio.isPlaying())
    for (const body of stage.floaters()) body.lift = 1 + Math.sin(beat / 7)
    if (beat % 6 === 0) {
      const { x, y, z } = stage.find('mug')
      particles.steam([x, y, z + 9])
    }
    if (beat % 4 === 0) particles.dust(daytime.sunlit())
    if (beat % 9 === 0 && radio.isPlaying()) particles.note([158, 14, 52])
  }

  let last = performance.now()
  let lastBeat = 0

  // A still picture around the text of a document, which is what the visitor is here for.
  const isQuiet = () =>
    isCalm() || direction !== null || (reading !== null && documentAt(path))

  // Nothing comes between the telescope and the stars, and a snowfall that stops with the thumb looks like dust.
  const specks = () =>
    isCalm() || path === SKY || direction
      ? particles.specks()
      : [...weather(beat * 0.09, daytime.dark()), ...particles.specks()]

  // Each of them has to move, whether another does or not.
  const moveThings = (seconds: number) =>
    [
      !isQuiet() && companion.update(seconds),
      heavens.update(seconds),
      turnDials(seconds),
      animator.isBusy(),
      particles.isBusy(),
    ].includes(true)

  function frame(now: number) {
    if (isResting) return
    requestAnimationFrame(frame)
    const seconds = Math.min(0.05, Math.max(0, now - last) / 1000)
    last = now
    const isDimming = daytime.update(seconds)
    const isTravelling = moveCamera(seconds) || isLeaning
    if (isTravelling) {
      isLeaning = false
      focus()
    }
    const isOpening = clearView(seconds)
    const isAnimating = moveThings(seconds)
    animator.update(now)

    const isBeat = !isQuiet() && now - lastBeat > 90
    if (isBeat) {
      lastBeat = now
      live()
    }
    const mustDraw =
      isStale || isDimming || isTravelling || isOpening || isAnimating || isBeat
    if (!mustDraw) return
    particles.update(isAnimating ? seconds : isBeat ? 0.09 : 0)
    isStale = false
    stage.draw({
      lens,
      ...daytime.lighting(),
      lantern: companion.lantern(),
      marked: isSuggesting ? new Set([...marked, suggested!.book]) : marked,
      sky: [pose.yaw * 3, pose.pitch * -3, beat / 6],
      heavens: heavens.view(
        pose,
        lens,
        beat * 0.09,
        shapeOf() === 'wide' && isHome(),
      ),
      specks: specks(),
      dials,
    })
    if (isHome()) hangSigns(isTravelling)
  }

  function hangSigns(isTravelling: boolean) {
    if (isTravelling || isPlanned) {
      isPlanned = false
      const spots = isOnFoot() ? walk.spots() : ALL_SPOTS
      // That of the dog is only for where its book is in view.
      const guest = isSuggesting && spots.includes('/blog') ? 'dog' : undefined
      signs.plan(lensOf(goal, goalFree, screenSize()), spots, guest)
    }
    signs.hang(lens)
  }

  function resize() {
    const { width, height } = fit(canvas)
    stage.resize(width, height)
    aim()
    pose = { ...goal }
    free = goalFree
    heavens.follow(1)
    focus()
    isStale = true
  }

  await pace()
  resize()
  await pace()
  addEventListener('resize', resize)
  // The Signs are wider in their own font.
  void document.fonts.ready.then(() => {
    signs.measure()
    isPlanned = isStale = true
  })
  // Folding the dialog gives its place back to the room.
  document.addEventListener(
    'toggle',
    () => {
      goalFree = freeArea(shapeOf(), isHome())
      area = clearing(shapeOf(), isHome())
      lookUp()
      signs.measure()
      isPlanned = true
      jumpIfCalm()
    },
    true,
  )

  return {
    visit,
    toggleSound: radio.toggle,
    openRadio,
    seek: radio.seek,
    recenter,
    walkBy,
    approach,
    toggleTilt: tilt.toggle,
    async hang(...stars: Parameters<typeof heavens.hang>) {
      await heavens.hang(...stars)
      isStale = true
    },
    mark(...star: Parameters<typeof heavens.mark>) {
      heavens.mark(...star)
      isStale = true
    },
    // Somebody has just hung it: it falls into place, and the dog sees it too.
    drop(star: Star) {
      const at = heavens.drop(star, lens)
      if (isResting) return
      companion.notice(at)
      play('star')
      isStale = true
    },
    // Null once the post is closed.
    direct(next: Direction | null) {
      if (next) stage.takeApart()
      direction = next
      if (!next) return
      goal = { ...next.pose }
      jumpIfCalm()
    },
    rest(next: boolean) {
      if (next === isResting) return
      isResting = next
      last = performance.now()
      if (!isResting) requestAnimationFrame(frame)
    },
    // Marks the object a card is about, from the list in the panel.
    point(target: string | null) {
      const id = target && (documentAt(target)?.id ?? target)
      if (!id || !stage.has(id)) marked = new Set()
      else if (!marked.has(id)) {
        marked = new Set([id])
        if (id.startsWith('keepsake:')) void hop(id)
      }
      isStale = true
    },
    async start(report: (progress: number) => void) {
      const isBack = isJustIn() && Boolean(recall().hasMet)
      await daytime.open(report)
      if (isBack && isHome()) companion.greet(suggested?.book)
      else callDog()
      remember({ hasMet: true })
      void prepareBark()
      canvas.dataset.ready = ''
      isStale = true
      requestAnimationFrame(frame)
    },
  }
}
