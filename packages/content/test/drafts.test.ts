import { Collections, CollectionsLive } from '@ntatoud/effect-collections'

import { expect, layer } from '@effect/vitest'
import { Effect } from 'effect'

import { blog } from '../catalog/blog.ts'

// The content on disk may hold no draft, so one is made from a real post.
layer(CollectionsLive)('drafts', (it) => {
  const withDraft = Effect.gen(function* () {
    const collections = yield* Collections
    const documents = yield* collections.getAll(blog.collection)
    const [first] = documents
    expect(first).toBeDefined()
    const draft = {
      ...first!,
      slug: 'a-draft',
      data: { ...first!.data, slug: 'a-draft', published: false },
    }
    return { documents: [...documents, draft], draft }
  })

  it.effect('the build lists only published documents', () =>
    Effect.gen(function* () {
      const { documents, draft } = yield* withDraft
      const snapshot = blog.snapshot(documents)
      const published = documents.filter(({ data }) => data.published)

      expect(snapshot.listing).not.toContain(draft.data)
      expect(snapshot.listing.length).toBe(published.length)
    }),
  )

  it.effect('dev lists drafts too', () =>
    Effect.gen(function* () {
      const { documents, draft } = yield* withDraft
      const snapshot = blog.snapshot(documents, { drafts: true })

      expect(snapshot.listing).toContain(draft.data)
      expect(snapshot.listing.length).toBe(documents.length)
    }),
  )

  it.effect('a draft keeps its page and stays unpublished either way', () =>
    Effect.gen(function* () {
      const { documents } = yield* withDraft

      for (const drafts of [false, true]) {
        const page = blog
          .snapshot(documents, { drafts })
          .detail!.documents.find((document) => document.slug === 'a-draft')
        expect(page?.published).toBe(false)
      }
    }),
  )
})
