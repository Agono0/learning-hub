# Page render sweep

Photographs **every page** in `apps/web/app`, at 360 and 1280, in light and dark, and records what
each one did. It exists because a page can bundle and still be broken: `/online` shipped
`<InstalledThemesPanel />` with no import, `/planner` shipped `useEffect` and `hydratePlannerDay`
with no import. esbuild bundles all of that happily. A render does not.

This is the page-level sibling of the harness next door (`../RUN.md`), which photographs one
component at a time with hand-written fixtures. Same stubs, same CSS build, same Chromium.

## Shoot one page

```bash
cd apps/web
node render-preview/sweep/build-css-sweep.mjs          # once, or after a class change
node render-preview/sweep/sweep.cjs --pages=app/planner/page.tsx --shoot
```

`--pages` is a comma list of path substrings. Without `--shoot` it only bundles, which is the fast
pass over the whole app.

## Shoot everything

```bash
cd apps/web
node render-preview/sweep/build-css-sweep.mjs
node render-preview/sweep/sweep.cjs --shoot                # all pages, four variants each
node render-preview/sweep/sweep.cjs --from=60 --limit=40 --shoot   # a batch, when a full run is
                                                                   # too long for one call
```

A full run is about three seconds per page for four variants, so ~12 minutes for the app. Run it in
batches if your session has a time limit; each batch re-bundles only what it shoots.

## Output

- Screenshots: `/downloads/sweep/<slug>-<width>-<theme>.png`, where slug is the page path with
  non-alphanumerics turned into dashes.
- Results: `/tmp/sweep-results.json`, one row per page: `status` (`bundled`, `server-component`,
  `cannot-bundle`), `crashed`, `empty`, `errors`, and per-variant `probe` with node count, text
  length, the computed body background and colour, and overflow.

Read `crashed` as "the browser threw". A `pageerror` with `ReferenceError: X is not defined` is a
missing import and a real bug. A `TypeError: Cannot read properties of undefined (reading 'x')` is
usually the empty `fetch` stub this sweep installs, not the page: give the page fixtures before
filing it.

## What it can and cannot see

- It mounts a page's **default export** when the page is a client component. The 98 server
  components in `app/` cannot be mounted here at all and are reported as `server-component`: untried,
  not fine. Mount their client children directly if you need them.
- No HTTP layer, no Next runtime, no auth: `next/navigation`, `next/headers`, `next/font/google`,
  `next/image` and `server-only` are stubbed (`stub-next.tsx`), and `@/lib/transport` is replaced by
  `stub-transport-full.ts`, which has the whole transport surface and answers every call with an
  empty object. A page that needs data will render its empty state or throw; that is the harness
  limit.
- Playwright's bundled Chromium is not installed on this box. The runner launches
  `/usr/bin/google-chrome` when it exists and falls back to Playwright's own binary.
- The palette is the `dark` class on `<html>`, which is what `app/globals.css` keys on. The sweep
  sets it per variant and never trusts a class string: it reports the computed `background-color`
  and `color` from the rendered page.

## Fixtures

`stub-transport-full.ts` answers every `apiGet` from one `FIXTURES` map keyed by request path.
The longest matching key wins, so `/api/arena/history` beats `/api/arena`.

A page that reads a field one level down throws on the bare `{}` the stub would otherwise return, and
that throw says nothing about the page. Give the route its own payload shape instead of guessing one:
read the handler's `Response.json({...})` under `src/server/handlers/**/route.ts`, copy the keys, and
leave a comment naming the page line each shape serves.

**The sweep owns `stub-transport-full.ts`.** Send a page's entry to the sweep's owner instead of
editing the file alongside another lane; two lanes editing one map lose one of the edits in the merge.

## A page that only renders with a permissive stub

`--fail` swaps in `stub-transport-failing.ts`: every read throws a 503, so a page's load-failure state can be
photographed (`--pages=app/motivation/ --fail --shoot`). Sends still come from the full stub.

`--lenient` swaps in `stub-transport-lenient.ts`, whose `apiGet` hands back a permissive proxy: every
missing property reads as another proxy, so a page that dereferences a field it was never given still
renders. Use it to judge layout, never to clear a page. Strict stays the default, and a page that
renders only under `--lenient` keeps its crash on the record as "renders only with a permissive stub".

## Baseline (reading and scene routes)

`baseline.json` is the committed record of the eight reading and scene pages: one row per page per
variant (1280 and 360, light and dark) with `status`, `crashed`, `empty`, `errors`, `nodes`,
`textLen`, the computed `bg` and `fg`, and `scrollWidth` against `clientWidth`. It holds nothing that
changes between two runs of one commit, so a page that newly crashes, empties or overflows at 360 shows
up as a diff in the PR that causes it.

Taken 2026-12-04 at origin/main `54181d612` plus this slice's harness changes (Chromium from
`/usr/bin/google-chrome`, node 22, CSS built with `build-css-sweep.mjs`). Two runs were byte-identical.

```bash
cd apps/web
node render-preview/sweep/build-css-sweep.mjs
node render-preview/sweep/sweep.cjs --shoot --baseline=render-preview/sweep/baseline.json \
  --pages=app/reading/page.tsx,app/reading/studio/,app/reading/lists/,app/reading/split/,app/reading/tools/,app/reading/highlights/,app/reading/book/,app/scene/
```

`seeds/<slug>.json` seeds that page's localStorage automatically (`reading-lists`, `reading-split`).
`/reading/book/[id]` is a thin server page, so the sweep mounts its client child `ReaderBookRoute`
with `id=1` (`CLIENT_CHILD` in `sweep.cjs`); its `/api/reading/1/book` fixture is in
`stub-transport-full.ts`. Pages render against empty or fixture data: a green row means the page
mounted, not that its real data paths work.
