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
