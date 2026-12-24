# ADR-0013: The site is a 3D room, drawn without a library

Every page is a place in one pixel-art room. Opening a page moves the camera to its Station and shows its text in a Panel, on the object itself when it has a screen or pages. The room is drawn by `apps/web/src/game/`, a small WebGL 2 renderer written for it.

## Why not three.js

- **Size.** The whole browser script, room included, is about 75 KB (30 KB compressed). three.js alone is several times that, on a site that had just removed React from the browser (ADR-0012).
- **The look is the work.** Flat texels, dithered light bands and one-pixel outlines need custom shaders and a custom light pass either way. What a library would add, loaders, materials and a scene graph, is unused here.

## Shape

- **The markup stays the page.** The canvas is `aria-hidden` and sits behind the prerendered HTML. Without WebGL 2 or JavaScript, `data-game` is not set and the same markup is an ordinary document. Search engines and the markdown twins (ADR-0009) see no difference.
- **Models are code.** Furniture is made of boxes, balls, drums and cut-out slabs, painted texel by texel by functions. There is no image or model file to download.
- **Light is computed once** (no longer: ADR-0015), on the CPU, into a day atlas and a night atlas. The shader mixes the two, so the theme button switches the lamps on without computing anything. The work is cut into short tasks, and the room fades in when it is done.
- **The text never waits for the room.** The room starts loading after the first paint. Until it is ready, a loading screen in the markup (a chihuahua eating one star after another, at the real progress) fills the part of the screen that no text covers. On a page read on an object there is no such part, so it stays hidden.
- **The canvas is small.** One pixel of the room is two or three of the screen, which is both the style and why it runs well on an integrated GPU.
- **Pages are read on the objects.** The text on the television, the monitor or an open book is the real HTML, laid on the 3D surface with a perspective matrix while the camera travels and with no transform once it has arrived. It stays selectable, searchable and sharp.
- **Navigation replaces `<main>` only.** The canvas and the toolbar stay alive between pages, so the camera can travel.
- **Games are cartridges.** A game on the television is a separate script with its own canvas. Its page loads it, and switches it off when it is left.
- **The visitor's date picks the Season.** Pages are built once, so the date can only be read in the browser: an inline script does it before the first paint, and the room downloads the one Season it shows. Without JavaScript the page keeps the colors of Nova.

## Consequences

- A page without an entry in `STATIONS` shows the dog, like the 404.
- An object that moves away from its place leaves its baked shadow behind. Fine for a short jump, not for furniture that moves for good.
- `prefers-reduced-motion` removes the camera travel and every animation.
