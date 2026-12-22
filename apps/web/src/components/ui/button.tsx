import type { ComponentProps } from 'react'

import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

// A key of an old keyboard: square corners, a dark lower edge, and it sinks when pressed.
const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center font-display whitespace-nowrap outline-none select-none disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground pixel-key hover:brightness-110 active:pixel-key-down focus-visible:pixel-frame-focus',
        secondary:
          'bg-secondary text-secondary-foreground pixel-key hover:brightness-110 active:pixel-key-down focus-visible:pixel-frame-focus',
        outline:
          'bg-card text-card-foreground pixel-key hover:bg-accent active:pixel-key-down focus-visible:pixel-frame-focus',
        destructive:
          'bg-destructive text-primary-foreground pixel-key hover:brightness-110 active:pixel-key-down focus-visible:pixel-frame-focus',
        ghost: 'hover:bg-accent focus-visible:pixel-frame-focus',
        bar: 'text-current hover:bg-foreground/20 focus-visible:pixel-frame-focus',
        link: 'text-primary underline-offset-4 hover:underline focus-visible:underline',
      },
      size: {
        default: 'h-10 gap-2 px-4 text-base',
        sm: 'h-8 gap-1.5 px-3 text-sm',
        lg: 'h-12 gap-2.5 px-5 text-lg',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      type="button"
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
