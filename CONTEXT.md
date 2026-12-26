# noe.tatoud.com

Personal website & blog. This document captures the domain language used across the project's monorepo.

## Language

**Workspace**:
The pnpm monorepo root. Contains all apps and packages, shared tooling config, and quality gates.
_Avoid_: monorepo, repo (use these only when referring to the git repository itself)

**App**:
A deployable application produced by the monorepo. Currently a single TanStack Start web app.
_Avoid_: service, server

**Package**:
A non-deployable workspace member consumed by apps or other packages. Units of shared code (content, UI, utils).
The content package is named `@ntatoud/content` and is workspace-internal (not published).
_Avoid_: library, module

**Content Collection**:
A typed group of markdown documents defined by a schema and a directory. Collections are read at build time by the content Vite plugin and baked into the bundle as `virtual:content`.
_Avoid_: collection (alone — too generic), content type

**Content Catalog**:
The ordered list of Content Collections, each declaring its Reader, its pages (listing, detail) and its markdown twin. The build iterates it instead of naming collections, so adding a collection is one catalog entry. Its order is the output order of `/index.md`, `llms.txt` and the content pages.
_Avoid_: registry, manifest

**Page Inventory**:
Every page of the site, with its title, description and derived files (its OG card and markdown twin). Built by `sitePages` from the Content Catalog's pages and the app's static pages. Prerendering, OG images, the sitemap, `check:static` and every route's meta tags read from it.
_Avoid_: route list, sitemap, manifest

**Reader**:
A Content Catalog entry's `reader`: the function that turns a collection's documents into its typed, ready-to-use listing. Readers encapsulate filtering, sorting, and shape-mapping. The pipeline behind them is an implementation detail of the package.
_Avoid_: loader, getter, fetcher

**Feature**:
A cohesive area of the site (blog, projects, experiences, talks). Features own their routes and UI components. They read content from `virtual:content`, whose data the content package's readers produced at build time — they do not define schemas or touch the content pipeline.
_Avoid_: section, page (a page is a route; a feature is broader)

**Room**:
The home page and the backdrop of every other page: one 3D pixel-art studio, drawn by `apps/web/src/game` behind the markup. The visitor turns it, zooms, and clicks its furniture.
_Avoid_: scene (that is what a post makes of it), map, level

**Station**:
A place in the Room that stands for a page: the bookcase is the Blog, the computer the Projects, the television the Talks, the console under it the Games, the shelf the Experiences, the mailbox the Contact page, the telescope the Sky. Opening a page moves the camera to its Station.
_Avoid_: hotspot, zone

**Stop**:
A place where a visitor on a phone stands in the Room, on the home page. A swipe goes from one to the next, along the walls. A Stop shows the Signs of one or several Stations.
_Avoid_: slide, step, station (a Station is what one looks at from a Stop)

**Cartridge**:
A small game played on the television, picked from the menu of the console. It is only downloaded when its page is open. The first one is Comet Rally: two moons send a comet back and forth around a planet.
_Avoid_: Game (that is the Room's own code, `apps/web/src/game/`)

**Sign**:
The label floating above a Station on the home page. It is a plain link, so the Room can be crossed with a keyboard or a screen reader.
_Avoid_: tooltip, marker

**Panel**:
The window that holds a page's text. Talks are read on the television, projects on the computer screen and a blog post in its open book: there the Panel lies exactly on the object. Elsewhere it stands next to its Station, dressed as what it comes from (a letter, a brass plate...). On a phone it is always a sheet of paper that slides over the Room.
_Avoid_: modal, drawer, sidebar

**Scene**:
What the Room does while one section of a post is read: which Dials are turned down, and where the camera looks. Written in the frontmatter of the post, played by the scroll, both ways. The Panel of such a post stands beside the Room instead of lying on the book.
_Avoid_: slide, step, animation (the reader's thumb is the only clock)

**Dial**:
One of the things the Room is made of, from 0 (gone) to 1 (as usual): the outlines, the lamps, the light, the paint, the folds, the curves, and the night.
_Avoid_: effect, filter

**Keepsake**:
What stands for one organization of the Experiences: its logo, made solid. Schools hang in frames on the wall, all the others stand on the shelf. An organization without a model gets a cup, a school a diploma.
_Avoid_: trophy, icon

**Season**:
How the date dresses the site: spring, summer, autumn, winter, and three occasions that interrupt them, Halloween, Christmas and Noé's birthday (June 15). It changes the primary color, the sky, the soft furnishings of the Room, its decor and what the dog wears. Light and dark exist in every Season.
_Avoid_: theme (that is light or dark), event (an Event is where a Talk is given)

**Dog**:
The chihuahua that lives in the Room. It naps in the sun, comes where one taps, brings the duck back, follows the visitor from Stop to Stop, and waits next to a book: the one marked `startHere` on a first visit, then the one left unfinished. It only shows the way; what it leads to is always reached without it.
_Avoid_: pet, mascot, companion (that is its code, `game/companion.ts`)

**Sky**:
What is around the Room: by night the stars hung by visitors, by day as many birds. Its Station is the telescope. The build bakes it in, the browser only asks for what is new.
_Avoid_: background, starfield

**Visitor Star**:
One star of the Sky, hung by one visitor and there for good. It is only a name: its date, its place, its shape and the page its visitor came from. Those of agents are pulsars. None is ever made up. In code it is a `Star` (`packages/sky`); the yellow of Nova is another matter.
_Avoid_: like, reaction, guestbook entry

**Channel**:
One of the radio's frequencies, with its own synthesized music. Between two Channels there is only static. The radio is not a Station: it has no page, only controls on the home page.
_Avoid_: station (a Station is a place in the Room), track, playlist

**Talk**:
A reusable piece of speaking content — a title, description, kind (talk/workshop), optional slides/docs resource, and a markdown body. A talk is delivered at one or more Events.
_Avoid_: presentation, session

**Event**:
A single occurrence of a Talk at a named gathering — event name, city, date, optional link, optional logo. Events are nested inside a Talk's frontmatter, not a standalone collection. (The legacy standalone `events` collection was dropped; the `talks.events[]` field is the surviving representation.)
_Avoid_: meetup, conference (an Event is one attendance, not the gathering itself)

**Stage**:
Legacy name for the Talks feature and its `/stage` route. Renamed to **Talks** at `/talks` in the rebuild. The term "Stage" is retained only for historical reference; do not use it for new work.
_Avoid_: (do not use — prefer "Talks")

**Nova**:
The design system for noe.tatoud.com. Nebula violet and star yellow on a night sky, drawn as pixel art: notched frames, flat colors, no rounded corners. Nova provides tokens, components, and guidelines for consistent visual expression across the website, social media, and communication materials. It replaced Clay, the terracotta system of the previous site.
_Avoid_: theme, skin, brand (use "Nova" or "design system")

**Nebula**:
The violet of Nova, exposed as the `nebula-*` tonal palette. The primary color by day unless the Season tints it, the secondary one by night. Never use pure black or white: always tint toward the night sky.
_Avoid_: primary color, purple, brand color

**Star**:
The yellow of Nova, exposed as the `star-*` tonal palette. The primary color by night unless the Season tints it, the secondary one by day.
_Avoid_: secondary color, gold

**Pixelify Sans**:
The display typeface of Nova, for headings, buttons and labels. Never used for running text, which is DM Sans.
_Avoid_: heading font, title font

**Styleguide**:
The `/styleguide` route that documents the Nova design system. A single scrollable page with live examples of colors, typography, buttons, and spacing tokens. Serves as both reference and specification.
_Avoid_: design system page, component library, storybook
