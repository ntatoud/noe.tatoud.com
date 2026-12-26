import type { Vector } from './parts'
import type { Speck } from './renderer'

type Particle = {
  at: Vector
  speed: Vector
  weight: number
  color: number
  size: number
  age: number
  life: number
}

const channels = (color: number) =>
  [
    ((color >> 16) & 255) / 255,
    ((color >> 8) & 255) / 255,
    (color & 255) / 255,
  ] as const

const spread = (size: number) => (Math.random() - 0.5) * size

const HEART = [
  [-1, 1],
  [1, 1],
  [-2, 0],
  [-1, 0],
  [0, 0],
  [1, 0],
  [2, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
  [0, -2],
]

export function createParticles() {
  let particles: Particle[] = []

  const emit = (particle: Partial<Particle> & { at: Vector }) =>
    particles.push({
      speed: [0, 0, 0],
      weight: 0,
      color: 0xffffff,
      size: 1,
      age: 0,
      life: 1,
      ...particle,
    })

  return {
    // Their dots touch each other at any distance.
    hearts([x, y, z]: Vector, pixelsPerUnit: number) {
      for (const [index, side] of [-7, 5, -1].entries())
        for (const [across, up] of HEART)
          emit({
            at: [
              x + side + across * 0.9,
              y - side - across * 0.9,
              z + up * 1.3 + index * 5,
            ],
            speed: [0, 0, 11],
            color: 0xd9604f,
            size: Math.max(2, Math.ceil(pixelsPerUnit * 1.3)),
            age: -index * 0.25,
            life: 1.1,
          })
    },

    steam([x, y, z]: Vector) {
      emit({
        at: [x + spread(3), y + spread(3), z],
        speed: [spread(2), spread(2), 6],
        color: 0xfff6e8,
        life: 1.6,
      })
    },

    note([x, y, z]: Vector) {
      const color = [0xe3ab3f, 0xc7603c, 0x4c8a8c][
        Math.floor(Math.random() * 3)
      ]
      const speed: Vector = [spread(8), 6, 14]
      for (const [across, up] of [
        [0, 0],
        [0, 1.5],
        [0, 3],
        [1.2, 3],
        [-1, 0],
      ])
        emit({ at: [x + across, y, z + up], speed, color, size: 2, life: 1.7 })
    },

    // A small z that goes up.
    snore([x, y, z]: Vector) {
      const speed: Vector = [2, -2, 7]
      for (const [across, up] of [
        [0, 3],
        [1, 3],
        [2, 3],
        [1, 1.6],
        [0, 0],
        [1, 0],
        [2, 0],
      ])
        emit({
          at: [x + across * 0.9, y - across * 0.9, z + up * 1.2],
          speed,
          color: 0xe6e2f7,
          size: 2,
          life: 1.8,
        })
    },

    dust(at: Vector) {
      emit({
        at,
        speed: [spread(3), spread(3), -1.5],
        color: 0xffe7b0,
        life: 3,
      })
    },

    update(seconds: number) {
      for (const particle of particles) {
        particle.age += seconds
        if (particle.age < 0) continue
        particle.speed[2] -= particle.weight * seconds
        for (const axis of [0, 1, 2])
          particle.at[axis] += particle.speed[axis] * seconds
        if (particle.at[2] < 0.5) particle.at[2] = 0.5
      }
      particles = particles.filter(({ age, life }) => age < life)
    },

    isBusy: () => particles.some(({ weight, size }) => weight > 0 || size > 1),

    specks: (): Speck[] =>
      particles
        .filter(({ age }) => age >= 0)
        .map(({ at: [x, y, z], color, size, age, life }) => ({
          x,
          y,
          z,
          size,
          color: [...channels(color), Math.min(0.9, (1 - age / life) * 1.6)],
        })),
  }
}
