import { getDeployStore, getStore } from '@netlify/blobs'

import type { Store } from './keeper.ts'

type Context = { deploy: { context: string } }

// Only the published site writes in the real sky: a preview has its own, which goes away with it.
const openStore = ({ deploy }: Context) =>
  deploy.context === 'production'
    ? getStore({ name: 'sky', consistency: 'strong' })
    : getDeployStore({ name: 'sky', consistency: 'strong' })

function storeOf(context: Context): Store {
  const blobs = openStore(context)
  return {
    async list(prefix) {
      const { blobs: found } = await blobs.list({ prefix })
      return found.map(({ key }) => key)
    },
    // The name says it all, so there is nothing to write in it.
    async add(name) {
      await blobs.set(name, '1', { onlyIfNew: true })
    },
    drop: (name) => blobs.delete(name),
  }
}

type Answer = (
  request: Request,
  around: {
    store: Store
    now: number
    isPage: (path: string) => Promise<boolean>
  },
) => Promise<Response>

// Makes a Netlify Function out of what `keeper.ts` answers.
export const onNetlify =
  (answer: Answer) =>
  (request: Request, context: Context): Promise<Response> =>
    answer(request, {
      store: storeOf(context),
      now: Date.now() / 1000,
      isPage: async (path) => {
        const page = await fetch(new URL(path, request.url), { method: 'HEAD' })
        return page.ok
      },
    })
