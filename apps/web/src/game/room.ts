import { blogPosts, experiences, projects, talks } from 'virtual:content'

import {
  type Organization,
  organizationsOf,
} from '@/features/experiences/organizations'
import type { recall } from '@/lib/memory'

import { type Actor, fixture } from './actor'
import type { Pose, Surface } from './camera'
import { dog } from './dog'
import {
  furniture,
  hangings,
  radio,
  RADIO_MIDDLE,
  radioNeedle,
  SCREEN,
  shell,
  TV,
} from './furniture'
import { keepsakeName, keepsakes } from './keepsakes'
import { openBook } from './open-book'
import { INK } from './paint'
import type { Vector } from './parts'
import type { Season } from './seasons/season'
import { book, coverOf, icon, tape, toys } from './things'

export const organizations = organizationsOf(experiences)

const colorOf = ({ color }: Organization) =>
  color ? Number.parseInt(color.slice(1), 16) : INK.navy

// In several steps, for the page to stay responsive between them.
export const BUILDERS: readonly ((season: Season) => readonly Actor[])[] = [
  shell,
  hangings,
  furniture,
  () => [
    fixture('radio', radio(false)),
    fixture('radio-needle', radioNeedle(), { sheer: true }),
    ...openBook(),
  ],
  () => blogPosts.map((post, index) => book(post.slug, index)),
  () =>
    projects.map((project, index) =>
      icon(
        project.slug,
        `${project.title} ${project.description ?? ''}`,
        index,
      ),
    ),
  () => talks.map((talk, index) => tape(talk.slug, index)),
  dog,
  ({ decor }) => decor(),
  toys,
  () =>
    keepsakes(
      organizations.map((organization) => ({
        ...organization,
        color: colorOf(organization),
      })),
    ),
]

type Station = {
  label: string
  // Its pages are shown by the object itself, instead of next to it.
  surface?: Surface
  pose: Pose
  // Where its sign hangs in the room.
  sign: Vector
  actors: readonly string[]
  // Prefix of the objects that open one of its documents.
  items?: string
  // What stands between it and the camera, and dissolves.
  hides?: readonly string[]
}

const facing = (
  [x, y, z]: Vector,
  yaw: number,
  pitch: number,
  span: number,
): Pose => ({ x, y, z, yaw, pitch, span, fov: 22 })

const TV_SCREEN: Surface = {
  at: [TV.x + 1, TV.y + TV.width / 2, TV.z + TV.height / 2],
  yaw: 0,
  width: TV.width,
  height: TV.height,
}

export const STATIONS: Readonly<Record<string, Station>> = {
  '/blog': {
    label: 'Bookshelf',
    pose: facing([14, 56, 58], 18, 12, 128),
    sign: [22, 56, 124],
    actors: ['bookcase', 'old-books'],
    items: 'book:',
    hides: ['desk-chair'],
  },
  '/projects': {
    label: 'Computer',
    pose: facing([83, 16, 62], 74, 15, 104),
    sign: [83, 14, 102],
    actors: ['desk', 'desk-things', 'monitor', 'screen', 'mug'],
    items: 'icon:',
    hides: ['desk-chair'],
    surface: {
      at: [
        SCREEN.x + SCREEN.width / 2,
        SCREEN.y + 1,
        SCREEN.z + SCREEN.height / 2,
      ],
      yaw: 90,
      width: SCREEN.width,
      height: SCREEN.height,
    },
  },
  '/talks': {
    label: 'Television',
    pose: facing([24, 158, 46], 14, 14, 108),
    sign: [26, 158, 80],
    actors: ['tv-stand', 'tv', 'tv-picture'],
    items: 'tape:',
    surface: TV_SCREEN,
  },
  '/games': {
    label: 'Console',
    pose: facing([24, 158, 46], 14, 14, 108),
    sign: [30, 184, 20],
    actors: ['console'],
    surface: TV_SCREEN,
  },
  '/experiences': {
    label: 'Keepsakes',
    pose: facing([8, 159, 96], 12, 14, 106),
    sign: [16, 178, 126],
    actors: ['keepsake-shelf'],
    items: 'keepsake:',
  },
  '/contact': {
    label: 'Mailbox',
    pose: facing([210, 4, 54], 74, 10, 84),
    sign: [208, 4, 86],
    actors: ['mailbox', 'door'],
  },
  // Standing in the room and looking up, over the walls.
  '/sky': {
    label: 'Telescope',
    pose: { ...facing([96, 78, 150], 45, -9, 210), fov: 56 },
    sign: [164, 0, 116],
    actors: ['telescope', 'window'],
  },
  '/styleguide': {
    label: 'Nova poster',
    pose: facing([58, 0, 99], 82, 6, 56),
    sign: [58, 0, 124],
    actors: ['poster'],
  },
}

