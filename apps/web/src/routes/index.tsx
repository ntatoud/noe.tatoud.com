import { createFileRoute } from '@tanstack/react-router'

import { blogPosts, experiences, projects, talks } from 'virtual:content'

import { HomePage } from '@/features/home/home-page'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/')({
  component: HomePageRoute,
  head: () => pageHead(STATIC_PAGES.home.path),
})

function HomePageRoute() {
  return (
    <HomePage
      posts={blogPosts}
      projects={projects}
      talks={talks}
      experiences={experiences}
    />
  )
}
