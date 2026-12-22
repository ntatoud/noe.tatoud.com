import type { SeasonName } from '@/lib/season'

import type { Season } from './season'

// Only the one on display is downloaded.
const SEASONS: Record<SeasonName, () => Promise<Season>> = {
  spring: async () => (await import('./spring')).spring,
  summer: async () => (await import('./summer')).summer,
  autumn: async () => (await import('./autumn')).autumn,
  winter: async () => (await import('./winter')).winter,
  halloween: async () => (await import('./halloween')).halloween,
  christmas: async () => (await import('./christmas')).christmas,
  birthday: async () => (await import('./birthday')).birthday,
}

export const loadSeason = (name: SeasonName) => SEASONS[name]()
