// Side-effect imports: they emit the content images and the stylesheet into the client build (ADR-0012).
import 'virtual:content'
import '@/features/games/comet-rally.webp'
import '@/styles/index.css'
import { createGame, type Game } from '@/game/game'
import { STATIONS } from '@/game/room'
import { loadSeason } from '@/game/seasons'
import { modelContext } from '@/lib/agent-door'
import { followReading, keepPlace, openBookmark } from '@/lib/bookmark'
import { createLoader } from '@/lib/loader'
import type { SeasonName } from '@/lib/season'
import { shapeOf } from '@/lib/shape'
import { setUpSheet } from '@/lib/sheet'
import { openSkyPage, type SkyPageControls } from '@/lib/sky-page'
import { createStars, type Stars } from '@/lib/stars'

const root = document.documentElement
const systemDark = matchMedia('(prefers-color-scheme: dark)')

// Storage throws when the visitor blocks site data; the page then simply follows the system.
function applySavedScheme() {
  try {
    root.dataset.colorScheme = localStorage.getItem('theme') ?? 'system'
  } catch {}
}

function toggleTheme() {
  const system = systemDark.matches ? 'dark' : 'light'
  const { colorScheme } = root.dataset
  const current = colorScheme === 'system' ? system : colorScheme
  const next = current === 'dark' ? 'light' : 'dark'
  const choice = next === system ? 'system' : next
  root.dataset.colorScheme = choice
  try {
    localStorage.setItem('theme', choice)
  } catch {}
}

async function copyEmail(button: HTMLElement) {
  const wrapper = button.closest<HTMLElement>('[data-slot=copy-email]')
  const status = wrapper?.querySelector('[role=status]')
  if (!wrapper || !status) return
  try {
    await navigator.clipboard.writeText(button.dataset.email ?? '')
    wrapper.dataset.status = 'copied'
    status.textContent = 'Copied'
  } catch {
    wrapper.dataset.status = 'failed'
    status.textContent = 'Select the address to copy it'
  }
  setTimeout(() => {
    delete wrapper.dataset.status
    status.textContent = ''
  }, 2500)
}

function isDark() {
  const { colorScheme } = root.dataset
  return (
    colorScheme === 'dark' || (colorScheme !== 'light' && systemDark.matches)
  )
}

// The height of the toolbar, in pixels: what is left of the room above the text.
const COVERED = 60

let game: Game | null = null

const introduction = () => document.querySelector<HTMLDetailsElement>('.dialog')

// On a phone it covers half of the room: once put away, it stays so from one page to the next.
let isIntroduced = false

function putIntroductionAway() {
  isIntroduced = true
  const dialog = introduction()
  if (dialog && shapeOf() !== 'wide') dialog.open = false
}

const nextPaint = () =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))

// The page is complete without the room: show it as a plain document.
function giveUp(error: unknown) {
  console.error(error)
  game = null
  delete root.dataset.game
  return null
}

let stars: Stars | null = null
let skyPage: SkyPageControls | null = null

// The last page visited before the telescope: a star remembers it.
let cameFrom = '/sky'

function openSky() {
  skyPage?.leave()
  if (location.pathname !== '/sky') cameFrom = location.pathname
  skyPage = game && stars && openSkyPage(stars, game, cameFrom)
}

// The stars come once the room is there: it never waits for them.
async function lightSky(game: Game) {
  stars = createStars({
    show(all, here) {
      game.hang(all, here).catch(console.error)
      skyPage?.refresh()
    },
    arrive: game.drop,
  })
  await stars.start()
  openSky()
  if (modelContext) void inviteAgents(stars)
}

// Few browsers have a door for agents: the others never download what is behind it.
async function inviteAgents(stars: Stars) {
  const { welcomeAgents } = await import('@/lib/agent')
  await welcomeAgents(stars, Object.keys(STATIONS), () => cameFrom)
}

async function openRoom() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-slot=room]')
  if (!canvas || root.dataset.game !== 'on') return null
  // The text comes first: it is readable while the room loads.
  await nextPaint()
  const season = await loadSeason(root.dataset.season as SeasonName)
  game = await createGame(canvas, season, {
    isDark,
    toggleTheme,
    go: (path) => location.assign(path),
    pointAtSky: (at) => skyPage?.pointAt(at),
    leaveIntroduction: putIntroductionAway,
  })
  game.visit(location.pathname, true)
  const isReady = game.start(createLoader())
  isReady.then(() => lightSky(game!)).catch(giveUp)
  return game
}

