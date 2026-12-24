# AGENTS.md

Personal site and blog, noe.tatoud.com. pnpm monorepo, TanStack Start on Vite, Effect, Tailwind 4, shadcn/ui. Scripts are in the root `package.json`; domain vocabulary in `CONTEXT.md`; decisions in `docs/adr/`.

## Code

- Code explains itself through names and structure. Write a comment only for a _why_ the code cannot show: a workaround, a hidden invariant, a coupling to another file. One line (enforced by `ntatoud/one-line-comments`; repo lint rules live in `packages/oxlint-plugin/`).
- External dependency versions live once in the `catalog` of `pnpm-workspace.yaml`; workspaces use `catalog:`.
- React only renders at build time (ADR-0012): hooks and event handlers never run. Browser behavior goes in `apps/web/src/client.ts`, driven by `data-*` attributes on the markup.
- Relative imports inside `packages/**` carry an explicit `.ts` extension: the Vite config loads that graph through Node's ESM loader. `apps/web/src` stays extensionless (`routeTree.gen.ts` is generated that way).

## Content

- Documents live in `content/<collection>/<slug>/index.mdx`, plain markdown (the `.mdx` name is historical). Raw HTML passes through; JSX does not. Anything needing a component is driven from frontmatter and rendered by the page (see `cta` in `ProjectSchema`).
- The content is baked into the bundle at build time (ADR-0008). Pages read `virtual:content`, never the network. Listing routes have no loader; detail routes use `loadBlogPost` / `loadProject` / `loadTalk`. Image fields and body image srcs are already hashed asset URLs.
- A new collection is a module in `packages/content/catalog/`, listed in `catalog/index.ts`, declared in `packages/content/virtual.d.ts`, plus its app routes.
- A new code fence language must be registered in `packages/effect-markdown/languages.ts`.

## Static site

Production is only the files in `apps/web/dist/client` (ADR-0011), plus the three functions that keep the stars (ADR-0017), which no page depends on: a route that is not prerendered is a 404 there. A page without a document goes into `STATIC_PAGES`, a server route into `FILE_ROUTES` (`apps/web/src/lib/site.ts`). `pnpm --filter @ntatoud/web check:static` after a build proves every page, OG image, markdown twin and local `<img>` exists (an image imported by a page is also a side-effect import in `client.ts`), that every scene of a post finds its heading, that each page's canonical link, `og:url` and `og:image` match its entry, and that every route in `routeTree.gen.ts` is an inventory page, a file route or `/404`.

Head tags come from the Page Inventory: every route's `head` is `pageHead(path)` from `@/features/seo/page-head` (title, description, canonical, Open Graph, JSON-LD), and the root route emits only site-wide tags. An unknown path throws. A new standalone page is one `STATIC_PAGES` entry, which brings its head tags, OG card, markdown twin and sitemap entry. `/404` is the one exception, with a hand-written `noindex` `head`.

Every page has a markdown twin served on `Accept: text/markdown` (ADR-0009). The negotiation logic exists twice, in `packages/content/vite-markdown.ts` and `netlify/edge-functions/markdown-negotiation.ts` (Deno, deployed separately); change both.

## Design

Nova design system (see `CONTEXT.md`). Headings and labels use Pixelify Sans (`font-display`), running text DM Sans. No rounded corners: frames are `pixel-frame` and `pixel-key` (`styles/room.css`). Icons are drawn as text in `components/pixel-icon.tsx`.

## Room

The 3D room (ADR-0013) is `apps/web/src/game/`, plain WebGL 2 with no library and no image file. It only draws: everything it shows is also in the markup, which must stay complete without it (`data-game` is absent from `<html>` without WebGL 2 or JavaScript).

