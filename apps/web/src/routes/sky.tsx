import { createFileRoute } from '@tanstack/react-router'

import { pageHead } from '@/features/seo/page-head'
import { SkyPage } from '@/features/sky/sky-page'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/sky')({
  component: SkyPage,
  head: () => pageHead(STATIC_PAGES.sky.path),
})
