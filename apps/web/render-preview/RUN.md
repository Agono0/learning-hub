# Render harness (apps/web/render-preview)

Why it exists: `next dev` cannot run on a 2 GB box. Turbopack (the Next 16 default) panics on
`node:dgram` while compiling any app route; `next dev --webpack` dies with "Reached heap limit".
So this harness photographs real components in Chromium without a server.

## Three-line usage for a component that takes props or a stubbed fetch

1. Point an entry file at your component (the source lives in this directory, in the tree)
   (`browser-entry.tsx` is the pattern: `createRoot(...).render(<YourComponent />)` inside your page's
   wrapper div; `billing-entry.tsx` mounts a component that fetches on mount).
2. Bundle it with the esbuild command below, then write an html file next to it that loads
   `panel.css`, a fixtures script, a `window.fetch` stub (see `billing.html`), and the bundle.
3. Screenshot it with Playwright at `deviceScaleFactor: 2` (see `shoot-billing.cjs`); it is a
   `file://` page, so there is no server and no auth.

## Commands

```bash
cd apps/web
node render-preview/build-css.mjs             # compiles app/globals.css -> render-preview/panel.css

npx esbuild render-preview/browser-entry.tsx --bundle --outfile=render-preview/bundle.js \
  --tsconfig=render-preview/tsconfig.json --jsx=automatic --format=iife \
  --define:process.env.NODE_ENV='"development"' \
  --banner:js='var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;' \
  --alias:next/link=./render-preview/stub-link.tsx \
  --alias:@/lib/transport=./render-preview/stub-transport.ts \
  --external:node:* --external:fs --external:path --external:url --external:better-sqlite3 \
  --loader:.svg=dataurl

# The two page bundles the html shells load, same esbuild shape, one per entry:
npx esbuild render-preview/admin-entry.tsx --bundle --outfile=render-preview/admin-bundle.js \
  --tsconfig=render-preview/tsconfig.json --jsx=automatic --format=iife \
  --define:process.env.NODE_ENV='"development"' \
  --banner:js='var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;' \
  --alias:next/link=./render-preview/stub-link.tsx \
  --alias:@/lib/transport=./render-preview/stub-transport.ts \
  --external:node:* --external:fs --external:path --external:url --external:better-sqlite3 \
  --loader:.svg=dataurl

npx esbuild render-preview/capacity-entry.tsx --bundle --outfile=render-preview/capacity-bundle.js \
  --tsconfig=render-preview/tsconfig.json --jsx=automatic --format=iife \
  --define:process.env.NODE_ENV='"development"' \
  --banner:js='var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;' \
  --alias:next/link=./render-preview/stub-link.tsx \
  --alias:@/lib/transport=./render-preview/stub-transport.ts \
  --external:node:* --external:fs --external:path --external:url --external:better-sqlite3 \
  --loader:.svg=dataurl

node render-preview/shoot-billing.cjs         # copy it for your own paths and selectors
```

### A whole route in its states, styled

`billing-screen-entry.tsx` mounts `/billing` and `/settings/billing` and picks the state from the
query string, so one build covers all of them:

```bash
cd apps/web
node render-preview/build-css.mjs
npx esbuild render-preview/billing-screen-entry.tsx --bundle --outfile=render-preview/billing-screen-bundle.js \
  --tsconfig=render-preview/tsconfig.json --jsx=automatic --format=iife \
  --define:process.env.NODE_ENV='"development"' \
  --banner:js='var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;' \
  --alias:next/link=./render-preview/stub-link.tsx \
  --alias:@/lib/transport=./render-preview/stub-transport.ts \
  --external:node:* --external:fs --external:path --external:url --external:better-sqlite3 \
  --loader:.svg=dataurl
BROWSER_RENDER_CHROME=/usr/bin/google-chrome node render-preview/shoot-billing-screen.cjs --out /downloads
```

States: `?screen=billing&state=empty|populated|refused`, `?screen=settings&state=locked|editable`.
The runner shoots each at 360 and 1280 in both modes and prints what decides the layout: whether the
document scrolls sideways, the table's width, whether the table scrolls inside its own panel, the gap
between the currency field and its explanation, and the `--hub-bg`/`--hub-panel` the palette resolved
to. It exits non-zero on a sideways scroll or a table that does not scroll when it should.

### A published page, as a stranger sees it

`public-reader-entry.tsx` mounts `/p/<token>` and picks the state from the query string:
`?state=guest-off` (the workspace has not opened pages to guests), `?state=guest-live` (the guest
banner over the page) and `?state=guest-ended` (the two hours are up, the ended notice). Build it the
same way as the billing entry, into `public-reader-bundle.js`, then:

```bash
BROWSER_RENDER_CHROME=/usr/bin/google-chrome node render-preview/shoot-public-reader.cjs --out /downloads
```

It prints sideways scroll, the guest-session state the DOM reports, and the contrast of the refusal's
heading and hint, with element opacity composited in and colours resolved through a canvas (computed
colours come back as `oklch()` in this Chrome, which no naive parser handles).

### /practice, in the states #1318 ships

