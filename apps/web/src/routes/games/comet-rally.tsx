import { createFileRoute } from '@tanstack/react-router'

import { CometRallyPage } from '@/features/games/comet-rally-page'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/games/comet-rally')({
  component: CometRallyPage,
  head: () => pageHead(STATIC_PAGES.cometRally.path),
})
