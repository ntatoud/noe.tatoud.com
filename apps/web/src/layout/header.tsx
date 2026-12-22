import { Link, useRouterState } from '@tanstack/react-router'

import Mail01Icon from '@hugeicons/core-free-icons/Mail01Icon'
import { HugeiconsIcon } from '@hugeicons/react'

import { Monogram } from '@/components/monogram'
import { ThemeToggle } from '@/components/theme-toggle'
import { ButtonAnchor } from '@/components/ui/button-link'

import { MobileDock } from './mobile-dock'
import { NavLink } from './nav-link'
import { emailHref, navItems } from './site-config'

export function Header() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  return (
    <header className="w-full" data-slot="header">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-4">
        <Logo />
        <PrimaryNav />
        <div className="ml-auto flex items-center gap-2">
          {/* The home hero already offers "Say hello" on the same screen. */}
          {pathname !== '/' && <SayHelloButton />}
          <ThemeToggle />
        </div>
      </div>
      <MobileDock />
    </header>
  )
}

function Logo() {
  return (
    <Link
      to="/"
      aria-label="Noé Tatoud, home"
      className="-ml-1 flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 outline-none focus-visible:ring-3 focus-visible:ring-ring"
      data-slot="logo"
    >
      <Monogram className="size-8 text-base" />
      <span className="font-serif text-lg leading-none">Noé Tatoud</span>
    </Link>
  )
}

function SayHelloButton() {
  return (
    <>
      <ButtonAnchor
        href={emailHref()}
        variant="outline"
        size="sm"
        className="hidden md:inline-flex"
        data-slot="header-say-hello"
      >
        <HugeiconsIcon icon={Mail01Icon} size={16} data-icon="inline-start" />
        Say hello
      </ButtonAnchor>
      <ButtonAnchor
        href={emailHref()}
        variant="outline"
        size="icon-sm"
        aria-label="Say hello"
        className="md:hidden"
        data-slot="header-say-hello"
      >
        <HugeiconsIcon icon={Mail01Icon} size={16} />
      </ButtonAnchor>
    </>
  )
}

function PrimaryNav() {
  return (
    <nav aria-label="Primary" className="hidden md:block">
      <ul className="flex items-center gap-1">
        {navItems.map((item) => (
          <li key={item.href}>
            <NavLink item={item} layout="bar" />
          </li>
        ))}
      </ul>
    </nav>
  )
}
