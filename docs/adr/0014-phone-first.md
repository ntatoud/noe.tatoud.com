# ADR-0014: The phone is the reference layout of the room

Amends ADR-0013. On a phone the visitor stands inside the room instead of looking at it from outside, and a page is a sheet of paper that slides over the room instead of being laid on its object.

## Why

- **A doll's house does not fit a phone.** Seen whole, the room took a third of an upright screen, under eight labels of 28 px that hid each other and the furniture.
- **An object that carries the page hides itself.** On a television as wide as the phone, only the text was left: nothing told a visitor of `/talks` that there is a room.

## Shape

- **Three layouts**, told apart by two media queries: `tall` (a phone upright), `side` (a phone on its side) and `wide`. They exist twice, in `styles/room.css` and `lib/shape.ts`.
- **Stops.** On a phone the home page is a walk between five camera positions along the walls (`game/walk.ts`). A swipe, the arrow keys, two buttons and the focus of a Sign all move along it, so no gesture is the only way. Going back from a page leads to the stop in front of its Station. On a large screen the room is still seen whole, and turned with the mouse.
- **Signs are laid out, not only projected.** `game/signs.ts` gives each Sign the first free place around its anchor, for the view the camera is going to. One without a place is not drawn, but stays in the accessibility tree, and focusing it walks to where it fits.
- **Paper.** Upright, the whole `.panel` scrolls and its top is a hole over the room; on its side, it stands next to the object. Only a Cartridge still fills the television, since it is played on it.
- **A room nobody sees is not drawn.** Once the paper has covered it, the animation loop stops. On a large screen, the picture around an open document is still.
- **Tilting the phone looks around.** Browsers that ask for permission only do so during a tap, so it starts from a button of the toolbar. Reduced motion switches it off.

## Consequences

- A new Station needs a stop that shows its Sign, on ten phone sizes. `pnpm --filter @ntatoud/web check:room` measures it on a build, with the weight of the home page and the drawings made under a post. It runs in CI in the Chrome of the runner, through `playwright-core`.
- A swipe walks, so a finger no longer turns the room freely on a phone: a vertical drag still tilts the view, and two fingers still zoom.
