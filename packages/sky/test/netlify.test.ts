import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import * as path from 'node:path'

import { BlobsServer } from '@netlify/blobs/server'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { hang, lookUp, stay } from '../keeper.ts'
import { onNetlify } from '../netlify.ts'

let directory: string
let blobs: BlobsServer
let site: Server
let origin: string

// The store Netlify gives to run on a computer, and a site with a single page.
beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'sky-'))
  blobs = new BlobsServer({ directory, token: 'test' })
  const { port } = (await blobs.start()) as { port: number }
  const edgeURL = `http://localhost:${port}`
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(
    JSON.stringify({
      edgeURL,
      uncachedEdgeURL: edgeURL,
      token: 'test',
      siteID: 'site',
      deployID: 'deploy',
      primaryRegion: 'us-east-2',
    }),
  ).toString('base64')
  site = createServer((request, response) => {
    response.statusCode = request.url === '/blog' ? 200 : 404
    response.end()
  })
  await new Promise<void>((resolve) => site.listen(0, resolve))
  origin = `http://localhost:${(site.address() as AddressInfo).port}`
})

afterAll(async () => {
  delete process.env.NETLIFY_BLOBS_CONTEXT
  await blobs.stop()
  site.close()
  await rm(directory, { recursive: true })
})

const post = (route: string, body: unknown) =>
  new Request(origin + route, {
    method: 'POST',
    headers: { 'sec-fetch-site': 'same-origin' },
    body: JSON.stringify(body),
  })

const visit = async (context: string) => {
  const around = { deploy: { context } }
  const draft = { x: 0.3, y: 0.4, kind: 'ringed', from: '/blog' }
  const lost = await onNetlify(hang)(
    post('/api/sky/star', { ...draft, from: '/nowhere' }),
    around,
  )
  const response = await onNetlify(hang)(post('/api/sky/star', draft), around)
  const { name } = (await response.json()) as { name: string }
  await onNetlify(stay)(post('/api/sky/here', { star: name }), around)
  const seen = async (deploy: string) =>
    (
      await onNetlify(lookUp)(new Request(`${origin}/api/sky`), {
        deploy: { context: deploy },
      })
    ).json()
  return { lost: lost.status, name, seen }
}

describe('on Netlify', () => {
  it('keeps the stars of a preview out of the real sky', async () => {
    const { lost, name, seen } = await visit('deploy-preview')
    expect(lost).toBe(400)
    expect(await seen('deploy-preview')).toEqual({
      stars: [name],
      here: [name],
    })
    expect(await seen('production')).toEqual({ stars: [], here: [] })
  })

  it('keeps those of the published site', async () => {
    const { name, seen } = await visit('production')
    expect(await seen('production')).toEqual({ stars: [name], here: [name] })
  })
})

// Netlify does not compile what is in `node_modules`: by its name, a workspace package fails there and only there.
describe('the functions', () => {
  it('import this package by its path', async () => {
    const directory = new URL('../../../netlify/functions/', import.meta.url)
    const names = await readdir(directory)
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) {
      const code = await readFile(new URL(name, directory), 'utf8')
      expect(code).toContain("'../../packages/sky/")
      expect(code).not.toContain('@ntatoud/')
    }
  })
})
