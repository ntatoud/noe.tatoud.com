// What a visitor can choose, in the order of the form.
export const SHAPES = [
  'spark',
  'compass',
  'diamond',
  'twins',
  'cluster',
  'ringed',
] as const

// Hung by an agent on its own: it beats like a clock.
export const AGENT_SHAPE = 'pulsar'

const KINDS = [...SHAPES, AGENT_SHAPE] as const

export type Kind = (typeof KINDS)[number]

export type Star = {
  name: string
  // In seconds.
  hungAt: number
  // From 0 to 1, from the left and from the top of the sky.
  x: number
  y: number
  kind: Kind
  // The path of the page it was hung from.
  from: string
}

type Place = Pick<Star, 'x' | 'y'>

// The sky is wider than it is high.
const RATIO = 1.7

// Two stars any closer would be one.
const CLOSEST = 0.011

export const gapOf = (a: Place, b: Place): number =>
  Math.hypot((a.x - b.x) * RATIO, a.y - b.y)

export const isTaken = (place: Place, stars: readonly Star[]): boolean =>
  stars.some((star) => gapOf(star, place) < CLOSEST)

// As many places from one side of the sky to the other: two characters in base 36.
const PLACES = 36 ** 2 - 1

const NAME =
  /^([0-9a-z]{6})\.([0-9a-z]{2})([0-9a-z]{2})\.([a-z]+)\.(~[0-9a-z~-]*)$/

const write = (value: number, length: number) =>
  value.toString(36).padStart(length, '0')

const read = (text: string) => Number.parseInt(text, 36)

const isKind = (kind: string): kind is Kind =>
  (KINDS as readonly string[]).includes(kind)

// A star is only its name: the list of the names is the whole sky, and sorting them sorts it by date.
export function nameStar({ hungAt, x, y, kind, from }: Omit<Star, 'name'>) {
  const place = [x, y].map((value) => write(Math.round(value * PLACES), 2))
  return `${write(hungAt, 6)}.${place.join('')}.${kind}.${from.replaceAll('/', '~')}`
}

export function readStar(name: string): Star | null {
  const [, hungAt, x, y, kind, from] = NAME.exec(name) ?? []
  if (!kind || !isKind(kind)) return null
  return {
    name,
    hungAt: read(hungAt!),
    x: read(x!) / PLACES,
    y: read(y!) / PLACES,
    kind,
    from: from!.replaceAll('~', '/'),
  }
}

export const readStars = (names: Iterable<string>): Star[] =>
  [...names].flatMap((name) => readStar(name) ?? [])
