// Every sound is synthesized: no audio file to download.

let context: AudioContext | null = null
let output: GainNode | null = null
let isOn = false

function speaker() {
  context ??= new AudioContext()
  if (!output) {
    output = context.createGain()
    output.gain.value = 0.5
    output.connect(context.destination)
  }
  if (context.state === 'suspended') void context.resume()
  return { context, output }
}

type Tone = {
  from: number
  to?: number
  length: number
  wave?: OscillatorType
  volume?: number
  delay?: number
}

function tone({
  from,
  to = from,
  length,
  wave = 'triangle',
  volume = 0.2,
  delay = 0,
}: Tone) {
  const { context, output } = speaker()
  const start = context.currentTime + delay
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(from, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  oscillator.connect(gain).connect(output)
  oscillator.start(start)
  oscillator.stop(start + length + 0.05)
}

function rustle(length: number, pitch: number, volume: number, delay = 0) {
  const { context, output } = speaker()
  const start = context.currentTime + delay
  const size = Math.ceil(context.sampleRate * length)
  const buffer = context.createBuffer(1, size, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < size; index++)
    samples[index] = (Math.random() * 2 - 1) * (1 - index / size) ** 2
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  source.buffer = buffer
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(pitch, start)
  filter.frequency.linearRampToValueAtTime(pitch * 1.8, start + length)
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(output)
  source.start(start)
}

const SOUNDS = {
  hover: () => tone({ from: 620, length: 0.05, volume: 0.05 }),
  zoom: () => tone({ from: 260, to: 520, length: 0.16, volume: 0.12 }),
  back: () => tone({ from: 480, to: 240, length: 0.16, volume: 0.12 }),
  page: () => rustle(0.28, 1800, 0.5),
  pick: () => tone({ from: 380, to: 620, length: 0.09, volume: 0.18 }),
  click: () => {
    rustle(0.03, 3000, 0.7)
    tone({ from: 1100, to: 700, length: 0.03, wave: 'square', volume: 0.05 })
  },
  purr: () =>
    [...Array(14).keys()].forEach((index) =>
      tone({
        from: index % 8 < 4 ? 52 : 46,
        length: 0.08,
        wave: 'sawtooth',
        delay: index * 0.07,
        volume: 0.16,
      }),
    ),
}

type SoundName = keyof typeof SOUNDS

export function play(name: SoundName) {
  if (isOn) SOUNDS[name]()
}

const BEAT = 0.42
const CHORDS = [
  [262, 330, 392, 494],
  [220, 262, 330, 392],
  [175, 220, 262, 330],
  [196, 247, 294, 349],
]
const MELODY = [784, 880, 1047, 659, 587]

let bar = 0
let radio = 0

// Four soft chords in a loop, with a few random notes of the same scale on top.
function playBar() {
  const chord = CHORDS[bar % CHORDS.length]
  tone({ from: chord[0] / 2, length: BEAT * 3, wave: 'sine', volume: 0.16 })
  chord.forEach((from, index) =>
    tone({ from, length: BEAT * 2.4, delay: index * BEAT, volume: 0.045 }),
  )
  for (const beat of [0.5, 1.5, 2, 3.5]) {
    if (Math.random() < 0.45)
      tone({
        from: MELODY[Math.floor(Math.random() * MELODY.length)],
        length: BEAT * 1.6,
        wave: 'sine',
        delay: beat * BEAT,
        volume: 0.05,
      })
  }
  bar += 1
}

export function setSound(on: boolean) {
  isOn = on
  tune()
}

// The radio also stops while the page is in the background.
function tune() {
  clearInterval(radio)
  if (!isOn || document.hidden) {
    void context?.suspend()
    return
  }
  speaker()
  playBar()
  radio = window.setInterval(playBar, BEAT * 4 * 1000)
}

document.addEventListener('visibilitychange', () => {
  if (isOn) tune()
})
