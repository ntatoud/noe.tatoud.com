import type { ComponentProps, ReactNode } from 'react'

import { Panel, type Skin } from '@/components/panel'
import { PixelIcon } from '@/components/pixel-icon'
import { TagLink } from '@/components/tag-link'
import { Badge } from '@/components/ui/badge'
import { ButtonAnchor } from '@/components/ui/button-link'
import type { RouteTo } from '@/lib/routes'

type DetailPageProps = {
  slot: 'blog-post' | 'project' | 'talk'
  skin: Skin
  label: string
  back: { to: RouteTo; label: string }
  title: string
  badge?: ReactNode
  byline?: ReactNode
  description?: string
  tags?: ReadonlyArray<string>
  linkTags?: boolean
  html: string
  // What the room does while each section is read, for `lib/scenes.ts`.
  scenes?: ReadonlyArray<{ at: string }>
  // Shown before the title, like the picture of a television.
  lead?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}

export function DetailPage({
  slot,
  skin,
  label,
  back,
  title,
  badge,
  byline,
  description,
  tags,
  linkTags = false,
  html,
  scenes,
  lead,
  children,
  footer,
}: DetailPageProps) {
  return (
    <Panel
      slot={`${slot}-page`}
      skin={skin}
      size="read"
      label={label}
      back={back}
      isBeside={scenes !== undefined}
    >
      {lead}
      <header className="flex flex-col gap-4">
        {badge && <div className="self-start">{badge}</div>}
        <h1 className="text-3xl leading-tight text-balance sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="text-lg text-pretty text-muted-foreground">
            {description}
          </p>
        )}
        {byline}
        {tags && tags.length > 0 && (
          <ul className="flex flex-wrap gap-2.5" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag}>
                {linkTags ? (
                  <TagLink tag={tag} />
                ) : (
                  <Badge variant="outline">{tag}</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </header>

      {children}

      <div
        className="typeset typeset-docs mt-10"
        data-slot={`${slot}-content`}
        data-scenes={scenes && JSON.stringify(scenes)}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {footer}
    </Panel>
  )
}

export function ExternalLinkButton({
  children,
  ...props
}: Omit<ComponentProps<typeof ButtonAnchor>, 'target' | 'rel'>) {
  return (
    <ButtonAnchor
      target="_blank"
      rel="noopener noreferrer"
      variant="outline"
      size="sm"
      {...props}
    >
      {children}
      <PixelIcon name="external" className="size-3" />
    </ButtonAnchor>
  )
}
