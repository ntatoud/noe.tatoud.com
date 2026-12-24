# ADR-0018: a post can drive the room

A post about the room is read in the room, so the room is its illustration: while the reader scrolls, it comes apart, layer by layer, then goes back together. Any post can do the same from its frontmatter, without a line of code.

```yaml
scenes:
  - at: the-lamps # the anchor of a heading
    night: 1
    lamps: 0
  - at: the-paint
    look: sheet # `room`, `sheet`, or the path of a Station
    folds: 0
  - at: and-back # nothing else: the whole room again
```

## Shape

- **The text is the clock.** A scene begins when its heading comes up from the bottom of the text, and is complete when it reaches the middle. In between, everything is a mix of two scenes, worked out from the scroll alone, so it goes back as well as it goes forth. Between two scenes the camera keeps moving slightly, so that no part of the scroll does nothing.
- **A scene is the whole difference with the usual room**, not with the scene before. One can be moved, removed or read alone. The price is a few repeated lines.
- **Dials are numbers, not states** (`game/dials.ts`), one uniform each. They change how the room is drawn, never what is in it: nothing is baked again, no model is built twice, and at rest the room is drawn exactly as before.
- **The Panel stands beside the room**, above it on a phone, next to it on a larger screen, instead of lying on the open book (ADR-0013). It covers nothing of what it talks about.
- **Nothing is drawn when nobody scrolls**, as under any post (ADR-0014). The dog waits, and the weather leaves: a snowfall that stops with the thumb looks like dust.
- **The room can still be turned by hand**, until the next scroll takes it back. A tap only switches the lamps: anywhere else in the site a tap opens or closes something, and here it would close the text.
- **The code is only downloaded by such a post**, 0.7 KB of it, and the boxes of the furniture are only computed there.

Without WebGL 2 or JavaScript it is an ordinary post, which must hold without its illustration. With `prefers-reduced-motion`, each scene comes in one step and the camera does not move while a section is read.

## Not chosen

- **One list of steps, each on top of the last.** Shorter to write, but removing a section would break all those after it.
- **Scenes in the text**, as comments or attributes on the headings. The text is plain markdown, also served as such to agents (ADR-0009): they would have been in the way of everyone who does not see the room.
- **A slider for each Dial**, beside the text. The thumb is already on a control, and it is the scroll.

## Consequences

- Renaming a heading changes its anchor. `check:static` says when a scene does not find its heading any more.
- A Dial at 0 shows what the models hide: a side that was never lit, a hole that is only paint. `ROOM_FRAGMENT` gives those a color of their own.
- The box of a part is drawn from the corners it already has, pushed to its sides, so a ring of eight parts is still a ring.
