import { createFileRoute } from '@tanstack/react-router'

import { blogPosts } from 'virtual:content'

import { BlogPage } from '@/features/blog/blog-page'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/blog/')({
  component: BlogPageRoute,
  // Types the tag links; only the browser reads the value (client.ts).
  validateSearch: (search: Record<string, unknown>): { tag?: string } =>
    typeof search.tag === 'string' ? { tag: search.tag } : {},
  head: () => pageHead(STATIC_PAGES.blog.path),
})

function BlogPageRoute() {
  return <BlogPage posts={blogPosts} />
}
