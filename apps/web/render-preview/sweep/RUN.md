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

## The live pass: real handlers, real database, real presses

The shoot above answers "does this page render". It does not answer "does the thing the page
promises actually happen", because its transport answers every call with `{}`. The live pass answers
that: the same pages, mounted the same way, but against the app's own `/api` handlers on a real
sqlite file, with a real owner session, then pressed.

```bash
cd apps/web
node render-preview/sweep/build-css-sweep.mjs            # once
npx tsx render-preview/sweep/api.ts &                    # serves /api/** and the page folder on :8124
node render-preview/sweep/live.cjs --limit=20            # or --pages=app/feynman/
node render-preview/sweep/redrive.cjs feynman "Save All Gap Cards"   # one flow, verbose
```

`api.ts` imports each `app/api/**/route.ts` on demand and calls the exported method with a real
`Request`, so the page talks to the same handler the server runs. It pairs an owner on first boot
(`issuePairing` → `/api/auth/pair`) and writes the session cookie to `/tmp/sweep/cookie.txt`; the
driver replays it. The database is `/tmp/sweep/sweep.db`, and it is disposable.

`live.cjs` writes one row per page to `/tmp/sweep/live-all.json` and a screenshot per page to
`/tmp/sweep/shots/<slug>.png`: the verdict (`renders`, `empty`, `error-boundary`, `console-errors`),
every `/api` call with its method and status, the controls the page offered, which one it pressed,
whether the DOM changed, and — when it filled a field and a write came back 2xx — whether the change
survived a reload. `--cursor=/tmp/sweep/cursor.json --budget=85` resumes across calls and stops on
time, because the box cannot hold a long run.

### Three rules, learned the hard way

1. **Mount inside the real `Providers`.** A page that reads app state needs the real tree. Mounted
   under a bare `QueryClientProvider`, the dashboard's timer widget throws
   `useGlobalTimer must be used inside <GlobalTimerProvider>` and the harness reports a crash that
   does not exist. The harness manufactures bugs when it cuts corners here.
2. **The seed is part of the harness.** An empty database makes several pages look broken: a GET that
   needs a workspace answers `{"error":"A valid workspaceId is required"}`, an ink page with no
   strokes answers 404, and every list shows its empty state. Seed a workspace, a few cards, a note
   and one saved drawing before reading any verdict, and report "renders" and "does something when
   pressed" as two separate numbers.
3. **A failed request is not a failed feature.** Read the response body and the handler before filing
   anything. `{"error":"empty-value"}` from a rule the harness submitted half-filled is a working
   handler; `{"error":"Internal error"}` with a 500 is not. This rule is what turned five apparent
   bugs into one real one.

### What the live pass cannot see

Server components still cannot be mounted (they need the Next server, which does not fit on this
box). Clipboard writes fail in headless Chromium, so a "copy" button that looks broken may only be
the missing permission. And a page that keeps its state on the device renders its empty state unless
`seeds/<slug>.json` gives it one.