// For the buttons: a click made while the room is built counts too.
const room = openRoom().catch(giveUp)

const actions: Record<string, (button: HTMLElement) => unknown> = {
  'toggle-theme': toggleTheme,
  'toggle-sound': async () => (await room)?.toggleSound(),
  'open-radio': async () => (await room)?.openRadio(),
  'previous-channel': async () => (await room)?.seek(-1),
  'next-channel': async () => (await room)?.seek(1),
  recenter: async () => (await room)?.recenter(),
  // Asked during the tap itself, or iOS says no.
  'toggle-tilt': () => game?.toggleTilt(),
  'walk-back': async () => (await room)?.walkBy(-1),
  'walk-on': async () => (await room)?.walkBy(1),
  'copy-email': copyEmail,
  'find-star': () => skyPage?.find(),
  'share-star': () => skyPage?.share(),
  fullscreen: (button) =>
    button.closest('figure')?.querySelector('iframe')?.requestFullscreen(),
}

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-action]')
  if (button) void actions[button.dataset.action ?? '']?.(button)
})

// Pointing at a card lights up the object it is about.
function pointAt({ target }: Event) {
  const card = (target as Element).closest<HTMLElement>('[data-points-to]')
  if (card || document.querySelector('[data-points-to]'))
    game?.point(card?.dataset.pointsTo ?? null)
}

document.addEventListener('focusin', ({ target }) => {
  const { spot } = (target as HTMLElement).dataset
  if (spot) game?.approach(spot)
})

setUpSheet(() => {
  isIntroduced = !introduction()?.open
})

// Upright, the text slides over the room, which then has nothing to draw.
function rest() {
  const bar = document.querySelector('.panel-bar')
  const isCovered =
    shapeOf() === 'tall' &&
    bar !== null &&
    !document.querySelector('.panel[data-beside]') &&
    bar.getBoundingClientRect().top < COVERED
  root.toggleAttribute('data-covered', isCovered)
  game?.rest(isCovered)
}

document.addEventListener(
  'scroll',
  () => {
    rest()
    followScenes()
    followReading(scroller())
  },
  { capture: true, passive: true },
)
// The last thing a phone tells about a page it closes.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) keepPlace(location.pathname)
})
addEventListener('resize', () => {
  rest()
  followScenes()
})

// A page restored from the back/forward cache may predate the last theme change.
addEventListener('storage', applySavedScheme)
addEventListener('pageshow', applySavedScheme)

const sameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

function filterPosts(page: HTMLElement, tag: string) {
  let count = 0
  for (const card of page.querySelectorAll<HTMLElement>('[data-tags]')) {
    const tags = card.dataset.tags?.split(',') ?? []
    card.hidden = !tags.some((name) => sameTag(name, tag))
    if (!card.hidden) count += 1
  }
  for (const link of page.querySelectorAll('nav a')) {
    if (sameTag(link.textContent, tag))
      link.setAttribute('aria-current', 'page')
  }
  for (const intro of page.querySelectorAll<HTMLElement>('[data-intro]')) {
    intro.hidden = intro.dataset.intro !== 'filtered'
  }
  page.querySelector('[data-filter-label]')!.textContent =
    count === 0 ? 'No posts tagged' : 'Posts tagged'
  page.querySelector('[data-filter-tag]')!.textContent = tag
  page.querySelector('h2')!.textContent = `Posts tagged ${tag}`
}

// Each game is only downloaded when its cartridge is in.
const cartridges: Record<
  string,
  () => Promise<{ start: (root: HTMLElement) => () => void }>
> = {
  'comet-rally': () => import('@/comet-rally/comet-rally'),
}

let switchOff = () => {}

async function insertCartridge() {
  switchOff()
  switchOff = () => {}
  const root = document.querySelector<HTMLElement>('[data-game-cartridge]')
  const load = cartridges[root?.dataset.gameCartridge ?? '']
  if (!root || !load || !document.documentElement.dataset.game) return
  try {
    const { start } = await load()
    if (root.isConnected) switchOff = start(root)
  } catch (error) {
    console.error(error)
    root.dataset.state = 'broken'
  }
}

let followScenes = () => {}

// Few posts drive the room: the others never download how.
async function openScenes() {
  followScenes = () => {}
  const text = document.querySelector<HTMLElement>('[data-scenes]')
  if (!text) return
  const [scenes, game] = await Promise.all([import('@/lib/scenes'), room])
  if (game && text.isConnected)
    followScenes = scenes.openScenes(text, scroller(), game, isDark)
}

