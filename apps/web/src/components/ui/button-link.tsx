import type { ComponentProps } from 'react'

import { createLink } from '@tanstack/react-router'

import type { VariantProps } from 'class-variance-authority'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function ButtonAnchor({
  variant,
  size,
  className,
  ...props
}: ComponentProps<'a'> & VariantProps<typeof buttonVariants>) {
  return (
    <a
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export const ButtonLink = createLink(ButtonAnchor)
