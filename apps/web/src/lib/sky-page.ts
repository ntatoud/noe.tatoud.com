import { isTaken, readStar, type Star } from '@ntatoud/sky/star'

import type { Game } from '@/game/game'

import { countOf, hungOn, nounOf } from './star-words'
import type { Stars } from './stars'

type Place = Pick<Star, 'x' | 'y'>

const REFUSALS: Record<string, string> = {
  taken: 'Another star is already there. Try right next to it.',
  busy: 'Many stars were hung in the last hour. Try again a little later.',
  offline: 'The sky does not answer. Your star is not hung yet, try again.',
}

const isStar = (value: Star | string): value is Star =>
  typeof value !== 'string'

function wordsOf(star: Star) {
  const noun = nounOf(star)
  return `${noun[0].toUpperCase()}${noun.slice(1)}, hung on ${hungOn(star)} from ${star.from}`
}

const addressOf = (star: Star) => `${location.origin}/sky#${star.name}`

const asked = () => readStar(decodeURIComponent(location.hash.slice(1)))

// Where the sky is the emptiest, among a few places.
function freePlace(stars: Stars): Place {
  const places = [...Array(24).keys()].map((): Place => ({
    x: 0.1 + Math.random() * 0.8,
    y: 0.15 + Math.random() * 0.65,
  }))
  const room = ({ x, y }: Place) =>
    Math.min(
      1,
      ...stars.all().map((star) => Math.hypot(star.x - x, star.y - y)),
    )
  return places.reduce((best, place) =>
    room(place) > room(best) ? place : best,
  )
}

const find = <T extends Element>(slot: string) =>
  document.querySelector<T>(`[data-slot=${slot}]`)

// The page of the telescope: null when the visitor is on another one.
export function openSkyPage(stars: Stars, game: Game, from: string) {
  const form = find<HTMLFormElement>('sky-form')
  if (!form) return null
  const caption = find('sky-caption')!
  const list = find('sky-list')!
  const button = form.querySelector('button')!
  const [across, up] = ['across', 'up'].map(
    (name) => form.elements.namedItem(name) as HTMLInputElement,
  )
  let place = freePlace(stars)
  let isSending = false

  const draft = () => ({
    ...place,
    kind: String(new FormData(form).get('shape')) as Star['kind'],
    from,
  })

  const say = (text: string) => {
    caption.textContent = text
  }

  function show(star: Star) {
    say(wordsOf(star))
    game.mark(star)
  }

  function setPlace(next: Place) {
    place = next
    across.value = String(place.x * 100)
    up.value = String(100 - place.y * 100)
  }

  const showDraft = () => game.mark(draft())

  function fillRow(star: Star) {
    const row = find<HTMLTemplateElement>(
      'sky-row',
    )!.content.firstElementChild!.cloneNode(true) as HTMLElement
    row.dataset.star = star.name
    row.querySelector('use')!.setAttribute('href', `#star-${star.kind}`)
    row.querySelector('.star-kind')!.textContent = star.kind
    row.querySelector('time')!.textContent = hungOn(star)
    const link = row.querySelector('a')!
    link.href = star.from
    link.textContent = `from ${star.from}`
    return row
  }

  // The page only knows the stars of the last build.
  function refresh() {
    const all = stars.all()
    const listed = new Set(
      [...list.children].map((row) => (row as HTMLElement).dataset.star),
    )
    const newest = [...list.children].at(0) as HTMLElement | undefined
    const since = newest?.dataset.star ?? ''
    for (const star of all)
      if (star.name > since && !listed.has(star.name))
        list.prepend(fillRow(star))
    if (all.length > 0) find('sky-count')!.textContent = countOf(all.length)
    const own = stars.own()
    form!.hidden = own !== null
    find<HTMLElement>('sky-own')!.hidden = own === null
    if (own)
      find('sky-own-text')!.textContent =
        `Yours is ${nounOf(own)}, hung on ${hungOn(own)}. It is there for good.`
  }

  async function hang(event: Event) {
    event.preventDefault()
    if (isSending) return
    isSending = true
    button.disabled = true
    const star = isTaken(place, stars.all())
      ? 'taken'
      : await stars.hang(draft())
    isSending = button.disabled = false
    if (!isStar(star)) {
      say(REFUSALS[star] ?? REFUSALS.offline)
      return
    }
    game.mark(null)
    refresh()
    say('There it goes. It is yours, and it stays.')
    find<HTMLElement>('sky-own')?.querySelector('button')?.focus()
  }

  form.addEventListener('submit', hang)
  form.addEventListener('input', () => {
    place = { x: Number(across.value) / 100, y: 1 - Number(up.value) / 100 }
    showDraft()
    say('')
  })

  setPlace(place)
  const shown = asked() ?? stars.own()
  if (shown) show(shown)
  else showDraft()
  refresh()

  return {
    refresh,

    pointAt({ star, ...point }: Place & { star: Star | null }) {
      if (star) show(star)
      else if (!stars.own()) {
        setPlace(point)
        showDraft()
        say('')
      }
    },

    find() {
      const star = stars.own()
      if (star) show(star)
    },

    async share() {
      const star = stars.own()
      if (!star) return
      const url = addressOf(star)
      try {
        if (navigator.share) await navigator.share({ url })
        else {
          await navigator.clipboard.writeText(url)
          say('Its address is copied.')
        }
      } catch {
        say(url)
      }
    },

    leave: () => game.mark(null),
  }
}

export type SkyPageControls = NonNullable<ReturnType<typeof openSkyPage>>
