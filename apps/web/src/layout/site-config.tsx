import type { IconName } from '@/components/pixel-icon'
import type { RouteTo } from '@/lib/routes'

type NavItem = {
  label: string
  href: RouteTo
  icon: IconName
}

export const navItems: readonly NavItem[] = [
  { label: 'Room', href: '/', icon: 'home' },
  { label: 'Blog', href: '/blog', icon: 'book' },
  { label: 'Projects', href: '/projects', icon: 'screen' },
  { label: 'Talks', href: '/talks', icon: 'tape' },
  { label: 'Career', href: '/experiences', icon: 'trophy' },
  { label: 'Contact', href: '/contact', icon: 'mail' },
]

export const CONTACT_EMAIL = 'noe.tatoud@gmail.com'

export function emailHref(subject?: string) {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : ''
  return `mailto:${CONTACT_EMAIL}${query}`
}

type SocialLink = {
  id: string
  label: string
  href: string
  icon: IconName
}

export const socialLinks: readonly SocialLink[] = [
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/ntatoud',
    icon: 'github',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/ntatoud',
    icon: 'linkedin',
  },
  {
    id: 'bluesky',
    label: 'Bluesky',
    href: 'https://bsky.app/profile/ntatoud.bsky.social',
    icon: 'bluesky',
  },
  {
    id: 'x',
    label: 'X',
    href: 'https://x.com/ntatoud',
    icon: 'x',
  },
]
