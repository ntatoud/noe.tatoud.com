import type { ReactNode } from 'react'

import { Link } from '@tanstack/react-router'

import ArrowUpRight02Icon from '@hugeicons/core-free-icons/ArrowUpRight02Icon'
import { HugeiconsIcon } from '@hugeicons/react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type CardLink =
  | { external: true; href: string }
  | {
      external?: false
      to: '/blog/$slug' | '/projects/$slug' | '/talks/$slug'
      slug: string
    }

type ContentCardProps = {
  slot: string
  link: CardLink
  media?: ReactNode
  featured?: boolean
  // Read by the blog's tag filter in client.ts.
  tags?: ReadonlyArray<string>
  children: ReactNode
}

export function ContentCard({
  slot,
  link,
  media,
  featured = false,
  tags,
  children,
}: ContentCardProps) {
  const className = cn(
    'group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card outline-none transition-colors duration-150 ease-out hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring',
    featured && 'md:flex-row',
  )
  const body = (
    <>
      {media}
      <div
        className={cn(
          'flex flex-1 flex-col gap-2 p-5',
          featured && 'md:justify-center md:gap-3 md:p-8',
        )}
      >
        {children}
      </div>
    </>
  )

  return (
    <li
      className={cn(featured && 'sm:col-span-full')}
      data-slot={slot}
      data-tags={tags?.join(',')}
    >
      {link.external ? (
        <a
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className={className}
        >
          {body}
        </a>
      ) : (
        <Link to={link.to} params={{ slug: link.slug }} className={className}>
          {body}
        </Link>
      )}
    </li>
  )
}

export function CardTitle({
  children,
  external = false,
  className,
}: {
  children: ReactNode
  external?: boolean
  className?: string
}) {
  return (
    <h3
      className={cn(
        'text-xl leading-snug text-balance text-foreground decoration-primary/50 underline-offset-4 group-hover:underline',
        className,
      )}
    >
      {children}
      {external && (
        <HugeiconsIcon
          icon={ArrowUpRight02Icon}
          size={14}
          className="ml-1 inline-block align-text-top text-muted-foreground"
          aria-hidden="true"
        />
      )}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </h3>
  )
}

export function CardDescription({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <p
      className={cn(
        'line-clamp-3 text-sm/relaxed text-pretty text-muted-foreground',
        className,
      )}
    >
      {children}
    </p>
  )
}

export function CardTags({
  tags,
  pinToBottom = true,
}: {
  tags: ReadonlyArray<string> | undefined
  pinToBottom?: boolean
}) {
  return (
    <div
      className={cn(
        'flex min-h-5.5 flex-wrap gap-1 pt-2',
        pinToBottom && 'mt-auto',
      )}
    >
      {tags?.slice(0, 3).map((tag) => (
        <Badge key={tag} variant="outline">
          {tag}
        </Badge>
      ))}
    </div>
  )
}
