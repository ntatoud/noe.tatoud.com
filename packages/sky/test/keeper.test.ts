import { describe, expect, it } from 'vitest'

import { hang, lookUp, stay, type Store } from '../keeper.ts'
import { nameStar, readStar } from '../star.ts'

const NOW = 1_798_000_000

function createStore(...names: string[]): Store & { names: Set<string> } {
  const kept = new Set(names)
  return {
    names: kept,
    list: async (prefix) => [...kept].filter((name) => name.startsWith(prefix)),
    add: async (name) => void kept.add(name),
    drop: async (name) => void kept.delete(name),
  }
}

const around = (store: Store, now = NOW) => ({
  store,
  now,
  isPage: async (path: string) => path !== '/made-up',
})

const post = (body: unknown, site = 'same-origin') =>
  new Request('https://example.com/api/sky/star', {
    method: 'POST',
    headers: { 'sec-fetch-site': site },
    body: JSON.stringify(body),
  })

const get = (since = '') =>
  new Request(`https://example.com/api/sky?since=${since}`)

const DRAFT = { x: 0.25, y: 0.5, kind: 'compass', from: '/blog/what-is-mcp' }

const starAt = (hungAt: number, x = 0.25, y = 0.5) =>
  nameStar({ hungAt, x, y, kind: 'spark', from: '/' })

describe('a star', () => {
  it('is only its name', () => {
    const name = nameStar({ ...DRAFT, kind: 'compass', hungAt: NOW })
    expect(readStar(name)).toMatchObject({
      name,
      hungAt: NOW,
      kind: 'compass',
      from: '/blog/what-is-mcp',
    })
    expect(readStar(name)?.x).toBeCloseTo(0.25, 2)
  })

  it('sorts by date', () => {
    const names = [starAt(NOW + 40, 0), starAt(NOW, 0.9), starAt(NOW + 3)]
    expect(names.sort().map((name) => readStar(name)?.hungAt)).toEqual([
      NOW,
      NOW + 3,
      NOW + 40,
    ])
  })

  it('is nothing else than what the form offers', () => {
    expect(readStar('hello')).toBeNull()
    expect(readStar(starAt(NOW).replace('spark', 'skull'))).toBeNull()
  })
})

describe('hang', () => {
  it('keeps the star', async () => {
    const store = createStore()
    const response = await hang(post(DRAFT), around(store))
    const { name } = (await response.json()) as { name: string }
    expect(response.status).toBe(201)
    expect(readStar(name)?.hungAt).toBe(NOW)
    expect([...store.names]).toEqual([`stars/${name}`])
  })

  it.each([
    ['a place out of the sky', { ...DRAFT, x: 1.2 }, 400],
    ['a shape of its own', { ...DRAFT, kind: 'skull' }, 400],
    ['words instead of a path', { ...DRAFT, from: '/buy this' }, 400],
    ['a page that does not exist', { ...DRAFT, from: '/made-up' }, 400],
    ['nothing at all', null, 400],
  ])('refuses %s', async (_, body, status) => {
    const store = createStore()
    const response = await hang(post(body), around(store))
    expect(response.status).toBe(status)
    expect(store.names.size).toBe(0)
  })

  it('refuses a star from another site', async () => {
    const store = createStore()
    const response = await hang(post(DRAFT, 'cross-site'), around(store))
    expect(response.status).toBe(403)
  })

  it('refuses the place of another star', async () => {
    const store = createStore(`stars/${starAt(NOW - 9, 0.252, 0.5)}`)
    expect((await hang(post(DRAFT), around(store))).status).toBe(409)
  })

  it('stops a flood until the hour is over', async () => {
    const flood = Array.from(
      { length: 300 },
      (_, index) => `stars/${starAt(NOW - 60, 0.4 + index / 600, 0.9)}`,
    )
    const store = createStore(...flood)
    expect((await hang(post(DRAFT), around(store))).status).toBe(429)
    const later = around(store, NOW + 3600)
    expect((await hang(post(DRAFT), later)).status).toBe(201)
  })
})

describe('lookUp', () => {
  it('only answers what is new', async () => {
    const [older, newer] = [starAt(NOW - 100), starAt(NOW - 5, 0.8)]
    const store = createStore(`stars/${newer}`, `stars/${older}`)
    const read = async (since: string) =>
      (await lookUp(get(since), around(store))).json()
    expect(await read('')).toEqual({ stars: [older, newer], here: [] })
    expect(await read(older)).toEqual({ stars: [newer], here: [] })
  })
})

describe('stay', () => {
  const star = starAt(NOW - 500)

  it('makes a star shine for a while, then forgets it', async () => {
    const store = createStore(`stars/${star}`)
    const response = await stay(post({ star }), around(store))
    expect(response.status).toBe(204)
    const hereAt = async (now: number) =>
      (
        (await (await lookUp(get(star), around(store, now))).json()) as {
          here: string[]
        }
      ).here
    expect(await hereAt(NOW + 60)).toEqual([star])
    expect(await hereAt(NOW + 300)).toEqual([])
    expect([...store.names]).toEqual([`stars/${star}`])
  })

  it('knows no star that was not hung', async () => {
    const store = createStore()
    expect((await stay(post({ star }), around(store))).status).toBe(404)
    expect(store.names.size).toBe(0)
  })
})
