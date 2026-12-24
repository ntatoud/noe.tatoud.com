// Every sound is synthesized, except the bark of the dog.
import barkFile from './bark.wav'
import { receive } from './channels'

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
  attack?: number
  // Of a low-pass filter, in hertz.
  cutoff?: number
}

// Where a sound goes and when it starts; by default, out of the speaker and now.
type Desk = { into: AudioNode; at: number }

function tone(
  {
    from,
    to = from,
    length,
    wave = 'triangle',
    volume = 0.2,
    delay = 0,
    attack = 0.008,
    cutoff,
  }: Tone,
  desk?: Desk,
) {
  const { context, output } = speaker()
  const start = (desk?.at ?? context.currentTime) + delay
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(from, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  if (cutoff) {
    const filter = context.createBiquadFilter()
    filter.frequency.value = cutoff
    oscillator.connect(filter).connect(gain)
  } else oscillator.connect(gain)
  gain.connect(desk?.into ?? output)
  oscillator.start(start)
  oscillator.stop(start + length + 0.05)
}

function rustle(
  length: number,
  pitch: number,
  volume: number,
  delay = 0,
  desk?: Desk,
) {
  const { context, output } = speaker()
  const start = (desk?.at ?? context.currentTime) + delay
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
  source
    .connect(filter)
    .connect(gain)
    .connect(desk?.into ?? output)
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
  // A star coming down, and the place where it stays.
  star: () => {
    tone({ from: 2400, to: 700, length: 1.5, wave: 'sine', volume: 0.05 })
    ;[1318, 1976, 2637].forEach((from, index) =>
      tone({
        from,
        length: 1.1,
        wave: 'sine',
        volume: 0.07,
        delay: 1.55 + index * 0.09,
      }),
    )
  },
  squeak: () =>
    [0, 0.09].forEach((delay) =>
      tone({ from: 900, to: 1700, length: 0.08, delay, volume: 0.1 }),
    ),
  rally: () => tone({ from: 420, to: 560, length: 0.07, volume: 0.12 }),
  point: () =>
    [587, 880].forEach((from, index) =>
      tone({ from, length: 0.3, delay: index * 0.09, volume: 0.12 }),
    ),
  miss: () => tone({ from: 260, to: 130, length: 0.3, volume: 0.12 }),
}

type SoundName = keyof typeof SOUNDS

export function play(name: SoundName) {
  if (isOn) SOUNDS[name]()
}

// A real chihuahua, in the public domain: https://freesound.org/people/TheKingOfGeeks360/sounds/842355/
async function loadBark() {
  const response = await fetch(barkFile)
  if (!response.ok) throw new Error(`The bark answered ${response.status}`)
  // Decodes before the first click, when a real context may not start yet.
  const decoder = new OfflineAudioContext(1, 1, 24000)
  return decoder.decodeAudioData(await response.arrayBuffer())
}

let recording: Promise<AudioBuffer | null> | null = null

export function prepareBark() {
  recording ??= loadBark().catch((error: unknown) => {
    console.error(error)
    recording = null
    return null
  })
  return recording
}

// The dog barks even when the sound is off.
export async function bark() {
  // Browsers only let sound start during the click itself.
  const { context, output } = speaker()
  const buffer = await prepareBark()
  if (!buffer) return
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = buffer
  // Never quite the same bark twice.
  source.playbackRate.value = 0.96 + Math.random() * 0.12
  gain.gain.value = 0.25
  source.connect(gain).connect(output)
  source.start()
}

// What a channel plays with.
export type Band = {
  tone: (tone: Tone) => void
  rustle: (length: number, pitch: number, volume: number, delay: number) => void
}

type Channel = NonNullable<ReturnType<typeof receive>['channel']>

// Bars are written a little ahead, so a slow frame never breaks the rhythm.
const AHEAD = 0.4

let frequency = 0
let onAir: { channel: Channel; volume: GainNode; stop: () => void } | null =
  null
let hiss: GainNode | null = null

const glide = ({ gain }: GainNode, to: number, seconds = 0.05) =>
  gain.setTargetAtTime(to, speaker().context.currentTime, seconds)

function broadcast(channel: Channel) {
  const { context, output } = speaker()
  const volume = context.createGain()
  volume.gain.value = 0
  volume.connect(output)
  let bar = 0
  let next = context.currentTime + 0.06
  const write = () => {
    while (next < context.currentTime + AHEAD) {
      const desk = { into: volume, at: next }
      channel.playBar(
        {
          tone: (options) => tone(options, desk),
          rustle: (length, pitch, loudness, delay) =>
            rustle(length, pitch, loudness, delay, desk),
        },
        bar,
      )
      bar += 1
      next += channel.beat * 4
    }
  }
  write()
  const timer = window.setInterval(write, 100)
  return {
    channel,
    volume,
    // Also cuts the notes already written.
    stop() {
      clearInterval(timer)
      glide(volume, 0, 0.02)
      setTimeout(() => volume.disconnect(), 150)
    },
  }
}

// The static between two channels: it runs all along, most of the time in silence.
function createHiss() {
  const { context, output } = speaker()
  const buffer = context.createBuffer(
    1,
    context.sampleRate * 3,
    context.sampleRate,
  )
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < samples.length; index++)
    samples[index] =
      (Math.random() * 2 - 1) * (Math.random() < 0.0004 ? 3 : 0.5)
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const volume = context.createGain()
  source.buffer = buffer
  source.loop = true
  filter.type = 'bandpass'
  filter.frequency.value = 2200
  filter.Q.value = 0.6
  volume.gain.value = 0
  source.connect(filter).connect(volume).connect(output)
  source.start()
  return volume
}

function tune() {
  const { channel, clarity } = receive(frequency)
  if (onAir && onAir.channel !== channel) {
    onAir.stop()
    onAir = null
  }
  if (channel) {
    onAir ??= broadcast(channel)
    glide(onAir.volume, clarity ** 2)
  }
  hiss ??= createHiss()
  glide(hiss, (1 - clarity) * 0.11)
}

// The radio also stops while the page is in the background.
function refresh() {
  if (isOn && !document.hidden) {
    tune()
    return
  }
  onAir?.stop()
  onAir = null
  // A bark wakes the speaker up: the static must not come back with it.
  if (hiss) glide(hiss, 0, 0)
  void context?.suspend()
}

export function setRadio(on: boolean, to: number) {
  isOn = on
  frequency = to
  refresh()
}

document.addEventListener('visibilitychange', () => {
  if (isOn) refresh()
})
