import { PixelIcon } from '@/components/pixel-icon'
import { COAT } from '@/game/dog'
import { pixelPath } from '@/lib/pixel-path'

const LINES = [
  'Waking the chihuahua…',
  'Switching the stars on…',
  'Dusting the bookshelf…',
  'Looking for the remote…',
  'Bribing the chihuahua…',
  'Counting the pixels twice…',
  'Untangling the cables…',
  'Telling the duck to act natural…',
]

const STARS = 8

const PAINTS: Record<string, number> = {
  l: COAT.light,
  s: COAT.silver,
  d: COAT.slate,
  k: COAT.black,
  t: COAT.tan,
  w: COAT.white,
  p: COAT.ear,
  y: 0xf6c945,
}

const BODY = `
...............dd.......dd
...............dpd.....dpd
...............dppd...dppd
..ll...........dppdsssdppd
.lssl...........dssswsssd.
lssdl..........sddsswssssl
lsdd...........dkkdswskksl
lsdd...........dkwdwwwkwsl
.lssl..........dkkwwwwkksl
..lssl.........sttwwkkwttl
...lsssssssssslylttwwwtl..
....sskkssssdslyyyylwwl...
....skkkkssddkslyyywww....
....sskkkssskkksllwwww....
....lssksssssksssswwww....
....llsssllssssllwwww.....`

const TROT = [
  `
....sss........sss.ss.....
...sst..........st..tt....
...tt............t...tt...`,
  `
.....sss......sss.........
......st......ts..........
......tt.....tt...........`,
]

function Drawing({ drawing, top = 0 }: { drawing: string; top?: number }) {
  return Object.entries(PAINTS).map(([character, color]) => (
    <path
      key={character}
      d={pixelPath(drawing, character)}
      fill={`#${color.toString(16)}`}
      transform={`translate(0 ${top})`}
    />
  ))
}

// Stands where the room will appear, never over the text of the page.
export function Loader() {
  return (
    <div className="loader" data-slot="loader" aria-hidden data-nosnippet>
      <div className="loader-track">
        <svg
          viewBox="0 0 26 19"
          shapeRendering="crispEdges"
          className="loader-dog"
        >
          <Drawing drawing={BODY} />
          {TROT.map((legs) => (
            <g key={legs} className="loader-legs">
              <Drawing drawing={legs} top={16} />
            </g>
          ))}
        </svg>
        <div className="loader-stars">
          {Array.from({ length: STARS }, (_, index) => (
            <PixelIcon key={index} name="star" className="size-3" />
          ))}
        </div>
      </div>
      <p className="loader-lines">
        {LINES.map((line, index) => (
          <span key={line} data-line hidden={index > 0}>
            {line}
          </span>
        ))}
      </p>
    </div>
  )
}
