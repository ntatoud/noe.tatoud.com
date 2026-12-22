// How the date dresses the site. Read before the first paint by HEAD_SCRIPT, which writes it on `<html data-season>`.
export const SEASON_LABELS = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter',
  halloween: 'Halloween',
  christmas: 'Christmas',
  birthday: 'Birthday',
} as const

export type SeasonName = keyof typeof SEASON_LABELS

// First day of each, written month then day: 615 is June 15. In order, and each lasts until the next.
export const CALENDAR: readonly (readonly [first: number, SeasonName])[] = [
  [101, 'winter'],
  [320, 'spring'],
  [615, 'birthday'],
  [616, 'spring'],
  [621, 'summer'],
  [922, 'autumn'],
  [1018, 'halloween'],
  [1101, 'autumn'],
  [1201, 'christmas'],
]

// The one chosen by hand, on the dev server only.
export const SEASON_KEY = 'season'
