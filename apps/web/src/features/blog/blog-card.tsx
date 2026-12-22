import type { BlogPost } from '@ntatoud/content'

import {
  CardDescription,
  CardTags,
  CardTitle,
  ContentCard,
} from '@/components/content-card'
import { formatMonthYear } from '@/lib/format'

type BlogCardProps = {
  post: BlogPost
  // The first one of a list: its picture is on screen from the start.
  first?: boolean
}

export function BlogCard({ post, first = false }: BlogCardProps) {
  const external = post.externalUrl !== null

  return (
    <ContentCard
      slot="blog-card"
      link={
        post.externalUrl !== null
          ? {
              external: true,
              href: post.externalUrl,
              path: `/blog/${post.slug}`,
            }
          : { to: '/blog/$slug', slug: post.slug }
      }
      tags={post.tags}
      media={
        post.hero && (
          <img
            src={post.hero}
            alt=""
            width={post.heroDimensions?.width}
            height={post.heroDimensions?.height}
            {...(first
              ? { fetchPriority: 'high' }
              : { loading: 'lazy', decoding: 'async' })}
            className="h-28 w-full object-cover dark:brightness-90"
          />
        )
      }
    >
      <time
        dateTime={post.date}
        className="text-xs text-muted-foreground tabular-nums"
      >
        {formatMonthYear(post.date)}
      </time>
      <CardTitle external={external}>{post.title}</CardTitle>
      <CardDescription>{post.description}</CardDescription>
      <CardTags tags={post.tags} />
    </ContentCard>
  )
}
