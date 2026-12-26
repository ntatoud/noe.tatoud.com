// Run by Node with type stripping, on a build: keeps what makes the room good on a phone from being lost quietly.
import { readdir, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { brotliCompressSync } from 'node:zlib'

import { type Browser, chromium, type Page } from 'playwright-core'

const HEAVIEST = 150_000
const SMALLEST_SIGN = 44
const STOPS = 5
// Shown on arrival whatever the phone: neither the introduction nor the dog may cost them their place.
const FIRST_SIGNS = ['/blog', '/projects']

const PHONES = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [430, 932],
  [568, 320],
  [640, 360],
  [667, 375],
  [844, 390],
  [932, 430],
] as const

const POST = '/blog/what-is-mcp'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.avif': 'image/avif',
  '.png': 'image/png',
}

// Brotli is the only thing Netlify adds that counts here.
const COMPRESSED = new Set(['.html', '.js', '.css', '.wav'])

const client = new URL('../dist/client/', import.meta.url)

const server = createServer(async ({ url = '/' }, response) => {
  const { pathname } = new URL(url, 'http://localhost')
  const extension = extname(pathname) || '.html'
  const page = pathname === '/' ? '/index' : pathname
  const name = extname(pathname) ? pathname : `${page}.html`
  try {
    const file = await readFile(fileURLToPath(new URL(`.${name}`, client)))
    const isSmaller = COMPRESSED.has(extension)
    response.writeHead(200, {
      'content-type': TYPES[extension] ?? 'application/octet-stream',
      ...(isSmaller ? { 'content-encoding': 'br' } : {}),
    })
    response.end(isSmaller ? brotliCompressSync(file) : file)
  } catch {
    response.writeHead(404).end()
  }
})

const problems: string[] = []

async function open(
  browser: Browser,
  [width, height]: readonly [number, number],
  path: string,
  prepare?: (page: Page) => Promise<unknown>,
  isCalm = false,
) {
  const isPhone = Math.min(width, height) < 500
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: isPhone ? 2 : 1,
    isMobile: isPhone,
    hasTouch: isPhone,
    reducedMotion: isCalm ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  await prepare?.(page)
  const { port } = server.address() as AddressInfo
  await page.goto(`http://127.0.0.1:${port}${path}`)
  // A room that cannot open leaves the page as a plain document.
  const outcome = await page.waitForFunction(
    () =>
      document.querySelector('.room[data-ready]')
        ? 'open'
        : !document.documentElement.dataset.game && 'given up',
    undefined,
    { timeout: 60_000 },
  )
  if ((await outcome.jsonValue()) !== 'open')
    throw new Error(`the room does not open on ${path}`)
  return page
}

// The dog greets whoever comes back, which must not cost them the room.
async function checkReturn(browser: Browser, isCalm: boolean) {
  const comeBack = (page: Page) =>
    page.addInitScript(() =>
      localStorage.setItem('room', JSON.stringify({ hasMet: true })),
    )
  try {
    const page = await open(browser, [390, 844], '/', comeBack, isCalm)
    await page.context().close()
  } catch (error) {
    const motion = isCalm ? 'reduced motion' : 'usual motion'
    problems.push(`coming back, with ${motion}: ${String(error)}`)
  }
}

