import { createFileRoute } from '@tanstack/react-router'

import { GamesPage } from '@/features/games/games-page'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/games/')({
  component: GamesPage,
  head: () => pageHead(STATIC_PAGES.games.path),
})
