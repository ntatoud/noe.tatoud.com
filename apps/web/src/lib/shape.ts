// The three layouts of the page. The same two queries are in styles/room.css; change both.
const side = matchMedia('(height < 28rem)')
const tall = matchMedia('(width < 48rem) and (height >= 28rem)')

export type Shape = 'tall' | 'side' | 'wide'

// A phone upright, a phone on its side, or anything larger.
export const shapeOf = (): Shape =>
  side.matches ? 'side' : tall.matches ? 'tall' : 'wide'
