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
import { createAnimator, isCalm } from './effects'
import { clock, SHELL_SIZE } from './furniture'
import { listen, type Point } from './input'
import { createReader, SPREAD } from './open-book'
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
} from './room'
import type { Season } from './seasons/season'
import { bark, play, prepareBark } from './sound'
import { ROOM } from './space'
import { createStage } from './stage'
import { createWeather } from './weather'

const RADIANS = Math.PI / 180

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

const screenSize = () => ({ width: innerWidth, height: innerHeight })

// How long a page opened from the room ignores the pointer, in milliseconds.
const ARRIVAL = 600

const placeOf = (path: string) => `/${path.split('/')[1]}`

const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/'

type Hooks = {
  isDark: () => boolean
  toggleTheme: () => void
  go: (path: string) => void
}

const rect = (left: number, top: number, right: number, bottom: number) => ({
  x: left,
  y: top,
  width: Math.max(160, right - left),
  height: Math.max(160, bottom - top),
})

// The panel of a page that an object shows on itself.
const readingPanel = () =>
  document.querySelector<HTMLElement>('.panel[data-surface]')

const rectOf = (panel: HTMLElement): Rect => ({
  x: panel.offsetLeft,
  y: panel.offsetTop,
  width: panel.offsetWidth,
  height: panel.offsetHeight,
})

// The part of the screen that no panel covers.
function measure(isHome: boolean): Rect {
  const cover = document.querySelector<HTMLElement>('[data-cover]')
  const nav = document.querySelector<HTMLElement>('[data-slot=hud-nav]')
  const isNarrow = nav !== null && nav.offsetWidth > innerWidth * 0.8
  const left = nav && !isNarrow ? nav.offsetLeft + nav.offsetWidth : 0
  if (!cover?.offsetWidth) return rect(left, 0, innerWidth, innerHeight)
  const { offsetLeft, offsetTop, offsetWidth } = cover
  const isOpen = cover.hasAttribute('open')
  const isBeside = isOpen && offsetWidth < innerWidth * 0.8
  if (isNarrow && !isBeside) {
    // The strip above the panel is thin: rather crop the furniture than shrink it.
    const height = Math.max(200, offsetTop - 56)
    const middle = (56 + offsetTop) / 2
    return rect(0, middle - height / 2, innerWidth, middle + height / 2)
  }
  if (!isHome) return rect(left, 0, offsetLeft, innerHeight)
  // The dialog only covers a corner, so the room moves away without shrinking as much.
  const aside = isOpen ? (offsetLeft + offsetWidth) * 0.7 : left
  return rect(aside, 0, innerWidth, innerHeight)
}

export type Game = Awaited<ReturnType<typeof createGame>>

