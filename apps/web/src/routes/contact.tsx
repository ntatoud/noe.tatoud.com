import { createFileRoute } from '@tanstack/react-router'

import { ContactPage } from '@/features/contact/contact-page'
import { pageHead } from '@/features/seo/page-head'
import { STATIC_PAGES } from '@/lib/site'

export const Route = createFileRoute('/contact')({
  component: ContactPage,
  head: () => pageHead(STATIC_PAGES.contact.path),
})
