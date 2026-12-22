import ArrowRight02Icon from '@hugeicons/core-free-icons/ArrowRight02Icon'
import Mail01Icon from '@hugeicons/core-free-icons/Mail01Icon'
import { HugeiconsIcon } from '@hugeicons/react'

import { ButtonAnchor, ButtonLink } from '@/components/ui/button-link'
import { emailHref } from '@/layout/site-config'

export function Hero() {
  return (
    <section data-slot="home-hero">
      <div className="mx-auto max-w-5xl px-4 pt-10 pb-4 sm:pt-24 sm:pb-16">
        <div className="max-w-2xl">
          <h1
            className="text-5xl leading-none tracking-tight text-balance sm:text-7xl"
            data-slot="hero-name"
          >
            <span className="text-primary">Noé</span> Tatoud
          </h1>
          <p className="mt-6 text-lg text-pretty sm:text-xl">
            I'm a developer who loves the satisfaction of solving a tricky
            problem myself. These days agents write most of my code, so I am
            learning to put that care into the thinking behind it instead.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink to="/blog" size="lg" data-slot="hero-cta-blog">
              Read the blog
              <HugeiconsIcon
                icon={ArrowRight02Icon}
                size={18}
                data-icon="inline-end"
              />
            </ButtonLink>
            <ButtonAnchor
              href={emailHref()}
              variant="outline"
              size="lg"
              data-slot="hero-cta-email"
            >
              <HugeiconsIcon
                icon={Mail01Icon}
                size={18}
                data-icon="inline-start"
              />
              Say hello
            </ButtonAnchor>
          </div>
        </div>
      </div>
    </section>
  )
}
