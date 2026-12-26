import type { Lens, Rect } from './camera'
import { restOf } from './free-area'
import type { Vector } from './parts'

type Sign = {
  element: HTMLElement
  spot: string
  width: number
  height: number
}

const GAP = 6

// What the Signs must keep clear of.
const COVERS =
  '.hud-name, .hud-tools, .hud-nav, .dialog, .walker, .controls, .season-picker'

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width + GAP &&
  b.x < a.x + a.width + GAP &&
  a.y < b.y + b.height + GAP &&
  b.y < a.y + a.height + GAP

// Straight above its object, then higher on a longer stem, then in front of it. Each time centered, then aside.
const LEVELS = [0, 1, -1, 2, -2, -3]
const ASIDE = [0, -0.42, 0.42]
const PLACES = LEVELS.flatMap((level) =>
  ASIDE.map((aside) => ({ level, aside })),
)

type Place = { sign: Sign; anchor: Vector; level: number; aside: number }

// Hangs the Signs in the room. One that has no room for itself is not shown.
export function createSigns(anchorOf: (spot: string) => Vector | undefined) {
  let signs: Sign[] = []
  let covers: Rect[] = []

  function boxAt({ sign, anchor, level, aside }: Place, lens: Lens) {
    const { x, y, isAhead } = lens.toScreen(anchor)
    const { width, height } = sign
    if (!isAhead || x < 0 || x > innerWidth) return null
    const box: Rect = {
      x: Math.min(
        innerWidth - width - GAP,
        Math.max(GAP, x + (aside - 0.5) * width),
      ),
      y: y - height - level * (height + 2),
      width,
      height,
    }
    const isInside = box.y > GAP && box.y + height < innerHeight - GAP
    const isClear = isInside && !covers.some((cover) => overlaps(cover, box))
    return isClear ? { box, stem: x - box.x } : null
  }

  // Which of them have room, seen from where the camera is going: the same view always gives the same Signs.
  function choose(lens: Lens, wanted: readonly string[]) {
    const focused = signs.find(
      ({ element }) => element === document.activeElement,
    )
    const spots = new Set([...(focused ? [focused.spot] : []), ...wanted])
    const chosen: (Place & { box: Rect })[] = []
    for (const spot of spots) {
      const sign = signs.find((candidate) => candidate.spot === spot)
      const anchor = anchorOf(spot)
      if (!sign || !anchor) continue
      for (const { level, aside } of PLACES) {
        const place = { sign, anchor, level, aside }
        const box = boxAt(place, lens)?.box
        if (!box || chosen.some((other) => overlaps(other.box, box))) continue
        chosen.push({ ...place, box })
        break
      }
    }
    return chosen
  }

  let hung: readonly Place[] = []

  return {
    // After anything that changes the page or what covers it.
    measure() {
      signs = [...document.querySelectorAll<HTMLElement>('[data-spot]')].map(
        (element) => ({
          element,
          spot: element.dataset.spot ?? '',
          width: element.offsetWidth,
          height: element.offsetHeight,
        }),
      )
      covers = [...document.querySelectorAll<HTMLElement>(COVERS)].flatMap(
        (element) => restOf(element) ?? [],
      )
    },

    // `goal` is where the camera is going, and `wanted` the ones to show from there, the most important first.
    plan(goal: Lens, wanted: readonly string[]) {
      hung = choose(goal, wanted)
    },

    hang(lens: Lens) {
      const seen = new Map(
        hung.map((place) => [place.sign.element, boxAt(place, lens)]),
      )
      for (const { element } of signs) {
        const place = seen.get(element)
        element.toggleAttribute('data-hung', Boolean(place))
        if (!place) continue
        const { box, stem } = place
        element.style.translate = `${box.x.toFixed(1)}px ${box.y.toFixed(1)}px`
        element.style.setProperty('--stem', `${stem.toFixed(1)}px`)
      }
      for (const { sign, level } of hung)
        sign.element.style.setProperty('--level', String(level))
    },
  }
}
