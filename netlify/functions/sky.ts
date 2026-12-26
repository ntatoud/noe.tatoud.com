import { lookUp } from '../../packages/sky/keeper.ts'
import { onNetlify } from '../../packages/sky/netlify.ts'

export default onNetlify(lookUp)

export const config = {
  path: '/api/sky',
  rateLimit: {
    windowLimit: 60,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
}
