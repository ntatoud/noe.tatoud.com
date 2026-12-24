# ADR-0016: The dog is a skeleton run by short scripts, and remembers in the browser

Builds on ADR-0015, whose light had to follow something that walks.

## Why

The dog was a drawing that breathed. A visitor who came back found the same room, and nothing in it told one visit from another.

## Shape

- **Fourteen bones, no recorded movement** (`game/dog.ts`, `game/rig.ts`). A posture is a dozen numbers. The paws are told where to stand and the legs fold to reach them, so they stay on the floor whatever the back does.
- **What it does is a script** (`game/companion.ts`), a generator that waits for the next frame at each `yield`. A new wish cuts the current one short, wherever it is. The duck is dropped and the book put back in a `finally`.
- **It sees the room as the visitor does.** It asks the camera which places of the floor are in view, free, and not hidden by furniture. No position is written by hand for each page or each screen.
- **Its light is its own.** Its bones are lit again as it walks, a few in each frame. It throws its shadow as eleven balls. By night its collar is a lamp, worked out in the shader rather than baked, for a dark dog to be seen on a dark rug.
- **It moves at 30 frames a second**, and at 11 when it rests, like everything else in the room. Under a post, it stops.
- **It remembers in `localStorage`** (`lib/memory.ts`): that it has met this visitor, and which post was left unfinished, with how much of it was read. Nothing is sent.

## Consequences

- The dog is never the only way to reach something. Its Sign is a plain link in the markup, and both posts are in the blog.
- With `prefers-reduced-motion`, a script runs at once to its first long pause, and the dog is simply there.
- An outfit follows the bone it is made for: `head` for a hat, `neck` for a scarf.
