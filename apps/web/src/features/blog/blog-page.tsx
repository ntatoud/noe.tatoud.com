import type { BlogPost } from '@ntatoud/content'
import { Link } from '@tanstack/react-router'

import { ListingPage } from '@/components/listing-page'
import { TagLink } from '@/components/tag-link'
import { inlineLink } from '@/lib/link-styles'

import { BlogCard } from './blog-card'

type BlogPageProps = {
  posts: readonly BlogPost[]
}

// `?tag=` is filtered in the browser by client.ts, which swaps the two intros and hides cards.
export function BlogPage({ posts }: BlogPageProps) {
  const startHere = posts.find((post) => post.startHere) ?? posts[0]
  const allTags = [...new Set(posts.flatMap((post) => post.tags ?? []))].sort(
    (a, b) => a.localeCompare(b),
  )

  return (
    <ListingPage
      slot="blog-page"
      title="Blog"
      subtitle="What I learn while building for the web: frontend, tooling, AI and the craft around it."
      listTitle="All posts"
      intro={
        <div className="mt-4 flex flex-col gap-4" data-slot="blog-intro">
          {startHere && (
            <p className="text-muted-foreground" data-intro="all">
              New here? Start with{' '}
              <Link
                to="/blog/$slug"
                params={{ slug: startHere.slug }}
                className={inlineLink}
              >
                {startHere.title}
              </Link>
              .
            </p>
          )}
          <p className="text-muted-foreground" data-intro="filtered" hidden>
            <span data-filter-label />{' '}
            <span className="text-foreground" data-filter-tag />.{' '}
            <Link to="/blog" className={inlineLink}>
              Show all posts
            </Link>
          </p>
          <nav aria-label="Tags">
            <ul className="flex flex-wrap gap-1.5">
              {allTags.map((name) => (
                <li key={name}>
                  <TagLink tag={name} />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      }
      columns={2}
    >
      {posts.map((post, index) => (
        <BlogCard key={post.slug} post={post} featured={index === 0} />
      ))}
    </ListingPage>
  )
}