// An array filled with what is only known while drawing.
const REFUSED_BY_MALI = /^(?!\s*const\b).*\w\[\d+\]\s*\(/

// The GPUs of many phones refuse what every computer accepts: without this, only their owners would know.
async function checkShaders(browser: Browser) {
  const page = await open(browser, [390, 844], '/', (blank) =>
    blank.addInitScript(() => {
      const { prototype } = WebGL2RenderingContext
      const give = prototype.shaderSource
      const shaders: string[] = []
      Object.assign(window, { shaders })
      prototype.shaderSource = function (shader, source) {
        shaders.push(source)
        give.call(this, shader, source)
      }
    }),
  )
  const shaders = await page.evaluate(
    () => (window as unknown as { shaders: string[] }).shaders,
  )
  if (shaders.length === 0) problems.push('no shader to check')
  for (const line of shaders.join('\n').split('\n'))
    if (REFUSED_BY_MALI.test(line))
      problems.push(`Mali GPUs refuse this line of a shader: ${line.trim()}`)
  await page.context().close()
}

async function checkWeight(browser: Browser) {
  let total = 0
  const page = await open(browser, [390, 844], '/', async (blank) => {
    const session = await blank.context().newCDPSession(blank)
    await session.send('Network.enable')
    session.on('Network.loadingFinished', ({ encodedDataLength }) => {
      total += encodedDataLength
    })
  })
  // The bark comes last.
  await page.waitForLoadState('networkidle')
  await page.context().close()
  console.log(`home page: ${(total / 1000).toFixed(1)} KB`)
  if (total > HEAVIEST)
    problems.push(`the home page weighs ${total} bytes, over ${HEAVIEST}`)
}

type Box = { name: string; x: number; y: number; width: number; height: number }

// The Signs on screen and what they must not touch, once they have been drawn.
async function readSigns(page: Page) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  )
  return page.evaluate(() => {
    const read = (selector: string) =>
      [...document.querySelectorAll<HTMLElement>(selector)]
        .map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect()
          const name = element.dataset.spot ?? element.className
          return { name, x, y, width, height }
        })
        .filter(({ width }) => width > 0)
    return {
      signs: read('[data-hung]'),
      covers: read('.hud-name, .hud-tools, .hud-nav, .dialog, .walker'),
    }
  })
}

const touches = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height

async function checkSigns(browser: Browser, size: readonly [number, number]) {
  // Without the travels of the camera: only where it stops matters.
  const page = await open(browser, size, '/', undefined, true)
  const [width, height] = size
  const seen = new Set<string>()
  const check = async (where: string) => {
    const { signs, covers } = await readSigns(page)
    const complain = (text: string) =>
      problems.push(`${width}x${height}, ${where}: ${text}`)
    if (signs.length === 0) complain('no Sign at all')
    for (const [index, sign] of signs.entries()) {
      seen.add(sign.name)
      if (sign.height < SMALLEST_SIGN)
        complain(`the Sign ${sign.name} is ${sign.height}px high`)
      const isInside =
        sign.x >= 0 &&
        sign.y >= 0 &&
        sign.x + sign.width <= width &&
        sign.y + sign.height <= height
      if (!isInside) complain(`the Sign ${sign.name} leaves the screen`)
      for (const other of [...signs.slice(index + 1), ...covers])
        if (touches(sign, other))
          complain(`the Sign ${sign.name} touches ${other.name}`)
    }
  }
  await check('introduction open')
  for (const spot of FIRST_SIGNS)
    if (!seen.has(spot))
      problems.push(`${width}x${height}: ${spot} is not there on arrival`)
  await page.click('.dialog-name')
  for (let step = 0; step < STOPS; step++)
    await page.locator('[data-action=walk-back]').dispatchEvent('click')
  for (let stop = 0; stop < STOPS; stop++) {
    await check(`stop ${stop + 1}`)
    await page.locator('[data-action=walk-on]').dispatchEvent('click')
  }
  const all = await page
    .locator('[data-spot]')
    .evaluateAll((signs) =>
      signs.map((sign) => (sign as HTMLElement).dataset.spot ?? ''),
    )
  for (const spot of all)
    if (!seen.has(spot))
      problems.push(`${width}x${height}: no stop shows the Sign ${spot}`)
  await page.context().close()
}

// Hung for the check only, in a sky that no server keeps.
const STARS = ['tqkgtx.b2lj.spark.~', 'tqkgty.k0c5.compass.~blog']
const NEW_STAR = 'tqkguz.9ga2.spark.~sky'

// A star can be hung, and without a server the sky is still there.
async function checkSky(browser: Browser, isUp: boolean) {
  const where = `the sky, server ${isUp ? 'up' : 'down'}`
  const page = await open(browser, [360, 640], '/sky', async (blank) => {
    await blank.route('**/sky.txt', (route) =>
      route.fulfill({ body: STARS.join('\n') }),
    )
    await blank.route('**/api/**', (route) => {
      const isStar = route.request().url().endsWith('/star')
      const json = isStar ? { name: NEW_STAR } : { stars: [], here: [] }
      return isUp ? route.fulfill({ json }) : route.abort()
    })
  })
  const rows = page.locator('.star-row')
  await rows.nth(STARS.length - 1).waitFor()
  const button = page.locator('[data-slot=sky-form] button')
  const place = await button.boundingBox()
  const nav = await page.locator('.hud-nav').boundingBox()
  if (!place || !nav || place.y + place.height > nav.y)
    problems.push(`${where}: the button is not on screen on arrival`)
  await button.click()
  await page.locator('.sky-caption:not(:empty)').waitFor()
  const count = await rows.count()
  const isHung = await page.locator('[data-slot=sky-own]').isVisible()
  if (isHung !== isUp || count !== STARS.length + Number(isUp))
    problems.push(`${where}: ${count} stars, hung: ${isHung}`)
  await page.context().close()
}

