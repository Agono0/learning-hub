# Audit render harness

Photograph one real page from `apps/web/app` in its **loaded** state, in both themes, without the
app shell. The page's own code and the app's own stylesheet are used; only the edges are replaced:
transport, the client API modules, `next/navigation`, and the motion surfaces.

Without the stubs a page that fetches through `apiGet` photographs a failure Callout, which is how a
page with a broken layout can pass an audit.

## Running a render

From `apps/web`:

```sh
node scripts/audit-render/build.mjs /sites /tmp/sites-render
node scripts/audit-render/shoot.mjs /tmp/sites-render 1280:900:en:light 1280:900:en:dark
```

`build.mjs` bundles the route into `outDir/app.js` plus `app.css` and `index.html`; `shoot.mjs`
opens it in Chrome at each `<width>:<height>:<lang>:<theme>` and writes
`<lang>-<theme>-<width>-<state>.png` beside it, printing a report per shot (button labels, visible
text, shape count, body height). Read the report, then look at the pixels: a passing build and a
text dump are not proof of layout.

## What gets replaced

| Module                                                 | Stub                | Why                                                                                  |
| ------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------ |
| `@/lib/transport` and its relative imports             | `shim-transport.ts` | answers reads from `FIXTURES` so the page renders loaded                             |
| `@/lib/*-api`                                          | `shim-api.ts`       | the client API modules (`sitesApi`, ...) resolve fixtures through the transport stub |
| `next/navigation`, `next/link`, `next/image`           | `shim-next-*.ts`    | the page is rendered outside the router                                              |
| `MotionSurface`, `MagneticPress`, `MotionItem`         | `shim-motion.tsx`   | layout-neutral: no entrance animation to photograph mid-flight                       |
| `node:*`, `better-sqlite3`, `ts-fsrs`, `@tauri-apps/*` | empty module        | server-only imports the browser bundle cannot carry                                  |

## Resolve rules

Both rules must come before the catch-all `^@\/` rule, or the real module wins and the render
photographs an error state:

```js
b.onResolve({ filter: /^@\/lib\/transport$/ }, () => ({
  path: path.join(here, 'shim-transport.ts'),
}))
// Relative imports of the transport too: '@/lib/active-workspace' does `import ... from './transport'`,
// and a page that resolves its workspace that way photographs "the workspace did not load".
b.onResolve({ filter: /^\.\.?\/transport$/ }, (a) =>
  a.importer.includes('/src/lib/') ? { path: path.join(here, 'shim-transport.ts') } : null,
)
```

## Fixture shape

`FIXTURES` in `shim-transport.ts` is keyed by request path with the query stripped
(`url.split('?')[0]`), and the value is exactly what the route returns: `/api/workspaces` returns
`{ workspaces: [...] }`, while `/api/sites` returns a bare array, because `sitesApi.list` reads
`.sites` off an object but a page that maps the result needs an array. Getting that backwards is the
difference between a page and a blank screen (`(list ?? []).map is not a function`).

An unknown path resolves to `{}`. `apiSend` returns `{ ok: true }`.

Keep fixtures minimal but realistic: arrays with two or three rows and real-looking ids, because an
empty array photographs the empty state and you will not see the layout you meant to check.

## Fixture switches

`SITES_FIXTURE=three` gives the sites API three rows instead of none, for a render that proves a
floating action does not sit on the last row:

```sh
SITES_FIXTURE=three node scripts/audit-render/build.mjs /sites /tmp/sites-full
```

The switch is a build-time `define` (`__SITES_FIXTURE__`), because `process.env` is stubbed to `{}`
in the bundle. Add another one the same way rather than editing a fixture by hand between builds.

## Generated files

`build.mjs` writes `entry.tsx` and `generated-ar-lanes.ts` into `<outDir>/.gen/`, never beside the
harness, so a build cannot dirty a tracked folder.

## Caveats

- Translation keys in a fixture render untranslated. That is the stub, not the page.
- A fixture that does not match the route's response shape renders a plausible-looking but wrong
  page. Check the handler's return type before writing the fixture.
- The shot is at a device scale factor of 2, so a `1280x900` render is a 2560x1800 PNG. Crop in
  image pixels, not CSS pixels.
- Light mode is the unstyled default, so a render that paints its own background on a `div` will
  look dark and hide light-mode defects.
