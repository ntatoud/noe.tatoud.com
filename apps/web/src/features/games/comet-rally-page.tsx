import type { ReactNode } from 'react'

import { Panel } from '@/components/panel'
import { PixelIcon } from '@/components/pixel-icon'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { STATIC_PAGES } from '@/lib/site'

// Played by `comet-rally/`, which client.ts loads for `data-game-cartridge`; without it this is a page about the game.
export function CometRallyPage() {
  return (
    <Panel
      slot="comet-rally-page"
      skin="tv"
      size="read"
      label="Comet Rally"
      back={{ to: STATIC_PAGES.games.path, label: 'Games' }}
    >
      <div
        className="cartridge-game"
        data-game-cartridge="comet-rally"
        data-state="title"
      >
        <canvas className="cartridge-screen" aria-label="Comet Rally" />
        <div className="cartridge-hud">
          <p className="cartridge-score" role="status" data-hud="score">
            0 : 0
          </p>
          <button
            type="button"
            className="cartridge-pause"
            data-command="pause"
            aria-label="Pause"
          >
            <PixelIcon name="pause" className="size-5" />
          </button>
        </div>
        <Screen name="title">
          <h1 className="text-4xl">Comet Rally</h1>
          <p className="mt-3 text-pretty">
            Send the comet past the far moon, and mind the planet: it bends
            everything that flies by. First to five.
          </p>
          <p className="mt-3 text-pretty text-muted-foreground">
            Move with the mouse, a finger, or the up and down arrows.
          </p>
          <div className="needs-room">
            <Button data-command="start" data-first>
              <PixelIcon name="play" />
              Play
            </Button>
          </div>
          <p className="mt-5 text-muted-foreground without-room">
            Playing needs JavaScript and WebGL 2.
          </p>
        </Screen>
        <Screen name="pause">
          <h2 className="text-3xl">Paused</h2>
          <div className="mt-5 flex flex-wrap gap-4">
            <Button data-command="resume" data-first>
              <PixelIcon name="play" />
              Resume
            </Button>
            <Quit />
          </div>
        </Screen>
        <Screen name="end">
          <h2 className="text-3xl" data-hud="result">
            Game over
          </h2>
          <div className="mt-5 flex flex-wrap gap-4">
            <Button data-command="start" data-first>
              <PixelIcon name="play" />
              Play again
            </Button>
            <Quit />
          </div>
        </Screen>
      </div>
    </Panel>
  )
}

function Quit() {
  return (
    <ButtonLink to={STATIC_PAGES.games.path} variant="outline">
      Quit
    </ButtonLink>
  )
}

function Screen({
  name,
  children,
}: {
  name: 'title' | 'pause' | 'end'
  children: ReactNode
}) {
  return (
    <section className="cartridge-card" data-screen={name}>
      {children}
    </section>
  )
}
