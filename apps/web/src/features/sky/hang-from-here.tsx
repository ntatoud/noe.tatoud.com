import { readStars } from '@ntatoud/sky/star'
import { Link } from '@tanstack/react-router'

import { stars } from 'virtual:sky'

import { inlineLink } from '@/lib/link-styles'

import { StarIcon, StarSprite } from './star-icon'

const countFrom = (path: string) =>
  readStars(stars).filter(({ from }) => from === path).length

const countWords = (count: number) => {
  if (count === 0) return null
  return `${count === 1 ? 'A visitor has' : `${count} visitors have`} hung a star from this page. `
}

// A star remembers the page its visitor came from: this one, for whoever goes there now.
export function HangFromHere({ path }: { path: string }) {
  const count = countFrom(path)
  return (
    <div className="needs-room" data-slot="hang-from-here">
      <StarSprite />
      <p className="flex items-center gap-4">
        <StarIcon kind="compass" />
        <span className="text-pretty">
          {countWords(count)}
          <Link to="/sky" className={inlineLink}>
            {count > 0 ? 'Hang yours' : 'Hang a star from this page'}
          </Link>
        </span>
      </p>
    </div>
  )
}
