// Runs before first paint: applies the saved theme, and hides the blog list until client.ts has filtered it by tag.
export const HEAD_SCRIPT = `
const { dataset } = document.documentElement
try { dataset.colorScheme = localStorage.getItem('theme') ?? 'system' } catch {}
if (location.pathname.startsWith('/blog') && location.search.includes('tag=')) dataset.filtering = ''
`