function setUpPage() {
  const blogPage = document.querySelector<HTMLElement>('[data-slot=blog-page]')
  const tag = new URLSearchParams(location.search).get('tag')
  if (blogPage && tag) filterPosts(blogPage, tag)
  if (isIntroduced) putIntroductionAway()
  void insertCartridge()
  void openScenes()
  openSky()
}

setUpPage()
delete root.dataset.filtering

if (import.meta.env.DEV)
  void import('@/lib/pick-season').then((picker) => picker.setUpSeasonPicker())

const pages = new Map<string, Promise<Document>>()

async function fetchPage(path: string) {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  const page = new DOMParser().parseFromString(
    await response.text(),
    'text/html',
  )
  const hero = page.querySelector<HTMLImageElement>('img[fetchpriority=high]')
  if (hero) new Image().src = hero.src
  return page
}

function loadPage(path: string) {
  let page = pages.get(path)
  if (!page) {
    page = fetchPage(path)
    page.catch(() => pages.delete(path))
    pages.set(path, page)
  }
  return page
}

// Files (feeds, images, markdown twins) have an extension, pages do not.
const isPage = (url: URL) =>
  url.origin === location.origin && !url.pathname.includes('.')

function preloadLink({ target }: Event) {
  const link = (target as Element).closest<HTMLAnchorElement>('a[href]')
  if (!link || !window.navigation) return
  const url = new URL(link.href)
  if (isPage(url) && url.href !== location.href)
    loadPage(url.pathname).catch(() => {})
}

for (const type of ['pointerover', 'focusin']) {
  document.addEventListener(type, preloadLink)
  document.addEventListener(type, pointAt)
}

const panelBody = () =>
  document.querySelector<HTMLElement>('[data-slot=panel-body]')

// Without the game the page itself scrolls. Upright, the whole panel does, over the room.
const scroller = () =>
  [document.querySelector('.panel'), panelBody()].find(
    (element) => element && /auto/.test(getComputedStyle(element).overflowY),
  ) ??
  document.scrollingElement ??
  root

openBookmark(scroller())

function markCurrentPlace(path: string) {
  for (const link of document.querySelectorAll('[data-slot=hud-nav] a')) {
    const href = link.getAttribute('href') ?? ''
    const isCurrent = href === '/' ? path === '/' : path.startsWith(href)
    if (isCurrent) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
}

// Reading starts in the panel; back in the room, on the sign of the place just left.
function moveFocus(from: string) {
  const sign = document.querySelector<HTMLElement>(
    `[data-spot="/${from.split('/')[1]}"]`,
  )
  const first = document.querySelector<HTMLElement>('main [data-first]')
  const target = first ?? panelBody() ?? sign
  target?.focus({ preventScroll: true })
}

async function showPage(event: NavigateEvent, from: string, path: string) {
  try {
    const page = await loadPage(path)
    if (event.signal.aborted) return
    const { head, body } = page.cloneNode(true) as Document
    const main = body.querySelector('main')
    if (!main) throw new Error(`${path} has no content`)
    for (const selector of ['title', 'link[rel=canonical]']) {
      const next = head.querySelector(selector)
      if (next) document.head.querySelector(selector)?.replaceWith(next)
    }
    // Only the content: the room and its toolbar stay alive between pages.
    document.querySelector('main')?.replaceWith(main)
    markCurrentPlace(path)
    setUpPage()
    game?.visit(path)
    openBookmark(scroller())
    rest()
    moveFocus(from)
  } catch {
    // The address has already changed: a reload shows what the server answers there.
    location.reload()
  }
}

// Browsers without the Navigation API load the page normally.
window.navigation?.addEventListener('navigate', (event) => {
  const url = new URL(event.destination.url)
  navigation.updateCurrentEntry({ state: scroller().scrollTop })
  if (
    event.canIntercept &&
    !event.hashChange &&
    event.navigationType !== 'reload' &&
    event.downloadRequest === null &&
    isPage(url)
  ) {
    const from = location.pathname
    keepPlace(from)
    event.intercept({
      focusReset: 'manual',
      handler: () => showPage(event, from, url.pathname),
    })
  }
})

// Firefox restores the scroll position too early, while the previous page may be too short for it.
window.navigation?.addEventListener('navigatesuccess', () => {
  const top = navigation.currentEntry?.getState()
  if (typeof top === 'number') scroller().scrollTop = top
})
