import type { Band } from './sound'

type Channel = {
  frequency: number
  name: string
  // Length of a beat, in seconds; a bar has four.
  beat: number
  playBar: (band: Band, bar: number) => void
}

export const FM = { low: 88, high: 108 }

const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12)

const anyOf = <T>(items: readonly T[]) =>
  items[Math.floor(Math.random() * items.length)]

const CHORDS = [
  [262, 330, 392, 494],
  [220, 262, 330, 392],
  [175, 220, 262, 330],
  [196, 247, 294, 349],
]
const MELODY = [784, 880, 1047, 659, 587]

// Four soft chords in a loop, with a few random notes of the same scale on top.
const slowNebula: Channel = {
  frequency: 90.4,
  name: 'Slow Nebula',
  beat: 0.42,
  playBar({ tone }, bar) {
    const { beat } = slowNebula
    const chord = CHORDS[bar % CHORDS.length]
    tone({ from: chord[0] / 2, length: beat * 3, wave: 'sine', volume: 0.16 })
    chord.forEach((from, index) =>
      tone({ from, length: beat * 2.4, delay: index * beat, volume: 0.045 }),
    )
    for (const at of [0.5, 1.5, 2, 3.5]) {
      if (Math.random() < 0.45)
        tone({
          from: anyOf(MELODY),
          length: beat * 1.6,
          wave: 'sine',
          delay: at * beat,
          volume: 0.05,
        })
    }
  },
}

// Notes are MIDI numbers, 0 is a rest.
const TUNES = [
  { chord: [62, 66, 69, 74], lead: [78, 0, 74, 78, 81, 0, 78, 0] },
  { chord: [60, 64, 67, 72], lead: [79, 0, 76, 72, 76, 0, 79, 0] },
  { chord: [59, 62, 67, 71], lead: [83, 0, 79, 0, 74, 76, 79, 83] },
  { chord: [57, 61, 64, 69], lead: [81, 0, 76, 73, 76, 0, 81, 0] },
]

// An old console: square waves only, and noise for the drums.
const pixelArcade: Channel = {
  frequency: 95.2,
  name: 'Pixel Arcade',
  beat: 0.4,
  playBar({ tone, rustle }, bar) {
    const { beat } = pixelArcade
    const { chord, lead } = TUNES[bar % TUNES.length]
    const square = (note: number, at: number, length: number, volume: number) =>
      tone({
        from: hertz(note),
        length: beat * length,
        wave: 'square',
        delay: at * beat,
        volume,
      })
    lead.forEach((note, index) => {
      if (note) square(note, index / 2, 0.5, 0.055)
      square(chord[0] - (index % 2 ? 12 : 24), index / 2, 0.45, 0.06)
    })
    for (let step = 0; step < 16; step++)
      square(chord[step % 4], step / 4, 0.22, 0.02)
    for (const at of [1, 3, 3.5]) rustle(0.07, 2600, 0.3, at * beat)
  },
}

const CHANGES = [
  { walk: [38, 41, 45, 44], keys: [53, 57, 60, 64] },
  { walk: [43, 47, 50, 49], keys: [53, 57, 59, 64] },
  { walk: [48, 47, 45, 43], keys: [52, 55, 59, 62] },
  { walk: [45, 43, 40, 39], keys: [55, 58, 61, 64] },
]

// A trio after closing time: walking bass, brushes, and a piano that swings.
const lateCafe: Channel = {
  frequency: 100.4,
  name: 'Late Café',
  beat: 0.52,
  playBar({ tone, rustle }, bar) {
    const { beat } = lateCafe
    const { walk, keys } = CHANGES[bar % CHANGES.length]
    walk.forEach((note, at) =>
      tone({
        from: hertz(note),
        length: beat * 1.1,
        delay: at * beat,
        volume: 0.24,
      }),
    )
    for (const at of bar % 2 ? [0.66, 2] : [0, 1.66])
      for (const note of keys)
        tone({
          from: hertz(note),
          length: beat * 0.9,
          delay: at * beat,
          volume: 0.04,
        })
    for (const at of [0, 1, 1.66, 2, 3, 3.66])
      rustle(at % 2 === 1 ? 0.16 : 0.07, 5200, 0.12, at * beat)
    for (const at of [0.66, 1, 2.66, 3, 3.66])
      if (Math.random() < 0.4)
        tone({
          from: hertz(anyOf(keys) + 12),
          length: beat * 0.8,
          wave: 'sine',
          delay: at * beat,
          volume: 0.08,
        })
  },
}

const ROADS = [
  { bass: 30, pad: [54, 57, 61], lead: [73, 69] },
  { bass: 38, pad: [54, 57, 62], lead: [74, 69] },
  { bass: 33, pad: [52, 57, 61], lead: [76, 73] },
  { bass: 40, pad: [52, 56, 59], lead: [71, 68] },
]

// A drum machine on every beat, under filtered saws and a lead with an echo.
const nightDrive: Channel = {
  frequency: 105.6,
  name: 'Night Drive',
  beat: 0.56,
  playBar({ tone, rustle }, bar) {
    const { beat } = nightDrive
    const { bass, pad, lead } = ROADS[bar % ROADS.length]
    for (const at of [0, 1, 2, 3])
      tone({
        from: 140,
        to: 45,
        length: 0.16,
        wave: 'sine',
        delay: at * beat,
        volume: 0.34,
      })
    for (const at of [1, 3]) rustle(0.16, 1700, 0.35, at * beat)
    for (let step = 0; step < 8; step++)
      tone({
        from: hertz(bass + (step % 4 === 3 ? 12 : 0)),
        length: beat * 0.48,
        wave: 'sawtooth',
        cutoff: 620,
        delay: (step / 2) * beat,
        volume: 0.17,
      })
    for (const note of pad)
      tone({
        from: hertz(note),
        length: beat * 4,
        wave: 'sawtooth',
        cutoff: 1100,
        attack: beat,
        volume: 0.05,
      })
    lead.forEach((note, index) => {
      for (const echo of [0, 1, 2])
        tone({
          from: hertz(note),
          length: beat * 0.7,
          delay: (index * 1.5 + 0.5 + echo * 0.75) * beat,
          volume: 0.09 / 2.2 ** echo,
        })
    })
  },
}

export const CHANNELS: readonly Channel[] = [
  slowNebula,
  pixelArcade,
  lateCafe,
  nightDrive,
]

const CLEAR = 0.4
const REACH = 1.2

// What the antenna catches: the nearest channel, from 0 (only static) to 1 (perfectly clear).
export function receive(frequency: number) {
  const away = (channel: Channel) => Math.abs(channel.frequency - frequency)
  const nearest = CHANNELS.reduce((best, channel) =>
    away(channel) < away(best) ? channel : best,
  )
  const lost = (away(nearest) - CLEAR) / (REACH - CLEAR)
  const clarity = Math.min(1, Math.max(0, 1 - lost))
  return { channel: clarity > 0 ? nearest : null, clarity }
}

// The next channel up or down the dial, around its ends.
export function channelAfter(frequency: number, direction: 1 | -1) {
  const ordered = direction > 0 ? CHANNELS : [...CHANNELS].reverse()
  const next = ordered.find(
    (channel) => (channel.frequency - frequency) * direction > 0.05,
  )
  return next ?? ordered[0]
}
