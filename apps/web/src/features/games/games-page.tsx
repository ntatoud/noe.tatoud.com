import { Link } from '@tanstack/react-router'

import { Panel } from '@/components/panel'
import { PixelIcon } from '@/components/pixel-icon'
import { STATIC_PAGES } from '@/lib/site'

import cover from './comet-rally.webp'

const GAMES = [
  {
    to: STATIC_PAGES.cometRally.path,
    title: 'Comet Rally',
    about: 'Two moons, one comet, and a planet in the way.',
    cover,
  },
] as const

const SLOTS = 3

export function GamesPage() {
  return (
    <Panel
      slot="games-page"
      skin="tv"
      size="list"
      label="Player 1"
      back={{ to: '/', label: 'Room' }}
    >
      <h1 className="text-4xl">Games</h1>
      <p className="mt-3 text-pretty text-muted-foreground">
        Small games made for this room. Pick a cartridge.
      </p>
      <ul className="cartridges" data-slot="cartridges">
        {GAMES.map((game) => (
          <li key={game.to}>
            <Link to={game.to} className="cartridge" data-first>
              <img
                src={game.cover}
                alt=""
                width={320}
                height={200}
                className="cartridge-cover"
              />
              <span className="cartridge-title">
                <PixelIcon name="play" className="size-4" />
                {game.title}
              </span>
              <span className="cartridge-about">{game.about}</span>
            </Link>
          </li>
        ))}
        {[...Array(SLOTS - GAMES.length).keys()].map((slot) => (
          <li key={slot} className="cartridge-empty" aria-hidden>
            Empty slot
          </li>
        ))}
      </ul>
    </Panel>
  )
}
