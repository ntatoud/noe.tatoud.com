import { sitePages } from '@ntatoud/content/inventory'
import { readContentPages } from '@ntatoud/content/pages'
import { content } from '@ntatoud/content/vite'
import { contentMarkdown } from '@ntatoud/content/vite-markdown'
import { sky } from '@ntatoud/sky/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import tailwindcss from '@tailwindcss/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

import { ogImages } from './plugins/og-images.ts'
import {
  FEEDS,
  FILE_ROUTES,
  SITEMAP_PATH,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  STATIC_PAGES,
} from './src/lib/site.ts'

// Components only run on the server (ADR-0012), so there is nothing to hot-swap in the browser.
const reloadOnServerChange = (): Plugin => ({
  name: 'reload-on-server-change',
  hotUpdate({ modules, server }) {
    if (this.environment.name === 'ssr' && modules.length > 0) {
      server.environments.client.hot.send({ type: 'full-reload' })
    }
  },
})

export default defineConfig(async () => {
  const pages = sitePages(await readContentPages(), STATIC_PAGES)

  return {
    resolve: {
      tsconfigPaths: true,
    },
    // Prerender fetches the preview server at localhost, which can resolve to a dead interface on Netlify (TanStack/router#6275).
    preview: {
      host: '127.0.0.1',
    },
    build: {
      // Never as a data URI: the HTML would repeat a preview for every timeline link that opens it.
      assetsInlineLimit: (file: string) =>
        file.endsWith('.avif') ? false : undefined,
    },
    plugins: [
      reloadOnServerChange(),
      content(),
      sky({ origin: process.env.SKY_ORIGIN ?? SITE_URL }),
      contentMarkdown({
        site: { url: SITE_URL, name: SITE_NAME, description: SITE_DESCRIPTION },
        pages: STATIC_PAGES,
        optionalLinks: [
          { title: 'Sitemap', path: SITEMAP_PATH },
          { title: 'RSS feed', path: FEEDS.rss.path },
        ],
      }),
      ogImages({ pages }),
      tailwindcss(),
      // Every page is listed (ADR-0011); crawling only makes a broken internal link fail the build.
      tanstackStart({
        // One round trip less before the first paint.
        server: { build: { inlineCss: true } },
        pages: [
          ...pages.map(({ path }) => ({ path })),
          ...FILE_ROUTES.map((path) => ({ path })),
          { path: '/404', prerender: { outputPath: '/404.html' } },
        ],
        prerender: {
          enabled: true,
          // `/blog.html`, not `/blog/index.html`: Netlify serves the first at `/blog`, and redirects to a slash for the second.
          autoSubfolderIndex: false,
          autoStaticPathsDiscovery: false,
          crawlLinks: true,
          filter: ({ path }) => !path.includes('?'),
        },
      }),
      // TanStack Start's dev client refuses to load without its refresh runtime.
      viteReact(),
    ],
  }
})
