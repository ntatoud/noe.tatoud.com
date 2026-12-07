import * as React from 'react'

import * as HoverCardPrimitive from '@ui-sdk/react/hover-card'

import { cn } from '@/lib/utils'

function HoverCard({
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.HoverCard>) {
  return <HoverCardPrimitive.HoverCard {...props} />
}

function HoverCardTrigger({
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.HoverCardTrigger>) {
  return <HoverCardPrimitive.HoverCardTrigger {...props} />
}

function HoverCardContent<Payload = unknown>({
  className,
  ...props
}: React.ComponentProps<typeof HoverCardPrimitive.HoverCardContent<Payload>>) {
  return (
    <HoverCardPrimitive.HoverCardContent<Payload>
      className={cn(
        'w-64 origin-(--transform-origin) rounded-lg bg-popover text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none',
        className,
      )}
      {...props}
    />
  )
}

export { HoverCard, HoverCardContent, HoverCardTrigger }
