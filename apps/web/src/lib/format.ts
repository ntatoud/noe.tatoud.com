// The site is only rendered at build time, so the build day is its "today".
export const BUILD_DATE = new Date().toISOString().slice(0, 10)

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

export function formatDate(date: string): string {
  return dateFormatter.format(new Date(date))
}

const monthYearFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export function formatMonthYear(date: string): string {
  return monthYearFormatter.format(new Date(date))
}

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  timeZone: 'UTC',
})

export function formatMonthRange(start: string, end: string): [string, string] {
  const sameYear =
    new Date(start).getUTCFullYear() === new Date(end).getUTCFullYear()
  return [
    sameYear ? monthFormatter.format(new Date(start)) : formatMonthYear(start),
    formatMonthYear(end),
  ]
}

export function initials(text: string): string {
  const words = text.match(/\p{L}+/gu) ?? []
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

const WORDS_PER_MINUTE = 230

export function readingMinutes(html: string): number {
  const words = html
    .replace(/<pre[\s\S]*?<\/pre>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}
