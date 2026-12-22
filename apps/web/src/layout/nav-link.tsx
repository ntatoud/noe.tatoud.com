import { Link } from '@tanstack/react-router'

import { HugeiconsIcon } from '@hugeicons/react'

import { cn } from '@/lib/utils'

import type { NavItem } from './site-config'

const layouts = {
  bar: 'h-9 px-4 text-sm',
  tab: 'flex-col gap-1 pt-2 pb-1.5 text-xs leading-none active:scale-96',
}

type NavLinkProps = {
  item: NavItem
  layout: keyof typeof layouts
}

export function NavLink({ item, layout }: NavLinkProps) {
  return (
    <Link
      to={item.href}
      activeOptions={{ exact: item.href === '/' }}
      className={cn(
        'flex items-center rounded-lg border font-medium outline-none transition duration-150 select-none focus-visible:ring-3 focus-visible:ring-ring',
        layouts[layout],
      )}
      activeProps={{
        className: 'border-border bg-accent text-accent-foreground',
      }}
      inactiveProps={{
        className:
          'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground dark:hover:bg-muted/50',
      }}
      data-nav={item.label.toLowerCase()}
    >
      {layout === 'tab' && <HugeiconsIcon icon={item.icon} size={20} />}
      {item.label}
    </Link>
  )
}
