import { TanStackDevtools } from '@tanstack/react-devtools'
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'

import dmSansLatin from '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2?url'
import youngSerifLatin from '@fontsource/young-serif/files/young-serif-latin-400-normal.woff2?url'
import { Preferences } from '@ui-sdk/react/preferences'

import { ErrorPage } from '@/components/error/error-page'
import { NotFound } from '@/components/error/not-found'
import { BASE_META_TAGS } from '@/features/og/metadata'
import { Footer } from '@/layout/footer'
import { Header } from '@/layout/header'
import { colorScheme } from '@/lib/color-scheme'
import { HEAD_SCRIPT } from '@/lib/head-script'
import { FEEDS, FEED_TITLE } from '@/lib/site'

import appCss from '@/styles/index.css?url'

export const Route = createRootRoute({
  notFoundComponent: NotFound,
  errorComponent: ErrorPage,

  head: () => ({
    meta: BASE_META_TAGS,
    links: [
      { rel: 'stylesheet', href: appCss },
      {
        rel: 'preload',
        href: dmSansLatin,
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'preload',
        href: youngSerifLatin,
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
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
    <html lang="en" data-color-scheme="system" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: HEAD_SCRIPT,
          }}
        />
        <HeadContent />
      </head>
      <body className="flex min-h-full flex-col">
        <Preferences preferences={[colorScheme]} />
        <a
          href="#main"
          className="sr-only rounded-lg border border-ring bg-background px-4 py-2 text-foreground outline-none ring-ring focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:ring-3"
        >
          Skip to content
        </a>
        <Header />
        {children}
        <Footer />
        {import.meta.env.DEV && (
          <TanStackDevtools
            plugins={[
              {
                name: 'TanStack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        )}
        <Scripts />
      </body>
    </html>
  )
}
