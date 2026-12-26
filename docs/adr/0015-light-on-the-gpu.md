# ADR-0015: The light is baked on the GPU, one channel for each lamp

Amends ADR-0013, which computed the light once, on the CPU, into a day atlas and a night atlas.

## Why

- **It was the wait.** Two of the 3.5 seconds before the room showed up on a slow phone went into lighting its texels one by one.
- **It could not move.** A sun, a lamp or a chair that changed left its light behind.

## Shape

- **The grid of what is solid is a 3D texture** (`game/space.ts`). Each full cell also holds its color, so a ray that meets the rug brings back red.
- **Models are lit unfolded.** `renderer.light` draws each model flat, every texel at its place in the atlas, and the fragment shader sends its rays through the grid. The whole room takes about 50 ms on a laptop, so a part of it can be done again at any time.
- **What is baked is not a color** but what is around each texel, how much of each lamp reaches it, and the sun that bounces. The room shader adds them up. A lamp is then one number for the whole room, and switching it costs nothing.
- **The sun itself is not baked.** Each frame looks from the texel to the window, through the grid. The theme says whether it is the sun or the moon, the visitor's clock where it stands (`game/light.ts`, `game/daytime.ts`).
- **Bands and dither come last**, on the sum of all the light. Applied to each lamp apart, they piled up into noise.
- **A body that leaves its place leaves the grid too** (`stage.loosen`, `stage.weigh`). While it moves it throws its shadow as a few balls; when it is back, or gone, the room is lit again, a few models for each frame.

## Tried and dropped

- **Texel splatting** (arXiv 2603.14587), which draws the room through a cube of texels so that they do not crawl when the camera moves. On this room, a prototype took 9.1 ms for a frame instead of 4.2, blurred the small drawings, and flickered more: 8.3 pixels in a thousand instead of 0.4. The texels of the room already belong to the furniture.

## Consequences

- There are eight lamps at most (`LAMPS`): two textures of four channels.
- Positions and colors of the grid are rounded to 2 units and to 6 levels for each channel. Something thinner than that throws no shadow.
- The window is known to the shader by its rectangle and its two bars. Moving them in `furniture.ts` means changing them in `glsl.ts`.
- A sampler that reads depth or the grid must say `highp`, or WebKit rounds what it reads.
