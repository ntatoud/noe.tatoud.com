import type { Kind } from '@ntatoud/sky/star'

import { pixelPath } from '@/lib/pixel-path'
import { STAR_PICTURES } from '@/lib/star-pictures'

const KINDS = Object.keys(STAR_PICTURES) as Kind[]

const idOf = (kind: Kind) => `star-${kind}`

// Drawn once for the whole page: the script that adds a star to the list points at them too.
export const StarSprite = () => (
  <svg className="hidden" data-slot="star-sprite">
    {KINDS.map((kind) => (
      <symbol key={kind} id={idOf(kind)} viewBox="0 0 9 9">
        <path d={pixelPath(STAR_PICTURES[kind], '\\+')} />
        <path d={pixelPath(STAR_PICTURES[kind], '-')} opacity={0.5} />
      </symbol>
    ))}
  </svg>
)

export const StarIcon = ({ kind }: { kind: Kind }) => (
  <svg aria-hidden viewBox="0 0 9 9" className="star-icon" fill="currentColor">
    <use href={`#${idOf(kind)}`} />
  </svg>
)