`practice-entry.tsx` mounts the route's own default export, inside a QueryClientProvider, with
`next/navigation` answered from the URL (`stub-navigation.ts`). States: `?state=card`,
`?state=suspended`, `?state=empty`. Build into `practice-bundle.js` with the same esbuild line as the
billing entry plus `--alias:next/navigation=./render-preview/stub-navigation.ts`, then:

```bash
BROWSER_RENDER_CHROME=/usr/bin/google-chrome node render-preview/shoot-practice.cjs --out /downloads
```

It prints sideways scroll, the Practice badge, and - after clicking "Show the answer" - the grade row
with its pretend markers, which is the only place PRC-002 rule 2 can be checked.

### /schedule, and the pill the rose sweep touched

`schedule-entry.tsx` mounts the real /schedule page with a two-day fixture and two overdue tasks, which
is what draws the overdue strip and its "Move to today" pill. Build into `schedule-bundle.js` like the
others (`next/navigation` stub included) and shoot it with the same runner shape.

### Measuring a colour: three rules

1. **Build from `origin/main`, and record the commit.** A harness measures the working tree, so a
   checkout that is a few commits behind measures a page nobody is shipping. Run `git fetch`, check
   out `origin/main` (or say which commit you built from), and print it with the numbers. Two colour
   claims tonight came from trees older than main and were wrong in both directions.
2. **Put the palette on `<html>`.** The app's default is `class="dark" data-theme="atelier"`
   (`app/layout.tsx`), and every palette carries its own accent: calm `#4f46e5` (indigo), atelier
   `#a9583e` (terracotta), sunset `#c2410c`, blossom `#db2777`, midnight `#7c3aed`, forest `#047857`,
   ocean `#0369a1`. A dark render with no `data-theme` is **calm**, not the app.
3. **Read the computed colour, not the class string.** `getComputedStyle(el).color` and
   `.backgroundColor` after the palette is applied, resolved through a canvas (this Chrome returns
   `oklch()`), with element `opacity` composited in. A class string says what someone meant; the
   computed value says what a reader sees.

Mode note: dark is the app's real default (`class="dark" data-theme="atelier"`, as `app/layout.tsx`
sets it). Light here means no `.dark` and no `data-theme`, which falls back to the `calm` palette -
and every palette in `theme-palettes.css` defines dark surfaces, so a "light" shot is still a dark
surface. Colour work for a light theme has to come after a light palette exists.

## What is in here

- `build-css.mjs` — compiles the app's real Tailwind/PostCSS output to `panel.css`.
- `browser-entry.tsx` — mounts a component that reads from react-query; seeds the cache with
  `client.setQueryData([...])` so `useQuery` returns synchronously.
- `billing-entry.tsx` — mounts a component that fetches in `useEffect`; the html stubs `window.fetch`.
- `stub-transport.ts` — stands in for `@/lib/transport` (`apiGet`/`apiSend` over plain `fetch`), so the
  bundle never pulls in the hub worker, better-sqlite3 or `node:fs`.
- `stub-link.tsx` — stands in for `next/link` outside the Next runtime.
- `fixtures-reader.js`, `fixtures-billing.js` — example fixture payloads.
- `reader.html`, `billing.html` — page shells with a `window.fetch` stub per API path.
- `shoot-reader-harness.cjs`, `shoot-billing.cjs` — Playwright runners: both widths, both themes,
  `deviceScaleFactor: 2`, plus a probe that prints overflow, section widths, tables and console errors.
- `seed-book.ts` — seeds a book + two unplaceable marks into a throwaway `LEARNING_HUB_DB`
  (`npm run db:push`, `npm run db:seed`, then `LEARNING_HUB_DB=/tmp/x.db npx tsx render-preview/seed-book.ts`).

## Limits worth knowing

- No HTTP layer is exercised: the transport stub means a broken handler, a missing capability check or
  a route-level bug will not show up. This photographs layout, typography, RTL and labelling.
- Nothing runs in a Next runtime: `next/headers`, `next/navigation`, server actions and route
  middleware are not available, and the page's own default export is not mounted.
- The source lives in the tree; the output does not. `panel.css`, `bundle.js`, `admin-bundle.js` and
  `capacity-bundle.js` are generated and gitignored by path, so a fresh clone runs the harness from
  the committed source and produces them on the spot.

### The light-theme sweep (`light-entry.tsx`, `shoot-light.cjs`)

Mounts any component or page by path with no props and a fetch stub whose payload is empty at every
depth, so the empty state paints. List the paths one per line, then:

```bash
cd apps/web
node render-preview/light-targets.mjs LIST      # writes light-targets.ts
./render-preview/build-light.sh                 # panel.css + light-bundle.js
BROWSER_RENDER_CHROME=/usr/bin/google-chrome node render-preview/shoot-light.cjs \
  --targets LIST --out DIR --json RESULT.json   # --dir BUILD_DIR to photograph an older build
```

Both modes get `data-theme="atelier"` on `<html>`. It prints, per target, whether it mounted (a throw is
"not mounted", never clean) and how many text elements fall under 3:1 and 4.5:1 against the colour they
are really painted on, composited through translucent ancestors. Elements on a gradient are flagged
`unresolved` in the JSON. Dark fingerprints (`fp`) are noisy while a transition runs; compare
alpha-bearing entries only.
