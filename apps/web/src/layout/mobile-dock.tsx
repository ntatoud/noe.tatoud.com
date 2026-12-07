import { Link } from '@tanstack/react-router'

import { HugeiconsIcon } from '@hugeicons/react'

import {
  NavigationMenu,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu'
import { cn } from '@/lib/utils'

import { isCurrentPath, siteLinks } from './site-config'

// Its height plus --dock-inset is mirrored by --dock-clearance in styles/index.css.
export function MobileDock({
  pathname,
  className,
}: {
  pathname: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-(--dock-inset)',
        className,
      )}
      data-slot="mobile-dock"
    >
      <div className="pointer-events-auto mx-auto max-w-sm rounded-xl border border-border/70 bg-background/92 p-1 shadow-lg shadow-clay-900/10 supports-backdrop-filter:bg-background/65 supports-backdrop-filter:backdrop-blur-xl supports-backdrop-filter:backdrop-saturate-150 dark:shadow-clay-950/60">
        <NavigationMenu aria-label="Mobile primary">
          <NavigationMenuList>
            {siteLinks.map((item) => (
              <NavigationMenuItem key={item.href} className="min-w-0 flex-1">
                <NavigationMenuLink
                  render={<Link to={item.href} preload="intent" />}
                  current={isCurrentPath(pathname, item.href)}
                  layout="tab"
                  data-nav={item.label.toLowerCase()}
                >
                  <HugeiconsIcon icon={item.icon} size={20} />
                  {item.label}
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
          <NavigationMenuIndicator />
        </NavigationMenu>
      </div>
    </div>
  )
}
