// The pixels of one character in a drawing made of text, with a rectangle for each horizontal run.
export const pixelPath = (drawing: string, character = '#') =>
  drawing
    .trim()
    .split('\n')
    .flatMap((row, y) =>
      [...row.matchAll(new RegExp(`${character}+`, 'g'))].map(
        ({ index, 0: run }) => `M${index} ${y}h${run.length}v1h-${run.length}z`,
      ),
    )
    .join('')
