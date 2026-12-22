// Side-effect imports: they emit the content images and the stylesheet into the client build (ADR-0012).
import 'virtual:content'
import '@/styles/index.css'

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

const actions: Record<string, (button: HTMLElement) => unknown> = {
  'toggle-theme': toggleTheme,
  'copy-email': copyEmail,
  fullscreen: (button) =>
    button.closest('figure')?.querySelector('iframe')?.requestFullscreen(),
}

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-action]')
  if (button) void actions[button.dataset.action ?? '']?.(button)
})

// A page restored from the back/forward cache may predate the last theme change.
addEventListener('storage', applySavedScheme)
addEventListener('pageshow', applySavedScheme)

function setUpHoverCard(card: HTMLElement) {
  const link = card.previousElementSibling as HTMLElement
  let timer = 0

  const show = () => {
    if (!card.isConnected) return
    card.togglePopover(true)
    const anchor = link.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = card
    const centered = anchor.left + (anchor.width - width) / 2
    const left = Math.max(8, Math.min(centered, innerWidth - width - 8))
    const below = anchor.bottom + 8
    const top = below + height > innerHeight ? anchor.top - height - 8 : below
    card.style.translate = `${left}px ${top}px`
  }
  const open = () => {
    clearTimeout(timer)
    timer = window.setTimeout(show, 200)
  }
  // The delay lets the pointer travel from the link to the card.
  const close = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => card.togglePopover(false), 150)
  }

  for (const element of [link, card]) {
    element.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') open()
    })
    element.addEventListener('pointerleave', close)
  }
  link.addEventListener('focus', () => {
    if (link.matches(':focus-visible')) open()
  })
  link.addEventListener('blur', close)
}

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

function setUpPage() {
  document
    .querySelectorAll<HTMLElement>('[data-slot=hover-card]')
    .forEach(setUpHoverCard)
  const blogPage = document.querySelector<HTMLElement>('[data-slot=blog-page]')
  const tag = new URLSearchParams(location.search).get('tag')
  if (blogPage && tag) filterPosts(blogPage, tag)
}

setUpPage()
delete root.dataset.filtering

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

document.addEventListener('pointerover', preloadLink)
document.addEventListener('focusin', preloadLink)

async function showPage(event: NavigateEvent, path: string) {
  try {
    const page = await loadPage(path)
    if (event.signal.aborted) return
    const { head, body } = page.cloneNode(true) as Document
    for (const selector of ['title', 'link[rel=canonical]']) {
      const next = head.querySelector(selector)
      if (next) document.head.querySelector(selector)?.replaceWith(next)
    }
    document.body.replaceWith(body)
    setUpPage()
  } catch {
    // The address has already changed: a reload shows what the server answers there.
    location.reload()
  }
}

// Browsers without the Navigation API load the page normally.
window.navigation?.addEventListener('navigate', (event) => {
  const url = new URL(event.destination.url)
  navigation.updateCurrentEntry({ state: scrollY })
  if (
    event.canIntercept &&
    !event.hashChange &&
    event.navigationType !== 'reload' &&
    event.downloadRequest === null &&
    isPage(url)
  ) {
    event.intercept({ handler: () => showPage(event, url.pathname) })
  }
})

// Firefox restores the scroll position too early, while the previous page may be too short for it.
window.navigation?.addEventListener('navigatesuccess', () => {
  const top = navigation.currentEntry?.getState()
  if (typeof top === 'number') scrollTo(0, top)
})
