import { stay } from '../../packages/sky/keeper.ts'
import { onNetlify } from '../../packages/sky/netlify.ts'

export default onNetlify(stay)

export const config = {
  path: '/api/sky/here',
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
}
