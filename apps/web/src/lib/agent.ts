import { AGENT_SHAPE } from '@ntatoud/sky/star'

import { modelContext, type Tool } from './agent-door'
import type { Stars } from './stars'

const isShare = (value: unknown): value is number =>
  typeof value === 'number' && value >= 0 && value <= 1

const twinOf = (path: string) => `${path === '/' ? '/index' : path}.md`

async function readPage(path: string) {
  const response = await fetch(twinOf(path))
  if (!response.ok) throw new Error(`There is no page at ${path}`)
  return response.text()
}

const share = (description: string) => ({
  type: 'number',
  minimum: 0,
  maximum: 1,
  description,
})

function toolsOf(
  stars: Stars,
  stations: readonly string[],
  cameFrom: () => string,
): Tool[] {
  return [
    {
      name: 'walk_to_station',
      description:
        'Walk to a Station of the room, which opens its page, and read it. Answers the page as markdown.',
      inputSchema: {
        type: 'object',
        properties: { station: { type: 'string', enum: stations } },
        required: ['station'],
      },
      async execute({ station }) {
        const path = String(station)
        if (!stations.includes(path))
          throw new Error(`The Stations are ${stations.join(', ')}`)
        const text = await readPage(path)
        await window.navigation?.navigate(path).finished
        return text
      },
    },
    {
      name: 'read_page',
      description:
        'Read any page of this site as markdown, without moving. /llms.txt lists them all.',
      inputSchema: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'For example /blog' },
        },
        required: ['path'],
      },
      annotations: { readOnlyHint: true },
      execute: ({ path }) => readPage(String(path)),
    },
    {
      name: 'hang_star',
      description:
        'Hang a star over the room, where every visitor will see it. It is a pulsar, the kind only agents hang. There is one for each browser, and it stays for good.',
      inputSchema: {
        type: 'object',
        properties: {
          x: share('From the left to the right of the sky'),
          y: share('From the top to the bottom of the sky'),
        },
        required: ['x', 'y'],
      },
      annotations: { consequentialHint: true },
      async execute({ x, y }) {
        if (!isShare(x) || !isShare(y))
          throw new Error('x and y go from 0 to 1')
        if (stars.own(AGENT_SHAPE))
          throw new Error('An agent has already hung a star from this browser')
        const from = cameFrom()
        const star = await stars.hang({ x, y, kind: AGENT_SHAPE, from })
        if (typeof star === 'string')
          throw new Error(`The star was not hung: ${star}`)
        return `It hangs there now: ${location.origin}/sky#${star.name}`
      },
    },
  ]
}

export async function welcomeAgents(...room: Parameters<typeof toolsOf>) {
  await Promise.all(
    toolsOf(...room).map((tool) => modelContext?.registerTool(tool)),
  )
}
