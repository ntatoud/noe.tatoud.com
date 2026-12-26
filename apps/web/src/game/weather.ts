import { noise } from './paint'
import type { Vector } from './parts'
import type { Speck } from './renderer'
import { ROOM } from './space'

export type Weather = {
  colors: readonly number[]
  count: number
  // Units per second, downwards; a negative one rises.
  fall: number
  // How far it swings from side to side.
  sway: number
  // In pixels of the room.
  size: number
  // Goes on and off, like a firefly.
  blinks?: boolean
}

// It only falls around the room, in this box.
const LOW: Vector = [-110, -110, -90]
const HIGH: Vector = [400, 360, 230]

// By night a bright flake would pass for the star of somebody.
const UNLIT = 0.3

const isIndoors = (x: number, y: number, z: number) =>
  x > -8 && x < ROOM.x + 6 && y > -8 && y < ROOM.y + 6 && z > -10 && z < ROOM.z

const wrapped = (value: number, low: number, high: number) => {
  const size = high - low
  return low + ((((value - low) % size) + size) % size)
}

// Every speck is a function of time: nothing to keep from one frame to the next.
export function createWeather(weather: Weather) {
  const { colors, count, fall, sway, size, blinks } = weather
  const flakes = Array.from({ length: count }, (_, index) => {
    const between = (axis: number) =>
      LOW[axis] + noise(index, axis, 11) * (HIGH[axis] - LOW[axis])
    const color = colors[index % colors.length]
    return {
      from: [between(0), between(1), between(2)] as Vector,
      pace: 0.7 + noise(index, 3, 11) * 0.6,
      phase: noise(index, 4, 11) * Math.PI * 2,
      size: index % 3 === 0 ? size + 1 : size,
      channels: [16, 8, 0].map((shift) => ((color >> shift) & 255) / 255),
    }
  })

  return (time: number, dark: number): Speck[] => {
    const light = 0.9 + (UNLIT - 0.9) * dark
    return flakes.flatMap(({ from, pace, phase, size, channels }) => {
      const swing = Math.sin(time * pace + phase) * sway
      const x = from[0] + swing
      const y = from[1] - swing
      const z = wrapped(from[2] - time * fall * pace, LOW[2], HIGH[2])
      if (isIndoors(x, y, z)) return []
      const [r, g, b] = channels
      const shine = blinks ? Math.sin(time * pace * 2 + phase * 3) : light
      if (shine <= 0) return []
      return [{ x, y, z, size, color: [r, g, b, shine] as const }]
    })
  }
}
