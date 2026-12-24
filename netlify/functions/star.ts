import { hang } from '@ntatoud/sky/keeper'
import { onNetlify } from '@ntatoud/sky/netlify'

export default onNetlify(hang)

export const config = {
  path: '/api/sky/star',
  // One star is all a visitor needs; a few more for those who share an address.
  rateLimit: {
    windowLimit: 6,
    windowSize: 180,
    aggregateBy: ['ip', 'domain'],
  },
}
