import type { BlogPost, BlogPostDetail } from '@ntatoud/content'

import { DetailPage } from '@/components/detail-page'
import { MoreSection } from '@/components/more-section'
import { PixelIcon } from '@/components/pixel-icon'
import { SayHello } from '@/components/say-hello'
import { ButtonAnchor } from '@/components/ui/button-link'
import { HangFromHere } from '@/features/sky/hang-from-here'
import { formatDate, readingMinutes } from '@/lib/format'
import { inlineLink } from '@/lib/link-styles'

import { BlogCard } from './blog-card'

type BlogPostPageProps = {
  post: BlogPostDetail
  morePosts: readonly BlogPost[]
}

const DEFAULT_PROMPT =
  'If this post sparked a thought, a question or a disagreement, I would like to hear it.'

const languageNames = new Intl.DisplayNames('en', { type: 'language' })

export function BlogPostPage({ post, morePosts }: BlogPostPageProps) {
  return (
    <DetailPage
      slot="blog-post"
      skin="book"
      label={post.author}
      back={{ to: '/blog', label: 'Bookshelf' }}
      title={post.title}
      byline={<Byline post={post} />}
      description={post.description}
      tags={post.tags}
      linkTags
      html={post.html}
      scenes={post.scenes}
      footer={
        <>
          <SayHello
            title={
              post.externalUrl
                ? 'Read it? Tell me what you think'
                : 'What do you think?'
            }
            subject={`About "${post.title}"`}
          >
            <p>{post.prompt ?? DEFAULT_PROMPT}</p>
          </SayHello>
          <HangFromHere path={`/blog/${post.slug}`} />
          <MoreSection
            title="Keep reading"
            slot="more-posts"
            items={morePosts}
            render={(other) => <BlogCard key={other.slug} post={other} />}
          />
        </>
      }
    >
      {post.hero && (
        <img
          src={post.hero}
          alt=""
          width={post.heroDimensions?.width}
          height={post.heroDimensions?.height}
          fetchPriority="high"
          className="mt-8 max-h-80 w-full object-cover pixel-frame dark:brightness-90"
          data-slot="blog-post-hero"
        />
      )}
      {post.externalUrl && (
        <ButtonAnchor
          href={post.externalUrl}
          size="lg"
          className="mt-8"
          data-slot="blog-post-external"
        >
          Read it on {new URL(post.externalUrl).host.replace(/^www\./, '')}
          <PixelIcon name="external" />
        </ButtonAnchor>
      )}
    </DetailPage>
  )
}

function Byline({ post }: { post: BlogPostDetail }) {
  return (
    <p className="text-sm text-muted-foreground" data-slot="blog-post-byline">
      <span className="font-medium text-foreground">{post.author}</span> ·{' '}
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      {!post.externalUrl && <> · {readingMinutes(post.html)} min read</>}
      {post.translations?.map(({ lang, url }) => (
        <span key={lang}>
          {' '}
          ·{' '}
          <a href={url} hrefLang={lang} className={inlineLink}>
            Also in {languageNames.of(lang) ?? lang}
          </a>
        </span>
      ))}
    </p>
  )
}
