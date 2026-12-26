// How much there is of each thing the room is made of, from 0 to 1. A post turns them (`lib/scenes.ts`).
export type Dials = {
  outlines: number
  lamps: number
  // Without it the paint is shown as it was drawn.
  light: number
  // Without it each part has a single color, the one that the light bounces with.
  paint: number
  // Without it every texture lies on the floor.
  folds: number
  // Without them everything is a box.
  curves: number
  // Null for what the visitor has chosen.
  night: number | null
}

export const WHOLE: Dials = {
  outlines: 1,
  lamps: 1,
  light: 1,
  paint: 1,
  folds: 1,
  curves: 1,
  night: null,
}

const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share

// `isDark` stands for the night that nobody has asked for.
export function blendDials(
  from: Dials,
  to: Dials,
  share: number,
  isDark: boolean,
): Dials {
  const theirs = isDark ? 1 : 0
  const isTheirs = from.night === null && to.night === null
  return {
    outlines: mix(from.outlines, to.outlines, share),
    lamps: mix(from.lamps, to.lamps, share),
    light: mix(from.light, to.light, share),
    paint: mix(from.paint, to.paint, share),
    folds: mix(from.folds, to.folds, share),
    curves: mix(from.curves, to.curves, share),
    night: isTheirs
      ? null
      : mix(from.night ?? theirs, to.night ?? theirs, share),
  }
}

export const gapBetween = (a: Dials, b: Dials) =>
  Math.max(
    ...(
      ['outlines', 'lamps', 'light', 'paint', 'folds', 'curves'] as const
    ).map((name) => Math.abs(a[name] - b[name])),
  )
