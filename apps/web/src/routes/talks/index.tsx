import { createFileRoute } from '@tanstack/react-router'

import { talks } from 'virtual:content'

import { pageHead } from '@/features/seo/page-head'
import { TalksPage } from '@/features/talks/talks-page'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/talks/')({
  component: TalksPageRoute,
  head: () => pageHead(STATIC_PAGES.talks.path),
})

function TalksPageRoute() {
  return <TalksPage talks={talks} />
}
