# ADR-0012: React renders the site, and never runs in the browser

Pages are rendered by React during the build and shipped as plain HTML. Nothing hydrates. The browser gets one hand-written module, `apps/web/src/client.ts`, for the few things that need a script.

## Why

Every page is a prerendered file (ADR-0011), yet each one also downloaded React, TanStack Router and UI SDK to rebuild the HTML it already had. That was 562 KB of JavaScript in the entry chunk alone (about 180 KB compressed) to run a theme toggle, three tooltips, a hover card, a copy button and a tag filter. The measurements before and after are in [`docs/benchmarks/2026-12-22-static-html.md`](../benchmarks/2026-12-22-static-html.md).

## Shape

- **`src/server.tsx`** is TanStack Start's server entry. It renders with `renderToStaticMarkup`, so no hydration payload is written. `<Scripts>` is not used either: it serializes the router state. The root route emits the client entry's tag itself.
- **`src/client.ts`** is TanStack Start's client entry. It imports `virtual:content` and the stylesheet for their side effect only: that is what makes the client build emit the content images and the fonts. The data itself is tree-shaken away.
- **Markup carries the states, the script flips an attribute.** The theme button contains both icons and both labels, and CSS shows the right one. Buttons name their behavior with `data-action`.
- **Navigation swaps the page.** `client.ts` fetches a page when the pointer or the focus reaches its link, and on click replaces the `<main>`, the title and the canonical link (the `<body>` before ADR-0013). It relies on the Navigation API, which keeps history, focus and the address right. Speculation rules did the same job in Chrome and Edge only: elsewhere every click was a full page load, about 70 ms slower than the client-side router they had. Browsers without the Navigation API still get a full page load.
- **CSS is inlined** in each page (`inlineCss`), which saves the one request that blocked the first paint.
- **Pages are `blog.html`, not `blog/index.html`.** Netlify redirects `/blog` to `/blog/` for the second form, so every canonical URL, sitemap entry and internal link used to cost a 301.

## Consequences

- **Hooks do nothing.** `useState`, `useEffect` and `onClick` render once and are never called again. A new behavior goes into `client.ts`.
- **UI SDK is removed**, along with the TanStack devtools. Its `NavigationMenu`, `Tooltip`, `HoverCard` and `Preferences` need React in the browser. The saved theme keeps the same `localStorage` key and values.
- **Dev reloads the page** on a component change instead of hot-swapping it (`reloadOnServerChange` in the Vite config). `@vitejs/plugin-react` stays because TanStack Start's dev client requires its refresh runtime.
- **The nav chip no longer slides** from one link to the next.
- **A navigation does not run `client.ts` again.** What a page needs on arrival goes into `setUpPage`, which runs after each swap. Click handlers are delegated to `document` and need nothing.
- **The stylesheet is imported twice**, by `client.ts` for the build and by the root route for the dev server, which otherwise sends pages without styles.
- **A filtered blog list keeps its first card large** when that post matches the tag.

## Escape hatch

A feature that needs real client state can be an island: give it its own module, imported dynamically from `client.ts`, that calls `createRoot` on one element. Only the page that has that element pays for React.