export const HIDEABLE = new Set(
  Object.values(STATIONS).flatMap(({ hides = [] }) => hides),
)

export const OVERVIEW: Pose = {
  x: 126,
  y: 102,
  z: 42,
  yaw: 45,
  pitch: 30,
  span: 372,
  fov: 14,
}

// Not a Station: the radio has no page, only controls.
export const RADIO_VIEW = {
  pose: facing([RADIO_MIDDLE[0], RADIO_MIDDLE[1], 39], 90, 8, 64),
  sign: [RADIO_MIDDLE[0], RADIO_MIDDLE[1], 64] as Vector,
}

// The dog looks after pages that do not exist.
export const LOST = facing([140, 190, 12], 45, 22, 62)

type RoomDocument = {
  path: string
  id: string
  title: string
  // Of the book it is read in.
  cover?: number
}

export const DOCUMENTS: readonly RoomDocument[] = [
  ...blogPosts.map(({ slug, title }, index) => ({
    path: `/blog/${slug}`,
    id: `book:${slug}`,
    title,
    cover: coverOf(index),
  })),
  ...projects.map(({ slug, title }) => ({
    path: `/projects/${slug}`,
    id: `icon:${slug}`,
    title,
  })),
  ...talks.map(({ slug, title }) => ({
    path: `/talks/${slug}`,
    id: `tape:${slug}`,
    title,
  })),
]

export const documentAt = (path: string) =>
  DOCUMENTS.find((document) => document.path === path)

export const documentOf = (id: string) =>
  DOCUMENTS.find((document) => document.id === id)

type Suggestion = { book: string; path: string; label: string; title: string }

// The book the dog waits next to: the one left unfinished, or a first one for who has just arrived.
export function suggestion({
  hasMet,
  reading,
}: ReturnType<typeof recall>): Suggestion | null {
  const left = reading && documentAt(reading.path)
  if (left?.cover !== undefined)
    return {
      book: left.id,
      path: `${left.path}#resume`,
      label: 'Finish this one',
      title: left.title,
    }
  const first = blogPosts.find(({ startHere }) => startHere)
  if (hasMet || !first) return null
  return {
    book: `book:${first.slug}`,
    path: `/blog/${first.slug}`,
    label: 'Start here',
    title: first.title,
  }
}

export const stationOf = (id: string) =>
  Object.keys(STATIONS).find((path) => {
    const { actors, items } = STATIONS[path]
    return actors.includes(id) || (items && id.startsWith(items))
  })

const SWITCHES: Record<string, string> = {
  lamp: 'Lamp',
  clock: 'Clock: let a day go by',
  'desk-lamp': 'Lamp',
  radio: 'Radio',
  'radio-needle': 'Radio',
  duck: 'Rubber duck: throw it',
}

export function nameOf(id: string) {
  if (id.startsWith('dog')) return 'Chihuahua, off duty'
  const [kind, key] = id.split(':')
  if (kind === 'keepsake') {
    const owner = organizations.find((organization) => organization.id === key)
    return owner ? `${keepsakeName(owner)}, from ${owner.name}` : null
  }
  return documentOf(id)?.title ?? SWITCHES[id] ?? null
}
