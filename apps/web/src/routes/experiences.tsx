import { createFileRoute } from '@tanstack/react-router'

import { experiences } from 'virtual:content'

import { ExperiencesPage } from '@/features/experiences/experiences-page'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/experiences')({
  component: ExperiencesPageRoute,
  head: () => pageHead(STATIC_PAGES.experiences.path),
})

function ExperiencesPageRoute() {
  return <ExperiencesPage experiences={experiences} />
}
