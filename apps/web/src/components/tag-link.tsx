import { Link } from '@tanstack/react-router'

import { Badge } from '@/components/ui/badge'

// client.ts sets `aria-current` on the tag the blog is filtered by.
export function TagLink({ tag }: { tag: string }) {
  return (
    <Link
      to="/blog"
      search={{ tag }}
      className="group/tag inline-flex min-h-6 items-center outline-none"
    >
      <Badge variant="link">{tag}</Badge>
    </Link>
  )
}
