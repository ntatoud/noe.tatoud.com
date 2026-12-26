import type { BlogPost, Experience, Project, StageItem } from '@ntatoud/content'
import { Link } from '@tanstack/react-router'

import { PixelIcon } from '@/components/pixel-icon'
import { ButtonLink } from '@/components/ui/button-link'

import { LatestActivity } from './latest-activity'
import { RadioTuner } from './radio-tuner'

type HomePageProps = {
  posts: readonly BlogPost[]
  projects: readonly Project[]
  talks: readonly StageItem[]
  experiences: readonly Experience[]
}

const titles = (items: readonly { title: string }[]) =>
  items
    .slice(0, 3)
    .map(({ title }) => title)
    .join(' · ')

export function HomePage({
  posts,
  projects,
  talks,
  experiences,
}: HomePageProps) {
  const places = [
    { to: '/blog', label: 'Blog', about: titles(posts) },
    { to: '/projects', label: 'Projects', about: titles(projects) },
    { to: '/talks', label: 'Talks', about: titles(talks) },
    { to: '/games', label: 'Games', about: 'Comet Rally' },
    {
      to: '/experiences',
      label: 'Experience',
      about: [...new Set(experiences.map((role) => role.organization))].join(
        ' · ',
      ),
    },
    { to: '/contact', label: 'Contact', about: 'Email and social networks' },
    { to: '/sky', label: 'Sky', about: 'Every star was hung by a visitor' },
    {
      to: '/styleguide',
      label: 'Nova',
      about: 'The design system of this place',
    },
  ] as const

  const first = posts.find((post) => post.startHere)

  return (
    <main id="main" data-slot="home-page">
      <div className="deck">
        <details className="dialog" data-slot="home-dialog" data-cover open>
          <summary className="dialog-name">
            Noé
            <PixelIcon name="minus" className="size-3 dialog-open" />
            <PixelIcon name="plus" className="size-3 dialog-closed" />
          </summary>
          <div className="dialog-text">
            <h1 className="text-3xl">
              <span className="text-primary">Noé</span> Tatoud
            </h1>
            <p className="mt-2 text-pretty">
              I'm a developer who loves the satisfaction of solving a tricky
              problem myself. These days agents write most of my code, so I am
              learning to put that care into the thinking behind it instead.
            </p>
            <div className="mt-4 flex flex-wrap gap-4">
              <ButtonLink to="/blog" size="sm">
                Read the blog
                <PixelIcon name="forward" className="size-3" />
              </ButtonLink>
              <ButtonLink to="/contact" size="sm" variant="outline">
                <PixelIcon name="mail" className="size-3" />
                Say hello
              </ButtonLink>
            </div>
            <LatestActivity />
          </div>
        </details>
        <Walker />
      </div>

      <nav aria-label="Around the room" className="signs">
        <h2 className="sr-only">Around the room</h2>
        <ul>
          {first && (
            <li>
              {/* The dog leads there, and `game/game.ts` changes it for the post left unfinished. */}
              <Link
                to="/blog/$slug"
                params={{ slug: first.slug }}
                className="sign"
                data-spot="dog"
              >
                <span className="sign-label">Start here</span>
                <span className="sign-about">{first.title}</span>
              </Link>
            </li>
          )}
          {places.map(({ to, label, about }) => (
            <li key={to}>
              <Link to={to} className="sign" data-spot={to}>
                <span className="sign-label">{label}</span>
                <span className="sign-about">{about}</span>
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="sign"
              data-spot="radio"
              data-action="open-radio"
            >
              <span className="sign-label">Radio</span>
            </button>
          </li>
        </ul>
      </nav>

      <RadioTuner />

      <ul className="controls" aria-label="Controls" data-slot="controls">
        <li>
          <b>Drag</b> to turn the room
        </li>
        <li className="controls-mouse">
          <b>Scroll</b> to zoom
        </li>
        <li>
          <b>Click</b> an object to open it
        </li>
      </ul>
    </main>
  )
}

// The same as a swipe, for whoever cannot or does not swipe (the dots are filled by `game/game.ts`).
function Walker() {
  return (
    <div className="walker" data-slot="walker">
      <button
        type="button"
        className="hud-tool"
        aria-label="Look further left"
        data-action="walk-back"
      >
        <PixelIcon name="back" className="size-5" />
      </button>
      <span aria-hidden className="walker-dots" />
      <button
        type="button"
        className="hud-tool"
        aria-label="Look further right"
        data-action="walk-on"
      >
        <PixelIcon name="forward" className="size-5" />
      </button>
    </div>
  )
}
