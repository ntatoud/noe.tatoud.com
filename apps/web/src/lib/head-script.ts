import { CALENDAR, SEASON_KEY, SEASON_LABELS } from './season'

const CHOSEN_SEASON = `
try {
  const chosen = localStorage.getItem('${SEASON_KEY}')
  if (${JSON.stringify(Object.keys(SEASON_LABELS))}.includes(chosen)) dataset.season = chosen
} catch {}
`

// Runs before first paint: applies the saved theme and the season, lays the page out as a game when the browser can draw it, and hides the blog list until client.ts has filtered it by tag.
export const HEAD_SCRIPT = `
const { dataset } = document.documentElement
try { dataset.colorScheme = localStorage.getItem('theme') ?? 'system' } catch {}
const now = new Date()
const today = (now.getMonth() + 1) * 100 + now.getDate()
dataset.season = ${JSON.stringify(CALENDAR)}.findLast(([first]) => first <= today)[1]
${import.meta.env.DEV ? CHOSEN_SEASON : ''}
if (window.WebGL2RenderingContext) dataset.game = 'on'
if (location.pathname.startsWith('/blog') && location.search.includes('tag=')) dataset.filtering = ''
`
