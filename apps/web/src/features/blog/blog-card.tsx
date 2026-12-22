import type { BlogPost } from '@ntatoud/content'

import Image02Icon from '@hugeicons/core-free-icons/Image02Icon'
import { HugeiconsIcon } from '@hugeicons/react'

import {
  CardDescription,
  CardTags,
  CardTitle,
  ContentCard,
} from '@/components/content-card'
import { formatMonthYear } from '@/lib/format'
import { cn } from '@/lib/utils'

type BlogCardProps = {
  post: BlogPost
  featured?: boolean
}

export function BlogCard({ post, featured = false }: BlogCardProps) {
  const external = post.externalUrl !== null

  return (
    <ContentCard
      slot="blog-card"
      link={
        post.externalUrl !== null
          ? { external: true, href: post.externalUrl }
          : { to: '/blog/$slug', slug: post.slug }
      }
      featured={featured}
      tags={post.tags}
      media={
        <div
          className={cn(
            'aspect-video w-full shrink-0 overflow-hidden bg-muted',
            featured && 'md:aspect-auto md:min-h-80 md:w-3/5',
          )}
        >
          {post.hero ? (
            <img
              src={post.hero}
              alt=""
              width={post.heroDimensions?.width}
              height={post.heroDimensions?.height}
              {...(featured
                ? { fetchPriority: 'high' }
                : { loading: 'lazy', decoding: 'async' })}
              className="size-full object-cover dark:brightness-90"
            />
          ) : (
            <div
              className="flex size-full items-center justify-center"
              aria-hidden="true"
            >
              <HugeiconsIcon
                icon={Image02Icon}
                size={28}
                className="text-muted-foreground/30"
              />
            </div>
          )}
        </div>
      }
    >
      <div className="flex items-center gap-2">
        {featured && (
          <span className="text-xs font-medium text-primary">Latest</span>
        )}
        <time
          dateTime={post.date}
          className="text-xs text-muted-foreground tabular-nums"
        >
          {formatMonthYear(post.date)}
        </time>
      </div>
      <CardTitle
        external={external}
        className={cn(featured && 'text-2xl sm:text-3xl')}
      >
        {post.title}
      </CardTitle>
      <CardDescription
        className={cn(featured && 'text-base md:line-clamp-4 md:min-h-0')}
      >
        {post.description}
      </CardDescription>
      <CardTags tags={post.tags} />
    </ContentCard>
  )
}
