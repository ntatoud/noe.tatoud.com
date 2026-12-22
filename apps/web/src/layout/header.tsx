import { Link, useRouterState } from '@tanstack/react-router'

import Mail01Icon from '@hugeicons/core-free-icons/Mail01Icon'
import { HugeiconsIcon } from '@hugeicons/react'

import { Monogram } from '@/components/monogram'
import { ThemeToggle } from '@/components/theme-toggle'
import { ButtonAnchor } from '@/components/ui/button-link'
import {
  NavigationMenu,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu'

import { MobileDock } from './mobile-dock'
import { emailHref, isCurrentPath, navItems } from './site-config'

export function Header() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  return (
    <header className="w-full" data-slot="header">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-4">
        <Logo />
        <PrimaryNav pathname={pathname} className="hidden md:flex" />
        <div className="ml-auto flex items-center gap-2">
          {/* The home hero already offers "Say hello" on the same screen. */}
          {pathname !== '/' && <SayHelloButton />}
          <ThemeToggle />
        </div>
      </div>
      <MobileDock pathname={pathname} className="md:hidden" />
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

function PrimaryNav({
  pathname,
  className,
}: {
  pathname: string
  className?: string
}) {
  return (
    <NavigationMenu aria-label="Primary" className={className}>
      <NavigationMenuList>
        {navItems.map((item) => (
          <NavigationMenuItem key={item.href}>
            <NavigationMenuLink
              render={<Link to={item.href} preload="intent" />}
              current={isCurrentPath(pathname, item.href)}
              layout="bar"
              data-nav={item.label.toLowerCase()}
            >
              {item.label}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
      <NavigationMenuIndicator />
    </NavigationMenu>
  )
}
