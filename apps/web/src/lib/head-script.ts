// Runs before first paint: applies the saved theme, lays the page out as a game when the browser can draw it, and hides the blog list until client.ts has filtered it by tag.
export const HEAD_SCRIPT = `
const { dataset } = document.documentElement
try { dataset.colorScheme = localStorage.getItem('theme') ?? 'system' } catch {}
if (window.WebGL2RenderingContext) dataset.game = 'on'
if (location.pathname.startsWith('/blog') && location.search.includes('tag=')) dataset.filtering = ''
`
