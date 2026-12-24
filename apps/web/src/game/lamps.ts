import { isCalm } from './effects'
import { LAMPS } from './light'

// By night they come on one after the other, in seconds.
const TURNS: Readonly<Record<string, number>> = {
  'tv-picture': 0.15,
  screen: 0.35,
  'desk-lamp': 0.6,
  lamp: 0.9,
  decor: 0.5,
}

// The lamps that wait for the night; a screen never goes off.
const NIGHT_ONLY = ['lamp', 'desk-lamp', 'decor']

const SPEED = 5

type Source = { isOn: boolean; level: number; wait: number }

// Every lamp and every screen, each with its own switch.
export function createLamps(isDark: boolean) {
  const sources = new Map<string, Source>(
    LAMPS.map(({ id }) => [id, { isOn: false, level: 0, wait: 0 }]),
  )
  const flick = (id: string, isOn: boolean, wait = 0) =>
    Object.assign(sources.get(id)!, { isOn, wait })
  // What a screen shows, and what the radio plays, is never quite even.
  let pulse = 0

  function nightfall(dark: boolean) {
    for (const id of NIGHT_ONLY) flick(id, dark, dark ? TURNS[id] : 0)
  }

  for (const id of ['screen', 'tv-picture']) flick(id, true, TURNS[id])
  nightfall(isDark)

  return {
    nightfall,
    isOn: (id: string) => sources.get(id)?.isOn ?? false,
    set: (id: string, isOn: boolean) => void flick(id, isOn),
    toggle(id: string) {
      flick(id, !sources.get(id)!.isOn)
    },
    level: (id: string) => sources.get(id)!.level,
    // Answers whether one of them is changing.
    update(seconds: number) {
      let isBusy = false
      for (const source of sources.values()) {
        const target = source.isOn ? 1 : 0
        if (source.level === target) continue
        isBusy = true
        source.wait -= seconds
        if (source.wait > 0 && !isCalm()) continue
        const step = isCalm() ? 1 : seconds * SPEED
        source.level =
          source.level < target
            ? Math.min(target, source.level + step)
            : Math.max(target, source.level - step)
      }
      return isBusy
    },
    beat(count: number) {
      pulse = count
    },
    // How strong each lamp of `LAMPS` is right now.
    powers: (dark: number) =>
      LAMPS.map(({ id, day }) => {
        const { level } = sources.get(id)!
        const sway =
          id === 'tv-picture'
            ? 0.94 + 0.06 * Math.sin(pulse * 1.3) * Math.sin(pulse * 0.37)
            : id === 'radio'
              ? 0.82 + 0.18 * Math.abs(Math.sin(pulse * 0.6))
              : 1
        return level * sway * (day + (1 - day) * dark)
      }),
  }
}
