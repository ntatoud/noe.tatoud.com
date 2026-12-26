// Imported by the Vite config and check-static.ts: no runtime imports, nothing app-only.

import type { StaticPages } from '@ntatoud/content/inventory'

export const SITE_URL = 'https://noe.tatoud.com'

export const SITE_NAME = 'noe.tatoud.com'

export const AUTHOR = 'Noé Tatoud'

export const SITE_DESCRIPTION =
  'Noé Tatoud is a software engineer. Articles on web development, TypeScript and AI agents, plus open-source projects, conference talks and workshops.'

// Meta tags, social cards and markdown twins (ADR-0009) all read this, so they cannot disagree.
export const STATIC_PAGES = {
  home: {
    path: '/',
    title: 'Noé Tatoud | Software engineer',
    description: SITE_DESCRIPTION,
  },
  blog: {
    path: '/blog',
    title: 'Blog | Noé Tatoud',
    description:
      'Articles by Noé Tatoud on building for the web: frontend, tooling, AI agents and the craft around it.',
  },
  projects: {
    path: '/projects',
    title: 'Projects | Noé Tatoud',
    description:
      'Side projects and open-source work by Noé Tatoud, from a wishlist app for friends to the Start UI starter kit.',
  },
  talks: {
    path: '/talks',
    title: 'Talks | Noé Tatoud',
    description:
      'Conference talks and hands-on workshops by Noé Tatoud on React, design systems and teaching kids to code.',
  },
  games: {
    path: '/games',
    title: 'Games | Noé Tatoud',
    description:
      'Small browser games made by Noé Tatoud, played on the television of the room.',
  },
  cometRally: {
    path: '/games/comet-rally',
    title: 'Comet Rally | Noé Tatoud',
    description:
      'A tiny two-moon rally in the browser. Send the comet past the far moon while a planet bends its way.',
  },
  experiences: {
    path: '/experiences',
    title: 'Experience | Noé Tatoud',
    description:
      'Where Noé Tatoud has worked, studied and volunteered: BearStudio, Peinture, the Fork it! community, INSA Rouen Normandie and more.',
  },
  contact: {
    path: '/contact',
    title: 'Contact | Noé Tatoud',
    description:
      'Write to Noé Tatoud about a post, a talk or a project. Email address, GitHub, LinkedIn, Bluesky and X.',
  },
  sky: {
    path: '/sky',
    title: 'The sky | Noé Tatoud',
    description:
      'Every star over the room of Noé Tatoud was hung by a visitor, and stays for good. Hang yours.',
  },
  styleguide: {
    path: '/styleguide',
    title: 'Nova Design System | Noé Tatoud',
    description:
      'Nova is the design system for noe.tatoud.com. Nebula violet and star yellow on a night sky, pixel type and notched frames.',
  },
} as const satisfies StaticPages

export const FEED_TITLE = 'Noé Tatoud | Blog'

export const FEEDS = {
  rss: { path: '/rss.xml', type: 'application/rss+xml', label: 'RSS' },
  atom: { path: '/atom.xml', type: 'application/atom+xml', label: 'Atom' },
  json: {
    path: '/feed.json',
    type: 'application/feed+json',
    label: 'JSON Feed',
  },
} as const

export const SITEMAP_PATH = '/sitemap.xml'

// Server routes the prerender pass writes to files; nothing links to them (ADR-0011).
export const FILE_ROUTES: ReadonlyArray<string> = [
  ...Object.values(FEEDS).map((feed) => feed.path),
  SITEMAP_PATH,
]