- The phone is the reference layout (ADR-0014). `lib/shape.ts` and `styles/room.css` share the queries for a phone upright (`tall`) and on its side (`side`); change both. Look at 360×640, 390×844, 844×390 and 1440×900, by day and by night, after a visible change.
- `pnpm --filter @ntatoud/web check:room` after a build proves the weight of the home page, that no Sign is hidden, small or overlapping on ten phone sizes, that nothing is drawn under a post, and that a post with `scenes` moves the room only when it is scrolled. Locally, with `CHROME_CHANNEL=chromium` for the browser of Playwright.
- A page's camera position is its entry in `STATIONS` (`game/room.ts`). A new page needs one, plus a Sign in `home-page.tsx` and in one of the `STOPS` (`game/walk.ts`). New blog posts, projects, talks and experiences appear in the room by themselves.
- An object that would stand between a station and the camera goes in the station's `hides`: it dissolves there, as the walls do.
- Models are lists of `box`, `ball`, `drum` and `slab` (an outline cut out of a board) painted by functions (`furniture.ts`, `things.ts`, `keepsakes.ts`, `dog.ts`, `desk-chair.ts`). One unit is one texel.
- The light is baked on the GPU (ADR-0015). A new lamp is an entry of `LAMPS` (`game/light.ts`, eight at most). An object that moves goes through `stage.loosen` first, and again once it is back, or its shadow stays behind. What shines by itself is painted with `glow`.
- The dog is a skeleton (ADR-0016): one body for each bone in `game/dog.ts`, placed by `game/rig.ts` from a `POSTURES` entry. What it does is a script in `game/companion.ts`, a generator where each `yield` waits for the next frame. `run` cuts the current one short, so what must be undone goes in its `finally`. A `pause` of four seconds or more is where it stands still for `prefers-reduced-motion`.
- The Sky (ADR-0017): a star is only its name (`packages/sky/star.ts`), kept by `netlify/functions/`, baked by the `sky` Vite plugin, followed by `lib/stars.ts` and drawn by `game/heavens.ts`. Never add one that nobody hung, nor anything about a visitor beside their star. A new shape is an entry of `SHAPES`, with its picture in `lib/star-pictures.ts`. In `pnpm dev` the stars last as long as the server.
- A blog post can drive the room (ADR-0018) from its frontmatter: `scenes` lists what is turned down (`outlines`, `lamps`, `light`, `paint`, `folds`, `curves`, from 0 to 1, and `night`) and where to `look` (`room`, `sheet` or a Station), `at` each heading. A scene says how the room differs from its usual self, not from the scene before; one with only `at` brings everything back. `lib/scenes.ts` plays them, only downloaded there. A new Dial is a key of `Dials` (`game/dials.ts`), of `SceneSchema` and a uniform. The corner order of `piecesOf` (`game/renderer.ts`) is shared by the model and its boxes.
- What the browser remembers of a visitor is `lib/memory.ts`, and never leaves it.
- A new organization needs its logo as a model in `game/keepsakes.ts`, traced from the official file: in `DIPLOMAS` when its `kind` is `education` (a flat one, framed on the wall), else in `KEEPSAKES` (on the shelf). Without one it shows a diploma or a cup.
- On a large screen, a Panel with `data-surface` lies on an object (television, monitor, open book): CSS decides its rectangle, `aim` in `game.ts` puts the camera where the object fills it, and `pinned` keeps the two together during the travel. The proportions exist twice, as `--ratio` in `room.css` and as the object's size in `game/`; change both.
- The radio's Channels are entries of `CHANNELS` (`game/channels.ts`), which also puts their marks on the dial. `game/radio.ts` keeps the needle, the controls of `radio-tuner.tsx` and the sound button in step.
- Loading must not block the page: long work goes through `createPacer` (`game/pace.ts`), and everything the room is made of is a step in `BUILDERS` (`game/room.ts`). The loading screen is `layout/loader.tsx`, moved by `lib/loader.ts`.
- A Cartridge is a game of its own, in its own folder (`comet-rally/`), exporting `start(root)`, which answers how to switch it off. A new one is a line in `cartridges` (`client.ts`), a page with `data-game-cartridge`, an entry in `GAMES` (`games-page.tsx`) and its `STATIC_PAGES` entry and station. Games are original: no name, character, art or music from an existing one.
- The Season follows the date: `CALENDAR` (`lib/season.ts`) is read by `HEAD_SCRIPT`, which writes `<html data-season>`. Each one is a module of `game/seasons/` (fabrics, view, plant, dog outfit, decor, weather), downloaded alone, plus its tints in `styles/seasons.css`: the day tint carries near-white text, the night one dark text. Its decor stays on the floor in front of the door, clear of the camera of every station. The dev server has a menu to pick one.
- `[data-cover]` marks what hides the room, so the camera centers on what is left. `[data-points-to]` lights up an object when a card is hovered.

## Agent skills

Vendored from mattpocock/skills into `.claude/skills/`; update by re-copying, never reformat. Issues live on GitHub: `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`, `docs/agents/domain.md`.
