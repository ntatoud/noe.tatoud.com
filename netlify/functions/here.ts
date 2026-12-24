import { stay } from '@ntatoud/sky/keeper'
import { onNetlify } from '@ntatoud/sky/netlify'

export default onNetlify(stay)

export const config = {
  path: '/api/sky/here',
  rateLimit: {
    windowLimit: 20,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
}
