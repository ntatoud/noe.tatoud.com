import * as React from 'react'

import * as NavigationMenuPrimitive from '@ui-sdk/react/navigation-menu'
import { cva, type VariantProps } from 'class-variance-authority'

import { useHydrated } from '@/hooks/use-hydrated'
import { cn } from '@/lib/utils'

function NavigationMenu({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.NavigationMenu>) {
  return (
    <NavigationMenuPrimitive.NavigationMenu
      className={cn('relative isolate', className)}
      {...props}
    />
  )
}

function NavigationMenuList({
  className,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.NavigationMenuList>) {
  return (
    <NavigationMenuPrimitive.NavigationMenuList
      className={cn('flex list-none items-center gap-1', className)}
      {...props}
    />
  )
}

function NavigationMenuItem({
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.NavigationMenuItem>) {
  return <NavigationMenuPrimitive.NavigationMenuItem {...props} />
}

const navigationMenuLinkVariants = cva(
  'flex items-center rounded-lg border border-transparent font-medium text-muted-foreground outline-none transition duration-150 select-none not-data-current:hover:bg-muted not-data-current:hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring data-current:text-accent-foreground dark:not-data-current:hover:bg-muted/50',
  {
    variants: {
      layout: {
        bar: 'h-9 px-4 text-sm',
        tab: 'flex-col gap-1 pt-2 pb-1.5 text-xs leading-none active:scale-96',
      },
    },
    defaultVariants: { layout: 'bar' },
  },
)

function NavigationMenuLink({
  className,
  layout,
  ...props
}: React.ComponentProps<typeof NavigationMenuPrimitive.NavigationMenuLink> &
  VariantProps<typeof navigationMenuLinkVariants>) {
  return (
    <NavigationMenuPrimitive.NavigationMenuLink
      className={cn(navigationMenuLinkVariants({ layout, className }))}
      {...props}
    />
  )
}

// The chip behind the current page's link; it slides between links on navigation.
function NavigationMenuIndicator({
  className,
  ...props
}: React.ComponentProps<
  typeof NavigationMenuPrimitive.NavigationMenuIndicator
>) {
  // UI SDK beta.24 bug: bound before the root, it misses aria-current changes.
  const hydrated = useHydrated()
  if (!hydrated) return null
  return (
    <NavigationMenuPrimitive.NavigationMenuIndicator
      className={cn(
        'absolute top-(--active-item-top) left-(--active-item-left) -z-1 h-(--active-item-height) w-(--active-item-width) rounded-lg border border-border bg-accent opacity-0 transition-all duration-400 ease-soft data-visible:opacity-100 motion-reduce:transition-opacity',
        className,
      )}
      {...props}
    />
  )
}

export {
  NavigationMenu,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
}
