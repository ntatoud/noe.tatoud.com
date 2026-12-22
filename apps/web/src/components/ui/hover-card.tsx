import type { ReactNode } from 'react'

// Goes right after its link: client.ts opens it there, in the top layer, so a scrolling parent cannot clip it.
export function HoverCard({ children }: { children: ReactNode }) {
  return (
    <span
      popover="auto"
      className="inset-auto top-0 left-0 w-72 overflow-hidden rounded-lg bg-popover text-left text-popover-foreground opacity-0 shadow-md ring-1 ring-foreground/10 transition-[opacity,display,overlay] transition-discrete duration-150 open:opacity-100 starting:open:opacity-0"
      data-slot="hover-card"
    >
      {children}
    </span>
  )
}
