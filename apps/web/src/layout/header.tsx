import type { ReactNode } from 'react'

import { Link } from '@tanstack/react-router'

import { PixelIcon } from '@/components/pixel-icon'

import { navItems } from './site-config'

// The heads-up display: a toolbar to every place of the room, and its switches.
export function Header() {
  return (
    <header className="hud" data-slot="header">
      <Link to="/" className="hud-name">
        <span aria-hidden className="hud-monogram">
          N
        </span>
        <span>
          Noé Tatoud<span className="sr-only">, home</span>
        </span>
      </Link>
      <nav aria-label="Primary" className="hud-nav" data-slot="hud-nav">
        <ul>
          {navItems.map((item) => (
            <li key={item.href}>
              <Link
                to={item.href}
                activeOptions={{ exact: item.href === '/' }}
                className="hud-slot"
              >
                <PixelIcon name={item.icon} className="size-6" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hud-tools">
        <Tool action="toggle-theme" label="Light">
          <PixelIcon name="moon" className="size-5 dark:hidden" />
          <PixelIcon name="sun" className="hidden size-5 dark:block" />
        </Tool>
        <Tool action="toggle-sound" label="Sound">
          <PixelIcon name="mute" className="size-5 sound-off" />
          <PixelIcon name="sound" className="size-5 sound-on" />
        </Tool>
        <Tool action="recenter" label="See the whole room" hint="C">
          <PixelIcon name="orbit" className="size-5" />
        </Tool>
        <Tool action="toggle-tilt" label="Look around by tilting the phone">
          <PixelIcon name="tilt" className="size-5" />
        </Tool>
      </div>
    </header>
  )
}

type ToolAction = 'toggle-theme' | 'toggle-sound' | 'recenter' | 'toggle-tilt'

function Tool({
  action,
  label,
  hint,
  children,
}: {
  action: ToolAction
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="hud-tool"
      aria-label={label}
      title={hint ? `${label} (${hint})` : label}
      data-action={action}
    >
      {children}
    </button>
  )
}
