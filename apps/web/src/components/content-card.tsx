import type { ReactNode } from 'react'

import { Link } from '@tanstack/react-router'

import { PixelIcon } from '@/components/pixel-icon'
import { Badge } from '@/components/ui/badge'

type CardLink =
  | { external: true; href: string; path: string }
  | {
      external?: false
      to: '/blog/$slug' | '/projects/$slug' | '/talks/$slug'
      slug: string
    }

type ContentCardProps = {
  slot: string
  link: CardLink
  media?: ReactNode
  // Read by the blog's tag filter in client.ts.
  tags?: ReadonlyArray<string>
  children: ReactNode
}

const card =
  'group flex h-full flex-col bg-card text-card-foreground outline-none pixel-frame transition-transform duration-100 hover:-translate-y-0.5 focus-visible:pixel-frame-focus'

export function ContentCard({
  slot,
  link,
  media,
  tags,
  children,
}: ContentCardProps) {
  const body = (
    <>
      {media}
      <div className="flex flex-1 flex-col gap-2 p-4">{children}</div>
    </>
  )

  // `data-points-to` lets client.ts light up the matching object in the room.
  return (
    <li data-slot={slot} data-tags={tags?.join(',')}>
      {link.external ? (
        <a
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className={card}
          data-points-to={link.path}
        >
          {body}
        </a>
      ) : (
        <Link
          to={link.to}
          params={{ slug: link.slug }}
          className={card}
          data-points-to={link.to.replace('$slug', link.slug)}
        >
          {body}
        </Link>
      )}
    </li>
  )
}

export function CardTitle({
  children,
  external = false,
}: {
  children: ReactNode
  external?: boolean
}) {
  return (
    <h3 className="text-xl leading-snug text-balance decoration-primary decoration-2 underline-offset-4 group-hover:underline">
      {children}
      {external && (
        <>
          <PixelIcon
            name="external"
            className="ml-1.5 inline-block size-3 text-muted-foreground"
          />
          <span className="sr-only"> (opens in a new tab)</span>
        </>
      )}
    </h3>
  )
}

export function CardDescription({ children }: { children: ReactNode }) {
  return (
    <p className="line-clamp-3 text-sm/relaxed text-pretty text-muted-foreground">
      {children}
    </p>
  )
}

export function CardTags({
  tags,
}: {
  tags: ReadonlyArray<string> | undefined
}) {
  if (!tags || tags.length === 0) return null
  return (
    <div className="mt-auto flex flex-wrap gap-2 pt-2">
      {tags.slice(0, 3).map((tag) => (
        <Badge key={tag} variant="outline">
          {tag}
        </Badge>
      ))}
    </div>
  )
}
