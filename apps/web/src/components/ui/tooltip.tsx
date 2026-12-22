import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

const sides = {
  top: 'bottom-full left-1/2 mb-1.5 -translate-x-1/2',
  // End-aligned: its triggers sit at the right edge, where a centered label would widen the page.
  'bottom-end': 'top-full right-0 mt-1.5',
}

type TooltipProps = {
  // Decorative: the trigger carries the same text as its accessible name.
  content: ReactNode
  side?: keyof typeof sides
  children: ReactNode
}

export function Tooltip({ content, side = 'top', children }: TooltipProps) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute z-50 w-max max-w-xs rounded-md bg-foreground px-2.5 py-1 text-xs text-background opacity-0 transition-opacity duration-150 group-hover/tooltip:opacity-100 group-hover/tooltip:delay-300 group-has-focus-visible/tooltip:opacity-100',
          sides[side],
        )}
        data-slot="tooltip"
      >
        {content}
      </span>
    </span>
  )
}
