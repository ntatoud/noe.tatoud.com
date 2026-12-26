const KEY = 'room'

type Memory = {
  // The names of the stars hung from here, by the visitor and by an agent of theirs.
  star?: string
  agentStar?: string
  // The dog has met this visitor.
  hasMet?: boolean
  // A post left on the way, and how much of it is read, from 0 to 1.
  reading?: { path: string; share: number }
}

// Kept by the browser of the visitor, and never sent anywhere.
export function recall(): Memory {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Memory
  } catch {
    return {}
  }
}

export function remember(news: Memory) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...recall(), ...news }))
  } catch {}
}

// Answers whether this visit has just begun, once only: a reload is still the same visit.
export function isJustIn() {
  try {
    const isKnown = sessionStorage.getItem(KEY) !== null
    sessionStorage.setItem(KEY, 'in')
    return !isKnown
  } catch {
    return false
  }
}
