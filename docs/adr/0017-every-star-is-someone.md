# ADR-0017: every star is someone, and three functions keep them

Amends ADR-0011. The site is still static files; it now also has three small functions, `netlify/functions/`, which keep one thing: the stars that visitors hang over the Room.

The stars of the sky used to be random. Now each one was hung by a visitor, who chose its shape and its place. It stays for good. By day the stars are birds, one for one.

## A star is only its name

`tqkgtx.b2lj.spark.~blog~what-is-mcp` is a date in seconds, a place, a shape, and the page its visitor came from. That is all there is to a star, so the list of the names is the whole sky. Sorting the names sorts the stars by date, and nothing has to be opened to be read (`packages/sky/star.ts`).

Nothing in it is free text. The shape is one of a list, and the page must exist on the site, which the function asks the site itself. There is nothing to moderate, and nothing personal: no name, no address, no cookie. The browser of the visitor remembers which star is theirs (`lib/memory.ts`).

**No star is ever made up.** An empty sky has clouds, a moon at its real phase, and no star.

## Where they are

**Netlify Blobs**, one empty blob for each star. The site is already on Netlify, so there is no account to open and no secret to keep. A star is written once with `onlyIfNew` and never changed, which avoids the one weakness of Blobs: the last of two writes at the same time wins.

The functions import `packages/sky` by its path, not by its name. Netlify leaves everything it finds in `node_modules` as it is, workspace packages included, and Node does not run TypeScript from there. For the same reason `@netlify/blobs` is also a dependency of the root.

A deploy preview has its own store (`getDeployStore`), so nothing done there reaches the real sky.

## The browser only asks for what is new

1. Each build reads the stars of the published site and writes them in `sky.txt`. If the server is down, the build takes those of the last build. It never fails because of the sky.
2. The room opens without waiting for any of this. Then the browser reads `sky.txt`, a plain file.
3. It asks `/api/sky?since=<the last star of the build>` every 20 seconds, and what comes back falls into place as a shooting star.

Everyone with the same build asks the same question, so Netlify's network answers it, ten seconds at a time, and the function runs at most once for all of them. The browser stops asking when the page is hidden or untouched for five minutes, and asks less and less often when nobody answers. Without a server the sky is only older.

Polling rather than a socket: Netlify's WebSockets are in early access, PartyKit's hosted service has closed, and nobody can tell a star that is twenty seconds late.

## Who is here

A star shines brighter while its visitor is there. For that the browser says so once a minute, and the function writes the name of the star under the current 90 seconds. Whoever asks for the sky next clears away what is older. It is the only thing kept beside the stars, and it says nothing more than the star does. If nobody comes, the last one waits there for the next visitor.

## What keeps it from being abused

- Only a page of this site can hang a star: browsers send `Sec-Fetch-Site`, and no other site can fake it with their visitors. A script can.
- Six tries in three minutes for each address, by Netlify itself (`rateLimit` in each function), which keeps the address, not this code.
- 300 stars an hour for everyone, and never two in the same place.
- One star for each browser is a courtesy, not a lock: clearing the storage gives another one. A lock would mean knowing who the visitor is.

To take a star away: `netlify blobs:delete sky stars/<its name>`, then build again.

## Agents

Where the browser has `document.modelContext` (WebMCP, a Chrome origin trial), three tools let an agent walk to a Station and read it, read any page, and hang a star. Its star is a `pulsar`, which no visitor can choose, so an agent never passes for someone. The code is only downloaded there. To open the door to visitors outside of Chrome's flags, the site needs an origin trial token.

## Consequences

- The home page has a new dependency on time: `check:room` weighs it with the real `sky.txt`, some 25 bytes for each star once compressed. A thousand stars are 25 KB. Past that, bake only the newest and leave the others to the page of the sky.
- `pnpm dev` keeps the stars in memory: they last as long as the server.
- `vite preview` and `check:room` have no functions: the sky is that of the build.
