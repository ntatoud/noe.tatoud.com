import BlueskyIcon from '@hugeicons/core-free-icons/BlueskyIcon'
import Github01Icon from '@hugeicons/core-free-icons/Github01Icon'
import Home09Icon from '@hugeicons/core-free-icons/Home09Icon'
import Linkedin01Icon from '@hugeicons/core-free-icons/Linkedin01Icon'
import Mail01Icon from '@hugeicons/core-free-icons/Mail01Icon'
import Mic01Icon from '@hugeicons/core-free-icons/Mic01Icon'
import NewTwitterIcon from '@hugeicons/core-free-icons/NewTwitterIcon'
import Note01Icon from '@hugeicons/core-free-icons/Note01Icon'
import PaintBoardIcon from '@hugeicons/core-free-icons/PaintBoardIcon'

import type { RouteTo } from '@/lib/routes'

type NavItem = {
  label: string
  href: RouteTo
  icon: typeof Note01Icon
}

export const navItems: readonly NavItem[] = [
  { label: 'Blog', href: '/blog', icon: Note01Icon },
  { label: 'Projects', href: '/projects', icon: PaintBoardIcon },
  { label: 'Talks', href: '/talks', icon: Mic01Icon },
] as const

export const siteLinks: readonly NavItem[] = [
  { label: 'Home', href: '/', icon: Home09Icon },
  ...navItems,
]

export const isCurrentPath = (pathname: string, href: string) =>
  href === '/'
    ? pathname === '/'
    : pathname === href || pathname.startsWith(`${href}/`)

export const CONTACT_EMAIL = 'noe.tatoud@gmail.com'

export function emailHref(subject?: string) {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : ''
  return `mailto:${CONTACT_EMAIL}${query}`
}

export type SocialLink = {
  id: string
  label: string
  href: string
  icon: typeof Github01Icon
}

export const socialLinks: readonly SocialLink[] = [
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/ntatoud',
    icon: Github01Icon,
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/ntatoud',
    icon: Linkedin01Icon,
  },
  {
    id: 'bluesky',
    label: 'Bluesky',
    href: 'https://bsky.app/profile/ntatoud.bsky.social',
    icon: BlueskyIcon,
  },
  {
    id: 'x',
    label: 'X',
    href: 'https://x.com/ntatoud',
    icon: NewTwitterIcon,
  },
  {
    id: 'email',
    label: 'Email',
    href: emailHref(),
    icon: Mail01Icon,
  },
] as const
