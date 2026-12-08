# Page render sweep

Photographs every page in `apps/web/app` that this harness can mount (216 of 296 today), at 360 and
1280, in light and dark, and records what each one did. The 80 it cannot mount are server
components: no client root, so nothing to render into a div. They get a `server-component` row and
no frame, never a silent drop.

It exists because a page can bundle and still be broken: `/online` shipped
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

## States: the shots a plain load cannot take

A route shot is the page on load. The states where layout and copy break first need something the
page does not do by itself: a fixture, a media feature, a theme, a panel. Each one is a file in
`states/`, and the state says which routes it applies to.

```bash
cd apps/web
node render-preview/sweep/build-css-sweep.mjs
node render-preview/sweep/sweep.cjs --states=e-ink,reduced-motion,arabic --shoot --pages=app/scene/
```

A state file is the schema documented at the top of `sweep.cjs` (`viewports`, `themes`, `motion`,
`lang`/`dir`, `click`, `focus`, `print`, `scroll`, `fixtures`, `fail`, `storage`, `battery`,
`routes`, `probe`, `expect`).

**A state is only shot when it was reached.** Every `probe`, `expect.selector`, `expect.text`,
`expect.absent`, `focus` and `click` must hold after the page settles. A miss writes the shot with
`reached: false`, prints `STATE NOT REACHED` with the selector and what it saw, and makes the run
exit 1. The probes are `e-ink` (the class and the paper background), `motion-settled` (reduced
motion on, and no text left at opacity 0), `arabic` (RTL and Arabic on the page), `empty` (an empty
surface), `error` (a refusal) and `print` (print media). A selector that stops matching fails the
run instead of photographing the loaded screen and calling it evidence.

**Every shot names the state it is.** `<slug>-<state>-<width>-<theme>.png`, and the baseline row
carries `state` and `reached`.

## Claims: one command per board task

`claims.json` maps a board task id (`RV-3`, `DT-8`, `AMB-4`) to the routes and states whose pictures
answer it. `--plan` prints the matrix without a browser, and its command column is the one command
that regenerates that claim's shots:

```bash
cd apps/web
node render-preview/sweep/sweep.cjs --plan               # every claim: routes, states, shots
node render-preview/sweep/sweep.cjs --plan --claim=RV-3
node render-preview/sweep/sweep.cjs --claim=RV-3 --shoot
```

A baseline row written that way carries `claim: "<id>"`, so nobody has to guess which preset
produced a picture.

`--plan` counts frames only on pages the harness can render, and prints `routes` next to `mount` for
that reason: the difference is the part of a claim no frame will answer. Below the table it lists
those routes per claim. `verdicts/section-5-renders.md` section 5 keeps the same list with what it
costs, so the gap is written down rather than found later.

`--manifest` writes the coverage requirement as JSON (`coverage.json`, one row per route with the
states it owes and why), which is what a lab shooting the built app works from. `COVERAGE.md` says
what each frame has to show; the manifest says what to shoot.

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

`baseline.json` is the committed record of the twelve reading and scene pages: one row per page per
variant (1280 and 360, light and dark) with `status`, `crashed`, `empty`, `reached`, `errors`,
`nodes`, `textLen`, the computed `bg` and `fg`, and `scrollWidth` against `clientWidth`. It holds
nothing that changes between two runs of one commit, so a page that newly crashes, empties or
overflows at 360 shows up as a diff in the PR that causes it.

Taken 2026-12-04 at origin/main `54181d612` plus this slice's harness changes (Chromium from
`/usr/bin/google-chrome`, node 22, CSS built with `build-css-sweep.mjs`). Two runs were byte-identical.

Those rows predate the state axes and the `lh-theme` seed (a light shot used to leave the app's own
theme key unset), so they describe the mount and the overflow and not yet the e-ink or reduced-motion
frames. Regenerate them with the one command the claim prints:

```bash
cd apps/web
node render-preview/sweep/build-css-sweep.mjs
node render-preview/sweep/sweep.cjs --claim=READ-6 --shoot --baseline=render-preview/sweep/baseline.json
node render-preview/sweep/sweep.cjs --claim=AMB-4 --shoot --baseline=render-preview/sweep/baseline.json \
  --baseline-merge
```

`--baseline-merge` adds or replaces one claim's rows and leaves every other row as it was.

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