async function furnish(canvas: HTMLCanvasElement, season: Season) {
  const pace = createPacer()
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
  const weather = createWeather(season.weather)
  const particles = createParticles()
  const animator = createAnimator()
  const { animate, wait } = animator
  const reader = createReader(stage, animator)

  let path = '/'
  // Asked for from another page: it opens once the room is back.
  let isRadioNext = false
  let goal: Pose = { ...OVERVIEW }
  let pose: Pose = { ...OVERVIEW, yaw: 100, pitch: 62, span: 760 }
  let goalFree: Rect = { x: 0, y: 0, ...screenSize() }
  let free = goalFree
  let lens: Lens = lensOf(pose, free, screenSize())
  let dark = hooks.isDark() ? 1 : 0
  let marked: ReadonlySet<string> = new Set()
  let isStale = true
  let reading: { panel: HTMLElement; surface: Surface; rect: Rect } | null =
    null

  const radio = createRadio(stage, () => {
    isStale = true
  })

  const isHome = () => path === '/'
  const station = () => STATIONS[placeOf(path)]

  const overview = (): Pose => ({
    ...OVERVIEW,
    // A tall screen shows the room by its width, so it can come closer.
    span: innerHeight > innerWidth ? 420 : OVERVIEW.span,
  })

  const radioPose = (): Pose => ({
    ...RADIO_VIEW.pose,
    span: innerHeight > innerWidth ? 38 : RADIO_VIEW.pose.span,
  })

  function jumpIfCalm() {
    isStale = true
    if (!isCalm()) return
    pose = { ...goal }
    free = goalFree
  }

  // The furniture shows which document is open.
  function reflect(isFirst: boolean) {
    const open = documentAt(path)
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
    goalFree = measure(isHome())
    if (radio.isOpen()) goal = radioPose()
    else if (isHome()) goal = overview()
    else if (panel && place) {
      const rect = rectOf(panel)
      const surface = place.surface ?? SPREAD
      reading = { panel, surface, rect }
      goalFree = rect
      goal = straightOn(surface, rect)
    } else goal = { ...(place?.pose ?? LOST) }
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

  function visit(next: string, isFirst = false) {
    if (isHome() && !isFirst) settle()
    const isDeeper = next.length > path.length
    path = next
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
    lens = lensOf(pose, free, screenSize())
    pinPanel()
  }

  function recenter() {
    if (!isHome()) {
      hooks.go('/')
      return
    }
    play('back')
    radio.close()
    aim()
    jumpIfCalm()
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

  async function pet() {
    void bark()
    const head = stage.find('dog-head')
    if (head.lift > 0) return
    if (!isCalm()) particles.hearts([head.x, head.y, 26], pixelsPerUnit())
    await animate(260, (t) => {
      head.lift = t * 1.8
    })
    await wait(1500)
    await animate(500, (t) => {
      head.lift = 1.8 * (1 - t)
    })
  }

  const switches: Record<string, () => unknown> = {
    lamp: hooks.toggleTheme,
    'desk-lamp': hooks.toggleTheme,
    radio: useRadio,
    'radio-needle': useRadio,
    dog: pet,
    'dog-head': pet,
  }

  async function hop(id: string) {
    const body = stage.find(id)
    if (body.lift > 0 || body.slide.some(Boolean)) return
    const { outward } = body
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

  function tap(point: Point) {
    if (document.querySelector('.panel[data-arriving]')) return
    const id = stage.pick(lens.rayAt(point.x, point.y))?.id ?? ''
    if (id in switches) {
      play('click')
      void switches[id]()
      return
    }
    if (radio.isOpen()) {
      recenter()
      return
    }
    const target = stationOf(id)
    if (target && target === placeOf(path)) useHere(id)
    else if (target) hooks.go(target)
    else if (!isHome()) hooks.go(parentOf(path))
  }

  // What lights up: a whole station from afar, one of its objects up close.
  function groupOf(id: string): readonly string[] {
    if (id.startsWith('dog')) return ['dog', 'dog-head']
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
    const hit = point && stage.pick(lens.rayAt(point.x, point.y))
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

  const controls = listen(canvas, {
    hover,
    tap,
    turn(dx, dy) {
      if (reading || radio.isOpen()) return
      const base = isHome() ? null : (station()?.pose ?? LOST)
      goal.yaw += dx * 0.35
      goal.pitch = clamp(goal.pitch + dy * 0.25, 4, 82)
      if (base)
        goal.yaw = base.yaw + clamp(angleBetween(base.yaw, goal.yaw), -45, 45)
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
      const base = isHome() ? null : (station()?.pose ?? LOST)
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
    const pace = controls.isTouching() ? 18 : 4.6
    const t = isCalm() ? 1 : 1 - Math.exp(-seconds * pace)
    pose = blend(pose, goal, t)
    const between = (from: number, to: number) => from + (to - from) * t
    free = {
      x: between(free.x, goalFree.x),
      y: between(free.y, goalFree.y),
      width: between(free.width, goalFree.width),
      height: between(free.height, goalFree.height),
    }
    return true
  }

  // Whatever is between the camera and the room dissolves, like in a doll's house.
  function clearView(seconds: number) {
    const [x, y] = lens.eye
    let isMoving = false
    const step = isCalm() ? 1 : seconds * 5
    const towards = (body: { fade: number }, target: number) => {
      if (body.fade === target) return
      body.fade =
        body.fade < target
          ? Math.min(target, body.fade + step)
          : Math.max(target, body.fade - step)
      isMoving = true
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

  function placeSigns() {
    for (const sign of document.querySelectorAll<HTMLElement>('[data-spot]')) {
      const { spot = '' } = sign.dataset
      const place = spot === 'radio' ? RADIO_VIEW : STATIONS[spot]
      if (!place) continue
      const { x, y, isAhead } = lens.toScreen(place.sign)
      sign.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 100%)`
      sign.dataset.ahead = String(isAhead)
    }
  }

  let beat = 0

  // Small signs of life, a few times per second.
  function live() {
    beat += 1
    const dog = stage.find('dog')
    dog.squash = 1 + Math.sin(beat / 4) * 0.025
    for (const body of stage.floaters()) body.lift = 1 + Math.sin(beat / 7)
    if (beat % 6 === 0) {
      const { x, y, z } = stage.find('mug')
      particles.steam([x, y, z + 9])
    }
    if (beat % 5 === 0 && dark < 0.5)
      particles.dust([
        120 + Math.random() * 60,
        30 + Math.random() * 60,
        20 + Math.random() * 40,
      ])
    if (beat % 9 === 0 && radio.isPlaying()) particles.note([158, 14, 52])
    if (beat % 300 === 0) stage.repaint('clock', clock(new Date()))
  }

  let last = performance.now()
  let lastBeat = 0

  function dim(seconds: number) {
    const target = hooks.isDark() ? 1 : 0
    if (dark === target) return false
    const step = isCalm() ? 1 : seconds / 0.6
    dark = dark < target ? Math.min(1, dark + step) : Math.max(0, dark - step)
    return true
  }

  function frame(now: number) {
    requestAnimationFrame(frame)
    const seconds = Math.min(0.05, Math.max(0, now - last) / 1000)
    last = now
    const isDimming = dim(seconds)
    const isTravelling = moveCamera(seconds)
    if (isTravelling) {
      lens = lensOf(pose, free, screenSize())
      pinPanel()
      radio.pin(lens)
    }
    const isOpening = clearView(seconds)
    const isAnimating = animator.isBusy() || particles.isBusy()
    animator.update(now)

    const isBeat = !isCalm() && now - lastBeat > 90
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
      dark,
      marked,
      sky: [pose.yaw * 3, pose.pitch * -3, beat / 6],
      specks: isCalm()
        ? particles.specks()
        : [...weather(beat * 0.09), ...particles.specks()],
    })
    placeSigns()
  }

  function resize() {
    // One pixel of the room is two or three of the screen.
    const isSmall = innerWidth < 600 && devicePixelRatio >= 2
    const pixel = isSmall ? 1 : Math.min(innerWidth, innerHeight) > 1100 ? 3 : 2
    const width = Math.ceil(innerWidth / pixel)
    const height = Math.ceil(innerHeight / pixel)
    canvas.style.width = `${width * pixel}px`
    canvas.style.height = `${height * pixel}px`
    stage.resize(width, height)
    if (reading) {
      aim()
      pose = { ...goal }
    } else goalFree = measure(isHome())
    free = goalFree
    if (radio.isOpen()) goal = radioPose()
    else if (isHome()) goal.span = overview().span
    lens = lensOf(pose, free, screenSize())
    pinPanel()
    radio.pin(lens)
    isStale = true
  }

  resize()
  addEventListener('resize', resize)
  // Folding the dialog gives its place back to the room.
  document.addEventListener(
    'toggle',
    () => {
      goalFree = measure(isHome())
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
      await stage.lightUp(report)
      void prepareBark()
      canvas.dataset.ready = ''
      isStale = true
      requestAnimationFrame(frame)
    },
  }
}
