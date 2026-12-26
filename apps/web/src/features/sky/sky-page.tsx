import { readStars, SHAPES, type Star } from '@ntatoud/sky/star'

import { stars as names } from 'virtual:sky'

import { Panel } from '@/components/panel'
import { PixelIcon } from '@/components/pixel-icon'
import { Button } from '@/components/ui/button'
import { countOf, hungOn } from '@/lib/star-words'

import { StarIcon, StarSprite } from './star-icon'

// `lib/sky-page.ts` fills the list up to there with those that were hung since.
const SHOWN = 40

export function SkyPage() {
  const stars = readStars(names).reverse()
  return (
    <Panel
      slot="sky-page"
      skin="brass"
      size="list"
      label="Telescope"
      back={{ to: '/', label: 'Room' }}
    >
      <StarSprite />
      <output className="sky-caption" data-slot="sky-caption" />
      <h1 className="text-2xl min-[24rem]:text-3xl">Every star is someone</h1>
      <StarForm />
      <OwnStar />
      <p className="mt-5 text-pretty">
        Each visitor can hang one star over this room, and it stays. While they
        are around, it shines a little brighter. By day, the stars go home and
        birds take their places.
      </p>
      <p className="mt-3 text-sm text-pretty text-muted-foreground">
        A star knows its shape, its place, the day it was hung and the page its
        visitor came from. Nothing else is kept: no name, no address, no text.
      </p>
      <h2 className="mt-8 text-2xl">The latest</h2>
      <p className="mt-2 text-muted-foreground" data-slot="sky-count">
        {stars.length > 0
          ? countOf(stars.length)
          : 'Nobody has hung a star yet.'}
      </p>
      <ol className="mt-4" data-slot="sky-list">
        {stars.slice(0, SHOWN).map((star) => (
          <StarRow key={star.name} star={star} />
        ))}
      </ol>
      <template data-slot="sky-row">
        <StarRow />
      </template>
    </Panel>
  )
}

function StarForm() {
  return (
    <form className="needs-room" data-slot="sky-form">
      <fieldset className="star-shapes">
        <legend className="sr-only">Its shape</legend>
        {SHAPES.map((shape) => (
          <label key={shape} className="star-shape" title={shape}>
            <input
              type="radio"
              name="shape"
              value={shape}
              className="sr-only"
              defaultChecked={shape === SHAPES[0]}
            />
            <StarIcon kind={shape} />
            <span className="sr-only">{shape}</span>
          </label>
        ))}
      </fieldset>
      <div className="sky-hang">
        <Button type="submit" size="lg">
          <PixelIcon name="star" className="size-5" />
          Hang my star
        </Button>
        <p className="text-sm text-pretty text-muted-foreground">
          Tap the sky to choose its place.
        </p>
      </div>
      <div className="sky-place">
        <label>
          From left to right
          <input type="range" name="across" min={0} max={100} />
        </label>
        <label>
          From low to high
          <input type="range" name="up" min={0} max={100} />
        </label>
      </div>
    </form>
  )
}

// Shown instead of the form to whoever has a star.
function OwnStar() {
  return (
    <div data-slot="sky-own" hidden>
      <p className="mt-4 text-lg text-pretty" data-slot="sky-own-text" />
      <div className="mt-4 flex flex-wrap gap-4">
        <Button data-action="share-star">
          <PixelIcon name="external" className="size-4" />
          Show it to someone
        </Button>
        <Button variant="outline" data-action="find-star">
          <PixelIcon name="star" className="size-4" />
          Find it
        </Button>
      </div>
    </div>
  )
}

function StarRow({ star }: { star?: Star }) {
  const { kind = 'spark', from = '/' } = star ?? {}
  return (
    <li className="star-row" data-star={star?.name}>
      <StarIcon kind={kind} />
      <span className="star-kind">{kind}</span>
      <time>{star && hungOn(star)}</time>
      <a href={from}>from {from}</a>
    </li>
  )
}
