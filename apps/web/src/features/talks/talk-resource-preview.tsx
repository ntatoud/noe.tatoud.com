import type { StageResource } from '@ntatoud/content'

import { type IconName, PixelIcon } from '@/components/pixel-icon'
import { Button } from '@/components/ui/button'
import { ButtonAnchor } from '@/components/ui/button-link'

const KINDS = {
  slides: { label: 'Slides', icon: 'slides' },
  docs: { label: 'Docs', icon: 'book' },
  website: { label: 'Website', icon: 'globe' },
} satisfies Record<StageResource['kind'], { label: string; icon: IconName }>

// Every resource must allow framing (no `X-Frame-Options` / `frame-ancestors`), or the frame renders empty.
export function TalkResourcePreview({ kind, url }: StageResource) {
  const { label, icon } = KINDS[kind]
  const host = new URL(url).host

  return (
    <figure className="mb-8 bg-card pixel-frame" data-slot="talk-resource">
      <figcaption className="flex items-center gap-2 px-3 py-2">
        <PixelIcon name={icon} className="size-4 shrink-0" />
        <span className="font-display">{label}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {host}
        </span>
        {kind === 'slides' && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="View slides fullscreen"
            title="View fullscreen"
            data-action="fullscreen"
          >
            <PixelIcon name="expand" />
          </Button>
        )}
        <ButtonAnchor
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          variant="ghost"
          size="sm"
        >
          Open
          <PixelIcon name="external" className="size-3" />
        </ButtonAnchor>
      </figcaption>
      <iframe
        src={url}
        title={`${label}: ${host}`}
        loading="lazy"
        allow="fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        className="block aspect-video w-full bg-background"
      />
    </figure>
  )
}
