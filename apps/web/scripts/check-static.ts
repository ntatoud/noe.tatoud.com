// Run by Node with type stripping: erasable TypeScript syntax only.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { sitePages } from '@ntatoud/content/inventory'
import { readContentPages } from '@ntatoud/content/pages'

import { FILE_ROUTES, SITE_URL, STATIC_PAGES } from '../src/lib/site.ts'

const REQUIRED_FILES = [
  ...FILE_ROUTES.map((route) => route.slice(1)),
  'llms.txt',
  '404.html',
]

// Output that would mean a serverless function is back (ADR-0011).
const FORBIDDEN_PATHS = ['.netlify/v1/functions']

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47]

// The value of the one head tag that carries `marker`, if there is exactly one.
const headValue = (html: string, marker: string) => {
  const tags = html.match(/<(?:meta|link)\b[^>]*>/g) ?? []
  const values = tags
    .filter((tag) => tag.includes(marker))
    .map((tag) => /\b(?:content|href)="([^"]*)"/.exec(tag)?.[1])
  return values.length === 1 ? values[0] : undefined
}

// What a scene can look at besides a Station (`lib/scenes.ts`).
const VIEWS = ['room', 'sheet']

// A scene of a post that would do nothing, or look at nothing, once its text is edited.
function lostScenes(html: string, paths: ReadonlySet<string>) {
  const written = /\bdata-scenes="([^"]*)"/.exec(html)?.[1]
  if (!written) return []
  const scenes: { at: string; look?: string }[] = JSON.parse(
    written.replaceAll('&quot;', '"').replaceAll('&amp;', '&'),
  )
  return scenes.flatMap(({ at, look = 'room' }) => [
    ...(html.includes(`id="${at}"`) ? [] : [`no heading is called ${at}`]),
    ...(VIEWS.includes(look) || paths.has(look) ? [] : [`${look} is no page`]),
  ])
}

const app = new URL('../', import.meta.url)
const client = new URL('dist/client/', app)
const file = (relative: string) => fileURLToPath(new URL(relative, client))

const missing = REQUIRED_FILES.filter((name) => !existsSync(file(name)))

const forbidden = FORBIDDEN_PATHS.filter((name) =>
  existsSync(fileURLToPath(new URL(name, app))),
)

// A page's head must name the page itself, not a parent route's page.
const pages = sitePages(await readContentPages(), STATIC_PAGES)
const paths = new Set(pages.map(({ path }) => path))
const wrongMeta: string[] = []
const wrongScenes: string[] = []

for (const { path, ogImage, markdown } of pages) {
  // `/blog.html`: Netlify would redirect `/blog` to `/blog/` for a `/blog/index.html`.
  const html = path === '/' ? 'index.html' : `${path.slice(1)}.html`
  for (const name of [html, markdown.slice(1)]) {
    if (!existsSync(file(name))) missing.push(name)
  }

  if (existsSync(file(html))) {
    const document = readFileSync(file(html), 'utf8')
    // An image only the server build knows about is not published.
    for (const [, src] of document.matchAll(
      /<img\b[^>]*?\bsrc="\/([^"/][^"]*)"/g,
    )) {
      if (!existsSync(file(src))) missing.push(`${src} (image of ${html})`)
    }
    for (const problem of lostScenes(document, paths))
      wrongScenes.push(`${html}: ${problem}`)
    const expected = {
      'rel="canonical"': SITE_URL + path,
      'property="og:url"': SITE_URL + path,
      'property="og:image"': SITE_URL + ogImage,
    }
    for (const [marker, value] of Object.entries(expected)) {
      const actual = headValue(document, marker)
      if (actual !== value) {
        wrongMeta.push(
          `${html}: ${marker} is ${actual ?? 'not set once'}, expected ${value}`,
        )
      }
    }
  }

  const image = ogImage.slice(1)
  if (!existsSync(file(image))) {
    missing.push(image)
    continue
  }
  const header = readFileSync(file(image)).subarray(0, PNG_SIGNATURE.length)
  if (!PNG_SIGNATURE.every((byte, i) => header[i] === byte)) {
    missing.push(`${image} (not a PNG)`)
  }
}

// A route missing from the inventory is never prerendered or checked, and TanStack swallows `pageHead`'s throw.
const routeTree = readFileSync(new URL('src/routeTree.gen.ts', app), 'utf8')
const fullPaths =
  /interface FileRoutesByFullPath \{([^}]*)\}/
    .exec(routeTree)?.[1]
    ?.match(/'[^']*'/g)
    ?.map((key) => key.slice(1, -1).replace(/(.)\/$/, '$1')) ?? []
const covered = new Set([...paths, ...FILE_ROUTES, '/404'])
const uncovered = fullPaths.filter((route) => {
  if (!route.includes('$')) return !covered.has(route)
  const pattern = new RegExp(`^${route.replace(/\$[^/]*/g, '[^/]+')}$`)
  return !pages.some((page) => pattern.test(page.path))
})
if (fullPaths.length === 0) uncovered.push('(no routes found in the tree)')

if (
  missing.length > 0 ||
  forbidden.length > 0 ||
  wrongMeta.length > 0 ||
  wrongScenes.length > 0 ||
  uncovered.length > 0
) {
  for (const name of missing) console.error(`missing: dist/client/${name}`)
  for (const name of forbidden) console.error(`unexpected: ${name}`)
  for (const message of wrongMeta) console.error(`wrong meta: ${message}`)
  for (const message of wrongScenes) console.error(`wrong scene: ${message}`)
  for (const route of uncovered) {
    console.error(`not in the Page Inventory: route ${route}`)
  }
  process.exit(1)
}

console.log(`ok (${pages.length} pages, ${fullPaths.length} routes)`)
