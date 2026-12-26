import type { IncomingMessage } from 'node:http'
import { text } from 'node:stream/consumers'

import type { Plugin } from 'vite'

import { hang, lookUp, stay, type Store } from './keeper.ts'
import { readStars } from './star.ts'

const VIRTUAL_ID = 'virtual:sky'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

const PATIENCE = 5000

type SkyOptions = {
  // The published site: the only place where the stars are.
  origin: string
}

const namesOf = (sky: unknown): unknown =>
  sky && typeof sky === 'object' && 'stars' in sky ? sky.stars : null

// Before the first star the site answers with a page, and a server can be down: neither stops a build.
async function read(url: string, parse: (body: string) => unknown) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) })
    const names = response.ok ? parse(await response.text()) : null
    return Array.isArray(names) ? names.map(String) : null
  } catch {
    return null
  }
}

// What the server knows, or else what the last build knew.
async function readSky(origin: string) {
  const names =
    (await read(`${origin}/api/sky`, (body) => namesOf(JSON.parse(body)))) ??
    (await read(`${origin}/sky.txt`, (body) => body.split('\n'))) ??
    []
  return readStars(names.sort()).map(({ name }) => name)
}

// While developing, the sky lasts as long as the server.
function createMemory(): Store {
  const names = new Set<string>()
  return {
    list: async (prefix) =>
      [...names].filter((name) => name.startsWith(prefix)),
    add: async (name) => void names.add(name),
    drop: async (name) => void names.delete(name),
  }
}

const ROUTES = {
  '/api/sky': lookUp,
  '/api/sky/star': hang,
  '/api/sky/here': stay,
} as const

const isRoute = (path: string): path is keyof typeof ROUTES => path in ROUTES

async function pass(incoming: IncomingMessage, url: URL) {
  const { method = 'GET', headers } = incoming
  return new Request(url, {
    method,
    headers: { 'sec-fetch-site': String(headers['sec-fetch-site']) },
    body: method === 'GET' ? undefined : await text(incoming),
  })
}

export function sky({ origin }: SkyOptions): Plugin {
  let isServing = false
  let names: Promise<string[]> | undefined
  const load = () =>
    (names ??= isServing ? Promise.resolve([]) : readSky(origin))

  return {
    name: 'ntatoud:sky',

    configResolved(config) {
      isServing = config.command === 'serve'
    },

    resolveId: (id) => (id === VIRTUAL_ID ? RESOLVED_ID : undefined),

    async load(id) {
      if (id !== RESOLVED_ID) return
      return `export const stars = ${JSON.stringify(await load())}`
    },

    async generateBundle() {
      if (this.environment.name !== 'client') return
      this.emitFile({
        type: 'asset',
        fileName: 'sky.txt',
        source: (await load()).join('\n'),
      })
    },

    configureServer(server) {
      const store = createMemory()
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost')
        if (!isRoute(url.pathname)) return next()
        const answer = await ROUTES[url.pathname](await pass(request, url), {
          store,
          now: Date.now() / 1000,
          isPage: async () => true,
        })
        response.statusCode = answer.status
        response.setHeader('content-type', 'application/json')
        response.end(await answer.text())
      })
    },
  }
}
