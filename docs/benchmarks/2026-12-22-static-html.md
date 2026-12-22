# Benchmark: static HTML without React in the browser

Before is commit `cfc0f23`. After is the change described in [ADR-0012](../adr/0012-no-react-in-the-browser.md). Values are medians, before → after, in milliseconds unless noted.

## Page load

### Mobile

| Page     | FCP       | LCP         | Interactive | TBT     | Transferred     | Requests |
| -------- | --------- | ----------- | ----------- | ------- | --------------- | -------- |
| home     | 736 → 436 | 1,430 → 528 | 3,019 → 442 | 85 → 0  | 488 KB → 137 KB | 20 → 11  |
| blog     | 712 → 412 | 1,496 → 522 | 3,200 → 422 | 78 → 0  | 521 KB → 132 KB | 16 → 9   |
| post     | 900 → 480 | 1,744 → 492 | 2,886 → 485 | 119 → 0 | 459 KB → 98 KB  | 17 → 6   |
| projects | 712 → 400 | 712 → 400   | 1,922 → 402 | 77 → 0  | 270 KB → 87 KB  | 12 → 5   |
| talk     | 722 → 412 | 722 → 412   | 2,082 → 421 | 146 → 0 | 276 KB → 88 KB  | 17 → 6   |

### Desktop

| Page     | FCP       | LCP       | Interactive | TBT   | Transferred     | Requests |
| -------- | --------- | --------- | ----------- | ----- | --------------- | -------- |
| home     | 244 → 224 | 360 → 224 | 501 → 113   | 0 → 0 | 488 KB → 137 KB | 20 → 11  |
| blog     | 236 → 220 | 372 → 220 | 542 → 114   | 0 → 0 | 521 KB → 132 KB | 16 → 9   |
| post     | 320 → 228 | 350 → 228 | 546 → 119   | 0 → 0 | 459 KB → 98 KB  | 17 → 6   |
| projects | 236 → 206 | 236 → 206 | 390 → 115   | 0 → 0 | 270 KB → 87 KB  | 12 → 5   |
| talk     | 246 → 200 | 246 → 200 | 390 → 114   | 0 → 0 | 276 KB → 88 KB  | 17 → 6   |

"Interactive" is the first moment a click on the theme button works. Largest layout shift over all runs: 0.0026 before, 0.0002 after.

## Bytes on the home page

|              | Before   | After   |
| ------------ | -------- | ------- |
| JavaScript   | 188.9 KB | 1.1 KB  |
| Images       | 202.6 KB | 40.6 KB |
| Fonts        | 64.0 KB  | 64.0 KB |
| HTML and CSS | 29.6 KB  | 28.5 KB |

## Click from one page to another

Desktop, 40 ms of latency, pointer resting on the link for 400 ms before the click.

|                                   | Before | After |
| --------------------------------- | ------ | ----- |
| Home → Blog                       | 24 ms  | 28 ms |
| Blog → post                       | 29 ms  | 27 ms |
| Home → Blog, no speculation rules | 23 ms  | 93 ms |

The last row stands for Safari and Firefox. It was measured in Chromium with the rules removed.

## SEO

Checked on every URL of the sitemap.

|                                            | Before | After |
| ------------------------------------------ | ------ | ----- |
| Answers 200 without a redirect             | 1/15   | 15/15 |
| Self-referencing canonical link            | 0/15   | 15/15 |
| Valid JSON-LD (home and detail pages)      | 0/11   | 11/11 |
| Author in the title                        | 5/15   | 15/15 |
| Description of 70 to 200 characters        | 10/15  | 14/15 |
| `max-image-preview:large`                  | 0/15   | 15/15 |
| `article` Open Graph type and date (posts) | 0/4    | 4/4   |

Lighthouse 13.9.1 already gave 100 in all four categories on home, blog and one post, and still does. It does not see any of the rows above.

## Code

|                                             | Before | After  |
| ------------------------------------------- | ------ | ------ |
| Client JavaScript, uncompressed             | 675 KB | 2.5 KB |
| Packages in the lockfile                    | 441    | 342    |
| Files in `apps/web/src`                     | 86     | 79     |
| Lines of TypeScript and CSS, tests excluded | 6,390  | 6,389  |
| `pnpm build`                                | 2.0 s  | 1.4 s  |

The line count is flat: what React and UI SDK code left behind was replaced by the SEO head tags and `client.ts`.

## Method

- Chromium through Playwright, 16 runs per page, version and profile, alternating between the two versions.
- Mobile: 150 ms latency, 1.6 Mbps, CPU slowed 4 times. Desktop: 40 ms, 10 Mbps. Throttling is applied, not simulated.
- Both builds were served locally over HTTP/2 with Brotli and the redirects Netlify applies. Nothing was measured on a deployed version.
- Each version is loaded on its final URL, so the redirect that the old site added to 14 of its 15 sitemap URLs is not counted.
- Clicks: Puppeteer, 15 runs per link, 8 for the last row. Playwright turns prerendering off.
