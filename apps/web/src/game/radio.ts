import type { Lens } from './camera'
import { channelAfter, CHANNELS, FM, receive } from './channels'
import { DIAL, radio, RADIO_MIDDLE } from './furniture'
import { setRadio } from './sound'
import type { createStage } from './stage'

const root = document.documentElement

// The markup is replaced with the page, so it is looked up each time.
const part = <T extends HTMLElement>(name: string) =>
  document.querySelector<T>(`[data-slot=tuner${name}]`)

const dialInput = () => part<HTMLInputElement>('-frequency')

// The radio on the cabinet: its needle in the room, its controls in the page, and what it plays.
export function createRadio(
  stage: ReturnType<typeof createStage>,
  onChange: () => void,
) {
  let isOn = false
  let isOpen = false
  let frequency = CHANNELS[0].frequency

  function showReadout() {
    const { channel } = receive(frequency)
    const name = isOn ? (channel?.name ?? 'Static') : 'Switched off'
    const input = dialInput()
    const digits = part('-digits')
    const label = part('-channel')
    if (!input || !digits || !label) return
    input.valueAsNumber = frequency
    input.ariaValueText = `${frequency.toFixed(1)} FM, ${name}`
    digits.textContent = frequency.toFixed(1)
    // Its changes are read aloud: only write the real ones.
    if (label.textContent !== name) label.textContent = name
  }

  function refresh() {
    const { low, high } = FM
    const along = (frequency - low) / (high - low)
    stage.find('radio-needle').slide = [along * DIAL.width, 0, 0]
    setRadio(isOn, frequency)
    showReadout()
    onChange()
  }

  function toggle() {
    isOn = !isOn
    root.dataset.sound = isOn ? 'on' : 'off'
    stage.repaint('radio', radio(isOn))
    refresh()
  }

  function turnOn() {
    if (!isOn) toggle()
  }

  function tune(to: number) {
    frequency = to
    refresh()
  }

  function setOpen(open: boolean) {
    isOpen = open
    const tuner = part('')
    if (!tuner) return
    const hadFocus = tuner.contains(document.activeElement)
    tuner.hidden = !open
    showReadout()
    const sign = document.querySelector<HTMLElement>('[data-spot=radio]')
    if (open) dialInput()?.focus({ preventScroll: true })
    else if (hadFocus) sign?.focus({ preventScroll: true })
  }

  function drag(event: PointerEvent) {
    const dial = (event.target as Element).closest?.('[data-slot=tuner-dial]')
    const input = dialInput()
    if (!dial || !input || event.buttons !== 1) return
    if (event.type === 'pointerdown') {
      event.preventDefault()
      dial.setPointerCapture(event.pointerId)
      input.focus({ preventScroll: true })
    }
    const { left, width } = dial.getBoundingClientRect()
    const along = (event.clientX - left) / width
    // The input rounds the value and keeps it on the dial.
    input.valueAsNumber = FM.low + along * (FM.high - FM.low)
    tune(input.valueAsNumber)
  }

  document.addEventListener('pointerdown', drag)
  document.addEventListener('pointermove', drag)
  document.addEventListener('input', ({ target }) => {
    const input = dialInput()
    if (input && target === input) tune(input.valueAsNumber)
  })

  refresh()

  return {
    isOpen: () => isOpen,
    isPlaying: () => isOn && receive(frequency).channel !== null,
    toggle,
    turnOn,
    seek: (direction: 1 | -1) =>
      tune(channelAfter(frequency, direction).frequency),
    open() {
      turnOn()
      setOpen(true)
    },
    close: () => setOpen(false),
    // The controls stay on the drawing while the camera travels.
    pin(lens: Lens) {
      const dial = part('-dial')
      const card = part('-card')
      if (!isOpen || !dial || !card) return
      const { x, y, z, width, height } = DIAL
      const start = lens.toScreen([x, y, z + height])
      const end = lens.toScreen([x + width, y, z])
      dial.style.translate = `${start.x}px ${start.y}px`
      dial.style.width = `${end.x - start.x}px`
      dial.style.height = `${end.y - start.y}px`
      const foot = lens.toScreen([RADIO_MIDDLE[0], y, z - 9])
      card.style.translate = `calc(${foot.x}px - 50%) ${foot.y}px`
    },
  }
}
