import {
  AGENT_SHAPE,
  type Kind,
  readStar,
  readStars,
  type Star,
} from '@ntatoud/sky/star'

import { recall, remember } from './memory'

// In milliseconds. The network gives the same answer to everyone for ten seconds.
const LOOK = 20_000
const SLOWEST = 5 * 60_000
const STAY = 60_000
// Nobody is behind a page that nothing has touched for that long.
const AWAY = 5 * 60_000

// How many fall together, after a while without looking.
const MOST_AT_ONCE = 5

type Draft = Pick<Star, 'x' | 'y' | 'kind' | 'from'>

type Watcher = {
  show: (stars: readonly Star[], here: ReadonlySet<string>) => void
  // Hung just now, by this visitor or by another.
  arrive: (star: Star) => void
}

export type Stars = ReturnType<typeof createStars>

const post = (path: string, body: unknown) =>
  fetch(path, { method: 'POST', body: JSON.stringify(body) })

const pause = (length: number) =>
  new Promise((resolve) => setTimeout(resolve, length))

let lastSign = Date.now()

for (const type of ['pointermove', 'pointerdown', 'keydown', 'scroll'])
  addEventListener(
    type,
    () => {
      lastSign = Date.now()
    },
    { capture: true, passive: true },
  )

const isAway = () => document.hidden || Date.now() - lastSign > AWAY

// The build knows the stars that were there; the server is only asked for the next ones, and nothing waits for it.
export function createStars({ show, arrive }: Watcher) {
  const known = new Map<string, Star>()
  let here: readonly string[] = []
  let newestBaked = ''

  const all = () =>
    [...known.values()].sort((a, b) => (a.name < b.name ? -1 : 1))

  const own = (kind?: Kind) => {
    const { star, agentStar } = recall()
    return readStar((kind === AGENT_SHAPE ? agentStar : star) ?? '')
  }

  function tell() {
    const mine = own()?.name
    show(all(), new Set(mine ? [...here, mine] : here))
  }

  const add = (stars: readonly Star[]) => {
    for (const star of stars) known.set(star.name, star)
  }

  async function open() {
    const response = await fetch('/sky.txt')
    const baked = readStars(
      response.ok ? (await response.text()).split('\n') : [],
    )
    add(baked)
    newestBaked = baked.at(-1)?.name ?? ''
  }

  // Everyone asks from the same star on, for the network to answer instead of the server.
  async function look(isFirst: boolean) {
    const response = await fetch(`/api/sky?since=${newestBaked}`)
    if (!response.ok) throw new Error(`The sky answered ${response.status}`)
    const sky = (await response.json()) as { stars: string[]; here: string[] }
    const news = readStars(sky.stars).filter(({ name }) => !known.has(name))
    add(news)
    here = sky.here
    tell()
    if (!isFirst) news.slice(-MOST_AT_ONCE).forEach(arrive)
  }

  // The star of this visitor shines for the others while the page is looked at.
  async function stay() {
    const star = own()?.name
    if (!star) return
    const response = await post('/api/sky/here', { star })
    if (response.status === 404) remember({ star: undefined })
  }

  // Without an answer the sky is only older, and asked for less and less.
  async function follow() {
    let wait = LOOK
    let stayed = 0
    for (let isFirst = true; ;) {
      if (!isAway())
        try {
          await look(isFirst)
          isFirst = false
          wait = LOOK
          if (Date.now() - stayed > STAY) {
            stayed = Date.now()
            await stay()
          }
        } catch {
          wait = Math.min(SLOWEST, wait * 2)
        }
      await pause(wait)
    }
  }

  return {
    all,
    own,

    async start() {
      add([own(), own(AGENT_SHAPE)].filter((star) => star !== null))
      // The moon does not wait for the stars.
      tell()
      await open().catch(() => {})
      tell()
      void follow()
    },

    // Answers the star, or why there is none.
    async hang(draft: Draft): Promise<Star | string> {
      const response = await post('/api/sky/star', draft).catch(() => null)
      if (!response) return 'offline'
      const answer = (await response.json().catch(() => ({}))) as {
        name?: string
        reason?: string
      }
      const star = readStar(answer.name ?? '')
      if (!star) return answer.reason ?? 'offline'
      const key = star.kind === AGENT_SHAPE ? 'agentStar' : 'star'
      remember({ [key]: star.name })
      add([star])
      tell()
      arrive(star)
      void stay().catch(() => {})
      return star
    },
  }
}
