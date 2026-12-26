import { HeadContent, createRootRoute, useRouter } from '@tanstack/react-router'

import dmSansLatin from '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2?url'
import pixelifyLatin from '@fontsource-variable/pixelify-sans/files/pixelify-sans-latin-wght-normal.woff2?url'

import { ErrorPage } from '@/components/error/error-page'
import { NotFound } from '@/components/error/not-found'
import { Header } from '@/layout/header'
import { Loader } from '@/layout/loader'
import { SeasonPicker } from '@/layout/season-picker'
import { HEAD_SCRIPT } from '@/lib/head-script'
import { FEEDS, FEED_TITLE } from '@/lib/site'

// Also in client.ts, for the build. This one lets the dev server send the styles with the page.
import '@/styles/index.css'

export const Route = createRootRoute({
  notFoundComponent: NotFound,
  errorComponent: ErrorPage,

  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, viewport-fit=cover',
      },
      { name: 'robots', content: 'index, follow, max-image-preview:large' },
    ],
    links: [
      ...[dmSansLatin, pixelifyLatin].map((href) => ({
        rel: 'preload',
        href,
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous' as const,
      })),
      { rel: 'icon', type: 'image/png', href: '/favicon.png' },
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      ...Object.values(FEEDS).map((feed) => ({
        rel: 'alternate',
        type: feed.type,
        title: `${FEED_TITLE} (${feed.label})`,
        href: feed.path,
      })),
    ],
  }),

  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-color-scheme="system">
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEAD_SCRIPT }} />
        <script src="/phone-check.js" />
        <HeadContent />
        <ClientScript />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {/* Drawn by src/game; everything it shows is also in the markup. */}
        <canvas className="room" data-slot="room" aria-hidden />
        <Loader />
        <Header />
        {import.meta.env.DEV && <SeasonPicker />}
        {children}
        <span aria-hidden hidden className="room-tip" data-slot="room-tip" />
      </body>
    </html>
  )
}

// Not `<Scripts>`: it also serializes the router state, for a hydration that never happens (ADR-0012).
function ClientScript() {
  const scripts = useRouter().ssr?.manifest?.routes.__root__?.scripts ?? []
  return scripts.map(({ attrs, children }) => (
    <script
      key={attrs?.src ?? children}
      {...attrs}
      async={false}
      dangerouslySetInnerHTML={children ? { __html: children } : undefined}
    />
  ))
}
