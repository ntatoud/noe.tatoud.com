import { Link } from '@tanstack/react-router'

import { blogPosts, talks } from 'virtual:content'

import { eventPlace } from '@/features/talks/event-place'
import { BUILD_DATE, formatMonthYear } from '@/lib/format'
import { inlineLink } from '@/lib/link-styles'

type Activity = {
  kind: 'post' | 'talk'
  title: string
  date: string
  to: '/blog/$slug' | '/talks/$slug'
  slug: string
}

const activities: Activity[] = [
  ...blogPosts.map(({ title, date, slug }): Activity => ({
    kind: 'post',
    title,
    date,
    to: '/blog/$slug',
    slug,
  })),
  ...talks.flatMap(({ title, events, slug }) =>
    events.map((event): Activity => ({
      kind: 'talk',
      title: `${title}, at ${eventPlace(event)}`,
      date: event.date,
      to: '/talks/$slug',
      slug,
    })),
  ),
]

const latest: Activity | undefined = activities
  .filter((activity) => activity.date <= BUILD_DATE)
  .sort((a, b) => b.date.localeCompare(a.date))[0]

export function LatestActivity() {
  if (!latest) return null
  const { kind, title, date, to, slug } = latest
  return (
    <p
      className="mt-4 hidden text-sm text-muted-foreground sm:block"
      data-slot="latest-activity"
    >
      Latest {kind}, <time dateTime={date}>{formatMonthYear(date)}</time>:{' '}
      <Link to={to} params={{ slug }} className={inlineLink}>
        {title}
      </Link>
    </p>
  )
}
