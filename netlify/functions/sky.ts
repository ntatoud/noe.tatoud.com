import { lookUp } from '@ntatoud/sky/keeper'
import { onNetlify } from '@ntatoud/sky/netlify'

export default onNetlify(lookUp)

export const config = {
  path: '/api/sky',
  rateLimit: {
    windowLimit: 60,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
}
