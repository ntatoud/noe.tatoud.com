import type { ReactNode } from 'react'

import { PixelIcon } from '@/components/pixel-icon'
import { ButtonLink } from '@/components/ui/button-link'
import type { RouteTo } from '@/lib/routes'

// Each skin dresses the panel as the object it was opened from (styles/room.css).
export type Skin = 'book' | 'screen' | 'tv' | 'brass' | 'letter' | 'paper'

type PanelProps = {
  slot: string
  skin: Skin
  size: 'list' | 'read'
  // What is written on the bar, like the name of a window.
  label: string
  back: { to: RouteTo; label: string }
  // Next to the room rather than on its object: the text drives what it shows.
  isBeside?: boolean
  children: ReactNode
}

// Pages an object shows on itself: the camera lays it exactly under the panel (`aim` in game.ts).
const isOnObject = (skin: Skin, size: PanelProps['size']) =>
  skin === 'tv' || skin === 'screen' || (skin === 'book' && size === 'read')

export function Panel({
  slot,
  skin,
  size,
  label,
  back,
  isBeside = false,
  children,
}: PanelProps) {
  const isSurface = !isBeside && isOnObject(skin, size)
  return (
    <main
      id="main"
      className="panel"
      data-slot={slot}
      data-skin={skin}
      data-size={size}
      data-cover
      data-surface={isSurface ? '' : undefined}
      data-beside={isBeside ? '' : undefined}
      // The television always shows a night sky.
      data-color-scheme={skin === 'tv' ? 'dark' : undefined}
    >
      <div className="panel-bar">
        <ButtonLink to={back.to} variant="bar" size="sm">
          <PixelIcon name="back" />
          {back.label}
        </ButtonLink>
        <span className="panel-label" aria-hidden>
          {label}
        </span>
      </div>
      <div className="panel-body" data-slot="panel-body" tabIndex={-1}>
        {children}
      </div>
    </main>
  )
}
