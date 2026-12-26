import {
  AGENT_SHAPE,
  isTaken,
  nameStar,
  readStar,
  readStars,
  SHAPES,
} from './star.ts'
import type { Kind } from './star.ts'

// What is kept is only names: a star is never written over, nor read one by one.
export type Store = {
  list: (prefix: string) => Promise<string[]>
  add: (name: string) => Promise<void>
  drop: (name: string) => Promise<void>
}

type Surroundings = {
  store: Store
  // In seconds.
  now: number
  // Whether the site has a page there: a path is the only text a star carries, so it may not be made up.
  isPage: (path: string) => Promise<boolean>
}

const STARS = 'stars/'
const HERE = 'here/'

// In an hour, whoever they come from.
const MOST_STARS = 300

// How long a visitor shines without a sign of life, in seconds: until the end of the next turn.
const TURN = 90

const KINDS: readonly Kind[] = [...SHAPES, AGENT_SHAPE]

const PATH = /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/

const answer = (status: number, body: unknown, headers?: HeadersInit) =>
  Response.json(body, { status, headers })

const refuse = (status: number, reason: string) => answer(status, { reason })

const turnOf = (now: number) => String(Math.floor(now / TURN))

const isShare = (value: unknown): value is number =>
  typeof value === 'number' && value >= 0 && value <= 1

const namesIn = async (store: Store, prefix: string) =>
  (await store.list(prefix)).map((key) => key.slice(prefix.length))

// The same answer for everyone who asks at the same time, so that the network can give it.
const SHARED = {
  'cache-control': 'public, max-age=0, must-revalidate',
  'netlify-cdn-cache-control':
    'public, durable, s-maxage=10, stale-while-revalidate=50',
  'netlify-vary': 'query=since',
}

// The stars hung after a name, and those whose visitor is here now. Whoever asks clears away those who left.
export async function lookUp(request: Request, { store, now }: Surroundings) {
  if (request.method !== 'GET') return refuse(405, 'method')
  const since = new URL(request.url).searchParams.get('since') ?? ''
  const [names, signs] = await Promise.all([
    namesIn(store, STARS),
    namesIn(store, HERE),
  ])
  const last = turnOf(now - TURN)
  const isOver = (sign: string) => sign.split('/')[0]! < last
  await Promise.all(signs.filter(isOver).map((sign) => store.drop(HERE + sign)))
  const here = signs
    .filter((sign) => !isOver(sign))
    .map((sign) => sign.split('/')[1]!)
  const stars = readStars(names).flatMap(({ name }) =>
    name > since ? name : [],
  )
  return answer(200, { stars: stars.sort(), here: [...new Set(here)] }, SHARED)
}

// Browsers say so themselves: no other site can hang stars with its own visitors.
const isFromHere = (request: Request) =>
  request.method === 'POST' &&
  request.headers.get('sec-fetch-site') === 'same-origin'

async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null)
  return body && typeof body === 'object' ? { ...body } : {}
}

function draftOf({ x, y, kind, from }: Record<string, unknown>) {
  const isKnown = KINDS.find((known) => known === kind)
  if (!isShare(x) || !isShare(y) || !isKnown) return null
  if (typeof from !== 'string' || from.length > 120 || !PATH.test(from))
    return null
  return { x, y, kind: isKnown, from }
}

export async function hang(
  request: Request,
  { store, now, isPage }: Surroundings,
) {
  if (!isFromHere(request)) return refuse(403, 'origin')
  const draft = draftOf(await bodyOf(request))
  if (!draft) return refuse(400, 'star')
  const stars = readStars(await namesIn(store, STARS))
  if (isTaken(draft, stars)) return refuse(409, 'taken')
  if (stars.filter(({ hungAt }) => hungAt > now - 3600).length >= MOST_STARS)
    return refuse(429, 'busy')
  if (!(await isPage(draft.from))) return refuse(400, 'page')
  const name = nameStar({ ...draft, hungAt: Math.floor(now) })
  await store.add(STARS + name)
  return answer(201, { name })
}

// A visitor who has a star is still here.
export async function stay(request: Request, { store, now }: Surroundings) {
  if (!isFromHere(request)) return refuse(403, 'origin')
  const { star } = await bodyOf(request)
  const name = typeof star === 'string' ? readStar(star)?.name : undefined
  if (!name || (await store.list(STARS + name)).length === 0)
    return refuse(404, 'star')
  await store.add(`${HERE}${turnOf(now)}/${name}`)
  return new Response(null, { status: 204 })
}