// A page that counts what is drawn, scrolled to somewhere in its text.
async function openPost(
  browser: Browser,
  size: readonly [number, number],
  path: string,
) {
  const page = await open(browser, size, path, (blank) =>
    blank.addInitScript(() => {
      const { prototype } = WebGL2RenderingContext
      const draw = prototype.drawArrays
      Object.assign(window, { drawn: 0 })
      prototype.drawArrays = function (...asked) {
        ;(window as unknown as { drawn: number }).drawn += 1
        draw.apply(this, asked)
      }
    }),
  )
  const drawn = () =>
    page.evaluate(() => (window as unknown as { drawn: number }).drawn)
  return {
    page,
    drawn,
    scroll: (by: number) =>
      page.evaluate((distance) => {
        for (const selector of ['.panel', '.panel-body'])
          document.querySelector(selector)?.scrollBy(0, distance)
      }, by),
    // A slow machine takes its time to bring the camera there: only what never stops is a problem.
    async settle() {
      let count = Infinity
      for (let tries = 0; tries < 10 && count > 0; tries++) {
        const before = await drawn()
        await page.waitForTimeout(3000)
        count = (await drawn()) - before
      }
      return count
    },
  }
}

async function checkRest(browser: Browser, size: readonly [number, number]) {
  const { page, scroll, settle } = await openPost(browser, size, POST)
  await scroll(900)
  const count = await settle()
  const [width, height] = size
  console.log(`${width}x${height}, reading a post: ${count} drawings in 3 s`)
  if (count > 0)
    problems.push(`${width}x${height}: the room is drawn under a post`)
  await page.context().close()
}

// The posts that drive the room, drafts included.
async function drivingPosts() {
  const names = await readdir(new URL('blog/', client))
  const pages = names.filter((name) => name.endsWith('.html'))
  const texts = await Promise.all(
    pages.map((name) => readFile(new URL(`blog/${name}`, client), 'utf8')),
  )
  return pages
    .filter((_, index) => texts[index].includes('data-scenes='))
    .map((name) => `/blog/${name.replace('.html', '')}`)
}

// The room follows the thumb there, and only the thumb.
async function checkScenes(
  browser: Browser,
  size: readonly [number, number],
  path: string,
) {
  const post = await openPost(browser, size, path)
  const where = `${size.join('x')}, ${path}`
  const early = await post.settle()
  const before = await post.drawn()
  await post.scroll(1500)
  const late = await post.settle()
  const moved = (await post.drawn()) - before
  if (early > 0 || late > 0)
    problems.push(`${where}: the room is drawn while nobody scrolls`)
  if (moved === 0) problems.push(`${where}: the room does not follow the text`)
  await post.page.context().close()
}

await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))

// Chrome is on the runners of GitHub; elsewhere, `CHROME_CHANNEL=chromium` takes the one of Playwright.
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

const driving = await drivingPosts()

const jobs = [
  () => checkWeight(browser),
  () => checkSky(browser, true),
  () => checkSky(browser, false),
  () => checkShaders(browser),
  () => checkRest(browser, [390, 844]),
  () => checkRest(browser, [1440, 900]),
  ...driving.flatMap((path) => [
    () => checkScenes(browser, [390, 844], path),
    () => checkScenes(browser, [1440, 900], path),
  ]),
  () => checkReturn(browser, false),
  () => checkReturn(browser, true),
  ...PHONES.map((size) => () => checkSigns(browser, size)),
]
const worker = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await job()
}
await Promise.all([worker(), worker(), worker(), worker()])

await browser.close()
server.close()

for (const problem of problems) console.error(problem)
if (problems.length > 0) process.exit(1)
console.log(
  `ok (${PHONES.length} phone sizes, ${driving.length} posts that drive the room)`,
)
