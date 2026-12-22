import { sitePages } from '@ntatoud/content/inventory'
import type { SitePage } from '@ntatoud/content/inventory'

import { contentInventory } from 'virtual:content'

import { socialLinks } from '@/layout/site-config'
import { AUTHOR, SITE_NAME, SITE_URL, STATIC_PAGES } from '@/lib/site'

const PAGES_BY_PATH = new Map(
  sitePages(contentInventory, STATIC_PAGES).map((page) => [page.path, page]),
)

const PERSON = {
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: AUTHOR,
  url: SITE_URL,
  jobTitle: 'Software engineer',
  sameAs: socialLinks
    .map((link) => link.href)
    .filter((href) => href.startsWith('https:')),
}

const website = () => ({
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  description: STATIC_PAGES.home.description,
  inLanguage: 'en',
  publisher: { '@id': PERSON['@id'] },
})

const article = ({ title, description, path, ogImage, lastmod }: SitePage) => ({
  '@type': 'BlogPosting',
  headline: title,
  description,
  url: SITE_URL + path,
  mainEntityOfPage: SITE_URL + path,
  image: SITE_URL + ogImage,
  datePublished: lastmod,
  inLanguage: 'en',
  author: PERSON,
})

const breadcrumbs = (parent: SitePage, page: SitePage) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [PAGES_BY_PATH.get('/')!, parent, page].map(
    ({ title, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: path === '/' ? 'Home' : title.replace(` | ${AUTHOR}`, ''),
      item: SITE_URL + path,
    }),
  ),
})

// An unknown path throws, so an undeclared route fails the prerender (ADR-0011).
export const pageHead = (pathname: string) => {
  const page = PAGES_BY_PATH.get(pathname.replace(/(.)\/+$/, '$1'))
  if (!page) {
    throw new Error(`[page head] ${pathname} is not in the Page Inventory`)
  }

  const { path, title, description, ogImage, kind } = page
  const url = SITE_URL + path
  // Only documents have a parent page: `/blog/x` sits under `/blog`.
  const parent = PAGES_BY_PATH.get(path.slice(0, path.lastIndexOf('/')))
  const isPost = parent !== undefined && kind === 'blog'

  const graph = [
    ...(path === '/' ? [PERSON, website()] : []),
    ...(isPost ? [article(page)] : []),
    ...(parent ? [breadcrumbs(parent, page)] : []),
  ]

  return {
    links: [{ rel: 'canonical', href: url }],
    meta: [
      { title: title.includes(AUTHOR) ? title : `${title} | ${AUTHOR}` },
      { name: 'description', content: description },
      // A draft keeps a reachable page but stays out of search results.
      ...(page.published ? [] : [{ name: 'robots', content: 'noindex' }]),
      { property: 'og:type', content: isPost ? 'article' : 'website' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: SITE_URL + ogImage },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      // X reads every other card field from the `og:` tags.
      { name: 'twitter:card', content: 'summary_large_image' },
      ...(isPost
        ? [
            { property: 'article:published_time', content: page.lastmod },
            { property: 'article:author', content: SITE_URL },
          ]
        : []),
      ...(graph.length > 0
        ? [
            {
              'script:ld+json': {
                '@context': 'https://schema.org',
                '@graph': graph,
              },
            },
          ]
        : []),
    ],
  }
}
