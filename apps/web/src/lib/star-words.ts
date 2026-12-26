import type { Kind, Star } from '@ntatoud/sky/star'

import { formatDate } from './format'

export const hungOn = ({ hungAt }: Pick<Star, 'hungAt'>) =>
  formatDate(new Date(hungAt * 1000).toISOString())

const NOUNS: Readonly<Record<Kind, string>> = {
  spark: 'a spark',
  compass: 'a compass',
  diamond: 'a diamond',
  twins: 'a pair of twins',
  cluster: 'a cluster',
  ringed: 'a ringed star',
  pulsar: 'the pulsar of an agent',
}

export const nounOf = ({ kind }: Pick<Star, 'kind'>) => NOUNS[kind]

export const countOf = (count: number) =>
  count === 1 ? 'One star hangs here.' : `${count} stars hang here.`
