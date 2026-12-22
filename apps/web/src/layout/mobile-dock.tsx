import { NavLink } from './nav-link'
import { siteLinks } from './site-config'

// Its height plus --dock-inset is mirrored by --dock-clearance in styles/index.css.
export function MobileDock() {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-(--dock-inset) md:hidden"
      data-slot="mobile-dock"
    >
      <nav
        aria-label="Mobile primary"
        className="pointer-events-auto mx-auto max-w-sm rounded-xl border border-border/70 bg-background/92 p-1 shadow-lg shadow-clay-900/10 supports-backdrop-filter:bg-background/65 supports-backdrop-filter:backdrop-blur-xl supports-backdrop-filter:backdrop-saturate-150 dark:shadow-clay-950/60"
      >
        <ul className="flex items-center gap-1">
          {siteLinks.map((item) => (
            <li key={item.href} className="min-w-0 flex-1">
              <NavLink item={item} layout="tab" />
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
