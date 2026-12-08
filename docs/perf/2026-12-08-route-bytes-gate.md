# The route-bytes gate: what it has been reporting, and why nobody noticed

Written 2026-12-08 from `scripts/check-route-bytes.mjs --strict` and
`scripts/route-bytes-domains.mjs --route` on origin/main 923d93512. Every number here is esbuild
static eager-reach, an upper bound on first-load JS, never a browser measurement.

## What the gate says today

291 of 296 measured routes fail the strict run:

- 266 routes grew past their own recorded bytes;
- 21 record more than the tree measures;
- 3 are new routes over the new-route ceiling;
- 1 is the total: 250,166 KB recorded against 256,502 KB measured, 6,335 KB over.

So the gate has been red on nearly the whole tree for weeks.

## Why nobody noticed

It is red on main and nowhere before a merge. It runs in the CI unit-era jobs on a push to main, not
in the door and not on a pull request, so the first reader of a red line reads it long after the
commit that caused it, in a run whose other jobs are also red for unrelated reasons. A gate that only
fails after the fact, on nearly every route, stops being read.

## What the number is, and is not

The measurement walks a page's import graph with esbuild. It has no notion of the server/client
boundary, so a server component's imports are counted as if a browser downloaded them.

`/diagnostics/translations` is the clear case: 6,906 KB measured, of which 6,425 KB is the core
catalogs, imported by a server component whose own header says:

> This is a server component on purpose. The whole English catalog (the legacy keys plus every lane)
> is too large to ship to a reader, which is why no ordinary route imports it. Here it is read once,
> on the server or at build time for the static export, and only the short result crosses to the
> browser.

A route that explains in source that its imports cannot reach a reader carries a budget measuring
something no visitor receives. The same error applies to every server component in the 296 routes.

## The caveat already on record

`docs/perf/route-bytes-findings-and-catalog-split.md`, written 2026-12-04, recorded the related
caveat before this file existed:

> The instrument is a static upper bound. Webpack-style shaking may drop the `locales` property of zod
> by property, and until a `next build` settles it, the number is not a user cost.

and, of the same number: "do not change a zod import because of it". That caveat governs every
per-route figure below.

## Two routes, attributed but not yet a user cost

`/elaborative-interrogation`: 1,065 KB measured against 594 KB recorded, +471 KB. The package
breakdown puts 443 KB of that in `zod` (95 modules), on a client component that renders a form and
imports no zod itself.

`/search/result`: 673 KB against 386 KB, +287 KB. The motion stack is 164 KB (motion-dom 128,
framer-motion 34, motion-utils 2), lucide-react 91 KB, tailwind-merge 28 KB: 283 KB of the 287 KB.

Both verdicts are **attributed, not yet a user cost**. Neither justifies a change on the static
number alone.

## What would settle them

One `next build` per route, reading `apps/web/.next/app-build-manifest.json` for the route's shipped
first-load bytes before and after the change. That comparison has never been made in this repository.
It needs a lane with bun and enough memory for the production build; it is recorded here as owed
rather than done.
