# Render harness (apps/web/render-preview)

Why it exists: `next dev` cannot run on a 2 GB box. Turbopack (the Next 16 default) panics on
`node:dgram` while compiling any app route; `next dev --webpack` dies with "Reached heap limit".
So this harness photographs real components in Chromium without a server.

Two commands do everything. One builds an entry, one photographs it:

```bash
cd apps/web
node render-preview/build.mjs billing-screen     # panel.css + billing-screen-bundle.js
node render-preview/shoot.mjs --preset billing-screen --out /downloads
```

Before RV-10 this was five hand-copied esbuild flags per entry in this file and 20 `shoot-*.cjs`
runners each copied from the last, which is how four of them ended up never shooting 360 and how
`/schedule` never got a runner at all. The flags live in `build.mjs`, the shots in `presets.mjs`, and
one script (`shoot.mjs`) runs them.

## Building an entry

`build.mjs` compiles `panel.css` first (the app's real Tailwind output), then the entry:

```bash
node render-preview/build.mjs <entry>...     # one or more entries
node render-preview/build.mjs --all          # every entry (every entry and generator)
node render-preview/build.mjs --list         # what the entries are
node render-preview/build.mjs <entry> --no-css   # skip Tailwind when panel.css has not changed
```

A browser entry is `<name>-entry.tsx`, bundled into `<name>-bundle.js` next to it (`browser-entry.tsx`
writes `bundle.js`, which `reader.html` loads). Every bundle gets the same aliases
(`next/link`, `next/navigation`, `@/lib/transport`), the same `process` stub and the same externals, so
a component that imports a Next runtime or the hub worker fails at bundle time rather than in a shot.

| entry            | bundle                     | what it photographs                                                     |
| ---------------- | -------------------------- | ----------------------------------------------------------------------- |
| `browser`        | `bundle.js`                | the reader, via `reader.html`                                           |
| `billing`        | `billing-bundle.js`        | `BillingSettings`                                                       |
| `billing-screen` | `billing-screen-bundle.js` | `/billing` and `/settings/billing` in states                            |
| `admin`          | `admin-bundle.js`          | the admin console settings page                                         |
| `capacity`       | `capacity-bundle.js`       | `/diagnostics/capacity`                                                 |
| `exam-a11y`      | `exam-a11y-bundle.js`      | the exam sitting screen and pre-start sheet                             |
| `layering`       | `layering-bundle.js`       | the three layering screens                                              |
| `lock`           | `lock-bundle.js`           | the app lock screen                                                     |
| `page`           | `page-bundle.js`           | `/settings/billing` as a whole page                                     |
| `practice`       | `practice-bundle.js`       | `/practice` in the states #1318 ships                                   |
| `public-reader`  | `public-reader-bundle.js`  | `/p/<token>` as a stranger sees it                                      |
| `schedule`       | `schedule-bundle.js`       | `/schedule` and its overdue pill                                        |
| `settings`       | `settings-bundle.js`       | every `/settings/*` route's own page, `?route=<name>`, API answers 503  |
| `support`        | `support-bundle.js`        | the support panel                                                       |
| `tax`            | `tax-bundle.js`            | the tax panel                                                           |
| `usage`          | `usage-bundle.js`          | the billing usage section                                               |
| `system`         | `system-bundle.js`         | 40 system/admin/diagnostics pages, API answers 404 (`shoot-system.mjs`) |
| `sweep`          | `sweep-bundle.js`          | the pale-text sweep: every swept class pair, old beside new (`shoot-sweep.mjs`) |
| `nav`            | (generator)                | the navigation rail, tab bar and sheet                                  |
| `diagnostics`    | (generator)                | the four diagnostics panels, two languages                              |

## The pale-text sweep (`sweep`)

`fix/pale-text-tokens` replaces 21 raw 100/200 status steps used as text with the design-system
tokens. A class swap is the change that looks right in a diff and wrong on a panel, so this entry
photographs it two ways: `?studio=classes` puts all 21 pairs on one page, old class on the left and
the token on the right, each on the surface its call site gives it; `?studio=socratic|pretesting|constellation|mindmap|breathing`
mounts the studio that holds those rows so the fix is seen where it lands.

```bash
node render-preview/build.mjs sweep
node render-preview/shoot-sweep.mjs --out /downloads/sweep            # all studios, dark and light
node render-preview/shoot-sweep.mjs --studios classes --themes light   # one frame
```

`shoot-sweep.mjs` writes `sweep.json` beside the frames: for every pair, the painted text colour,
the composited surface and the contrast ratio, plus every element on the page whose text lands under
3:1. Colours are read back through a 1x1 canvas because this Chromium resolves the tokens to
`oklch()`, which a regex over `rgb()` silently reads as `null`. Both modes carry
`data-theme="atelier"` on `<html>`, the way `app/layout.tsx` sets it: a light frame without the
palette is not the app.

The two generators are Node scripts that render static HTML with `renderToStaticMarkup`; `build.mjs`
runs them with tsx, once per variant. `diagnostics` was stale until S40: `payloads.ts` lacked
`PlatformProbePanel`'s `exposure`, `boot`, `systemRoute` and `digest` blocks, so `entry.tsx` threw before
it wrote a shell. It runs again and `--all` includes it; its shells are committed, so a change to the
panels or to `payloads.ts` means re-running it and committing the new shells.

## Shooting a shot

```bash
node render-preview/shoot.mjs --preset <name> [--out DIR] [--widths 360,1280] [--themes light,dark]
node render-preview/shoot.mjs --list        # the port table below
node render-preview/shoot.mjs --all         # every preset, in order
node render-preview/shoot.mjs --page schedule.html --widths 360,1280 --themes light,dark
```

Flags that describe a shot: `--page`, `--state` (comma-separated), `--query` (template with
`{state}`/`{theme}`), `--widths`, `--themes`, `--theme-mode`, `--settle`, `--wait-for`, `--out`,
`--name` (template with `{state}`, `{width}`, `{theme}`, `{index}`), `--no-full-page`, `--rtl`,
`--lang`, `--reduced-motion`, `--base` (an http server instead of `file://`), `--storage-state`,
`--palette`, `--json`.

Every shot prints what decides the layout, the same numbers the old runners printed: whether the
document scrolls sideways, the width of each table, the frame's own `bg=` and `panel=` pixels, the
preset's own probe, and any console or page error. It exits non-zero on a sideways scroll or a
failed check, so a shot can gate a lane.

A full-page screenshot is not a real viewport at its bottom: fixed chrome is painted at the viewport position while the page content is extended, so a long full-page PNG can place the fixed bottom bar over content even when a person can scroll that content clear of it. Check the actual viewport at maximum scroll before filing an overlap. For example, the course catalogue at 390×844 has document height 920px and max scrollY 76px; at that position the last card ends at y=731.6px and the fixed nav starts at y=787px, leaving 55.4px clearance. The full-page frame looked overlapped, but the viewport capture confirmed no obstruction.

`bg=` and `panel=` are read back from the PNG the shot just wrote: `bg` is the most common pixel of
the picture and `panel` the pixel at the centre of the first `.panel` box (no `.panel`, no `panel=`).
They used to print `--hub-bg`/`--hub-panel`, which are tokens: `--hub-bg` resolves on `:root` in both
modes, so a light frame that painted cream `rgb(253, 253, 251)` was reported as `bg=#181715`, and a
lane read that as a palette that did not invert. A field that says `bg=` has to come from the pixels
the frame ends up with.

### The port table

Each old runner is now a preset; its `.cjs` path is kept as a wrapper, so anything that names it still
works. `node render-preview/shoot.mjs --preset <name>` is the equivalent invocation.

| old runner                 | preset           | what it photographs                                  |
| -------------------------- | ---------------- | ---------------------------------------------------- |
| `shoot.cjs`                | `diagnostics`    | the four diagnostics panels, en and ar, 1280 and 390 |
| `shoot-admin.cjs`          | `admin`          | the admin console settings page, 360 and 1280        |
| `shoot-capacity.cjs`       | `capacity`       | `/diagnostics/capacity`, 360 and 1280                |
| `shoot-tax.cjs`            | `tax`            | the tax panel, 360 and 1280, both modes              |
| `shoot-exam-a11y.cjs`      | `exam-a11y`      | the exam sitting screen and pre-start sheet, Arabic  |
| `shoot-billing.cjs`        | `billing`        | `BillingSettings`, 1280 and 360                      |
| `shoot-billing-screen.cjs` | `billing-screen` | five `/billing` and `/settings/billing` states       |
| `shoot-public-reader.cjs`  | `public-reader`  | guest off, live and ended, with the contrast ratios  |
| `shoot-practice.cjs`       | `practice`       | card, suspended, empty; then the revealed answer     |
| `shoot-layering.cjs`       | `layering`       | toolbar, dialog, settings                            |
| `shoot-lock.cjs`           | `lock`           | the lock screen, both languages                      |
| `shoot-support.cjs`        | `support`        | the support panel, both languages                    |
| `shoot-usage.cjs`          | `usage`          | the billing usage section                            |
| `shoot-page.cjs`           | `page`           | `/settings/billing` as a page                        |
| `shoot-reader.cjs`         | `reader`         | `/reading/book/<id>` on a running dev server         |
| `shoot-reader-harness.cjs` | `reader-harness` | the reader harness, scroll and paged                 |
| `nav-shoot.cjs`            | `nav`            | the navigation rail, tab bar and sheet               |
| `page-shots.cjs`           | `page-sections`  | the delivery and rules sections on their own         |
| `measure-contrast.cjs`     | `contrast`       | the contrast of two labels on the admin page         |
| — (missing until RV-10)    | `schedule`       | `/schedule` and its overdue "Move to today" pill     |

`shoot-focus-plan.cjs` is not ported: section 2 owns the focus-plan entry and shell. It is one of the seven runners below.

### Runners that are not presets

Seven `shoot-*.cjs` runners have no preset: they were written after RV-10, or they cover a surface
the port table does not reach. Each one sets its own viewport, so a frame from any of them can be
compared against a width the app ships to, and each stays a `.cjs` because `RUN.md` and
`docs/renders` name its path. `node render-preview/shoot.mjs --list` is the list of what is ported;
this is the list of what is not.

| runner                      | widths             | what it photographs                                                  | why it is not a preset                                      |
| --------------------------- | ------------------ | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| `shoot-focus-plan.cjs`      | 1280, 360          | the focus-plan entry, ar and en                                      | section 2 owns that entry and shell                         |
| `shoot-operator.cjs`        | 1280, 360          | the operator areas harness, light and dark, en and ar                | its own entry, fixtures and bundle (see above)              |
| `shoot-reading-parts.cjs`   | 360, 1280          | the empty states and the highlight legend, both languages and modes  | it fails the run on the words it reads back, not the pixels |
| `shoot-s5-rv5a.cjs`         | 360, 1280          | the reader find-in-document panel: a query, the list, the second hit | needs `s5-rv5a-search-bundle.js` built first                |
| `shoot-settings-drawer.cjs` | 390, 667x375, 1280 | the settings drawer inside the real shell                            | the drawer is a phone surface, see below                    |
| `shoot-shortcut-sheet.cjs`  | 360, 1280          | the shortcut sheet in the tab, desktop and phone shells              | three shells in one run, with an overflow check at 360      |
| `shoot-wlc.cjs`             | 360, 1280          | the first-reading surface with the stored choice applied             | needs `wlc-bundle.js`, and checks the choice wrote through  |

`shoot-settings-drawer.cjs` does not shoot 360 on purpose: the drawer is a phone-only surface
(`md:hidden`), so it is photographed at 390 and at 667x375 in landscape, and the 1280 frame is a
negative control that asserts no dialog mounts at that width. That frame is evidence for the rule,
not a layout shot.

### A stub is a claim about the app

An entry that answers `fetch` is asserting an app state. Answer a body the real handler can produce,
or say in the preset which state it is faking. Three of the four harness defects this tree has had
came from a stub answering something the app never sends: `{}` where a snapshot belongs (drawn as a
failed read, so `billing-screen`'s `empty` shot carried a red banner the app never showed), a missing
answer where a shape belongs, and a body shape that only the populated state returns. The frame looks
the same either way, which is exactly why the stub cannot be the source of the claim.

States are part of the preset, not the flag list. `billing-screen` is
`?screen=billing&state=empty|populated|refused` and `?screen=settings&state=locked|editable`;
`public-reader` is `?state=guest-off|guest-live|guest-ended`; `practice` is
`?state=card|suspended|empty`.

### Adding a shot

1. Write `<name>-entry.tsx` and `<name>.html` (the shell links `panel.css`, any fixtures script, and
   `<name>-bundle.js`).
2. `node render-preview/build.mjs <name>`.
3. Add a preset to `presets.mjs`: page, states, widths (360 and 1280 unless the screen is a rail),
   themes, `themeMode`, settle, the probe that makes the shot worth taking, and a `check` if the shot
   should fail loudly.

## Measuring a colour: three rules

1. **Build from `origin/main`, and record the commit.** A harness measures the working tree, so a
   checkout that is a few commits behind measures a page nobody is shipping. Run `git fetch`, check
   out `origin/main` (or say which commit you built from), and print it with the numbers. Two colour
   claims once came from trees older than main and were wrong in both directions.
2. **Put the palette on `<html>`.** The app's default is `class="dark" data-theme="atelier"`
   (`app/layout.tsx`), and every palette carries its own accent: calm `#4f46e5` (indigo), atelier
   `#a9583e` (terracotta), sunset `#c2410c`, blossom `#db2777`, midnight `#7c3aed`, forest `#047857`,
   ocean `#0369a1`. A dark render with no `data-theme` is **calm**, not the app. `--theme-mode` says
   which of those a preset means: `atelier` (class plus `data-theme` in dark, neither in light),
   `class` (the class only, the calm palette both ways), `both` (`data-theme` in both modes),
   `palette` (`--palette <name>` in both modes), `query` (the shell reads the mode from its URL),
   `none`.
3. **Read the computed colour, not the class string.** `getComputedStyle(el).color` and
   `.backgroundColor` after the palette is applied, resolved through a canvas (this Chrome returns
   `oklch()`), with element `opacity` composited in. A class string says what someone meant; the
   computed value says what a reader sees.

Mode note: the app's default is `class="dark" data-theme="atelier"` (`app/layout.tsx:117-120`), and
the palette is a separate axis from light and dark. `THEME_INIT_SCRIPT` (`app/layout.tsx:112`) and
`applyThemePreference` (`src/components/ThemeSync.tsx:51-64`) write only the `dark` class,
`theme-e-ink` and `color-scheme`; `data-theme` is set from the stored palette with `atelier` as the
fallback (`ThemeSync.tsx:146`, `DEFAULT_PALETTE` in `src/lib/palettes.ts:14`), and nothing in the app
removes it. So the app's light mode is the user's palette on a light surface: atelier is cream with
the terracotta accent (`#a9583e`) in both modes. A frame with no `data-theme` is the `calm` palette,
which a person only sees if they pick it, so `--theme-mode none` and `--theme-mode class` render
light frames the app's default never shows. Use `--theme-mode both` (or `palette`) for anything that
will be compared against the app.

### /settings/operator, the areas and the break-glass panel (S6-AK)

`operator-entry.tsx` mounts `OperatorAreas` with the `s6ak-operator-areas` lane merged into the
live catalogs (the lane ships unregistered until the integrator applies it), the locale and theme
from the query string: `?theme=light|dark&lang=en|ar`. `fixtures-operator.js` populates every
panel: a failing runbook check, secrets inventory gaps, a due rotation rehearsal and two grants,
one used and one not. Build into `operator-bundle.js` with the same esbuild line as the billing
entry, then:

```bash
BROWSER_RENDER_CHROME=/usr/bin/google-chrome node render-preview/shoot-operator.cjs --out /downloads
```

The runner shoots 360 and 1280, light and dark, en and ar, and prints sideways scroll, raw
untranslated `s6ak.` keys, controls under 44px tall and overflowing elements.

## What is in here

- `build.mjs` — the esbuild/Tailwind command, once, for every entry.
- `shoot.mjs` — the runner: launch, theme, probe, screenshot, exit code.
- `presets.mjs` — one entry per shot: shell, states, widths, modes, probe, checks.
- `shoot-port.cjs` — what the old `shoot-*.cjs` paths call to reach the preset.
- `build-css.mjs` — compiles the app's real Tailwind/PostCSS output to `panel.css`.
- `browser-entry.tsx` — mounts a component that reads from react-query; seeds the cache with
  `client.setQueryData([...])` so `useQuery` returns synchronously.
- `billing-entry.tsx` — mounts a component that fetches in `useEffect`; the html stubs `window.fetch`.
- `stub-transport.ts` — stands in for `@/lib/transport` (`apiGet`/`apiSend`/`apiDownload`/`hubFetch`
  over plain `fetch`), so the bundle never pulls in the hub worker, better-sqlite3 or `node:fs`.
- `stub-link.tsx`, `stub-navigation.ts` — stand-ins for `next/link` and `next/navigation` outside the
  Next runtime.
- `fixtures-reader.js`, `fixtures-billing.js`, `fixtures-overview.js`, `fixtures-usage.js`,
  `support-fixtures.js` — fixture payloads per shell.
- `seed-book.ts` — seeds a book + two unplaceable marks into a throwaway `LEARNING_HUB_DB`
  (`npm run db:push`, `npm run db:seed`, then `LEARNING_HUB_DB=/tmp/x.db npx tsx render-preview/seed-book.ts`).

## What a shot may claim about a write

A picture taken after a click proves the page drew something. It does not prove the write happened.
Whether a request went out, and what it carried, is the only thing every stub can back, so a preset
that presses a write control or checks for "saved", "applied", "deleted", "added" or "accepted" must
declare the requests it asserts (`write-proofs.mjs`):

```js
writes: [
  {
    state: 'delete',
    method: 'POST',
    path: '/api/cards/bulk',
    where: (body) => body.mode === 'apply' && body.action?.action === 'delete',
  },
]
```

`shoot.mjs` reads the page's recorded requests after the shot and fails the run when a declared write
was never sent, was refused (400 or above) or did not match `where`. A preset with a write control and
no `writes` is refused before it shoots; one that makes no write claim says `readOnly: true`.

Say in a report only what the stub behind it can back:

| the fixture behind the page      | the run can claim                                                             |
| -------------------------------- | ----------------------------------------------------------------------------- |
| answers every request one body   | the page rendered. Nothing about any request                                  |
| records requests, holds no state | "the page sent `POST /api/x` with this body". Not that anything changed       |
| records and holds state          | the above, and "the next read showed the change" for the collections it holds |

The two sweep transports follow this. `stub-transport-full` holds `POST` (append), `PATCH`/`PUT` (merge
by id) and `DELETE` (remove) and records every call; a write for an id it does not hold is a 404 and an
upload is a 501. `stub-transport-lenient` answers reads with a placeholder but records and refuses
every write with a 501, so a placeholder can no longer stand in for a save. Both expose
`globalThis.__sweepServer.calls()`. A fixture of your own exposes its log as `window.__harnessCalls`.

### What a mutation proof must assert

> A mutation proof asserts the stub's row changed, not that the UI accepted a response.

The table above sorts a fixture by what it can back. This is the rule that follows from it, and the
one to read before writing a check that says something was saved.

A fixture that answers a constant proves nothing about a write, however green its check. When
`POST /api/x` returns the same object for every body it is sent, two different writes are
indistinguishable, so "the page saved it" and "the page drew the object the fixture handed it" are
the same observation. The proof exists only when the fixture holds rows and the check reads them
back. In practice: a fixture that answers `{ ok: true }` to a write can back "the request went out",
never "the row moved".

An entry satisfies the rule by holding rows, appending on create, merging by id on update, returning
what the write left behind on the next read, and exposing the rows to the probe. That is the issue's
checklist in its own words; the entry to copy in this tree is `cards-entry.tsx`. Its `cards` array is
what every read answers from, the POST builds the new row from the request body and puts it at the
front of that array (`cards-entry.tsx:185`), so the next `/api/cards/browser` read carries the card
that was typed, and `window.cardsHarness` exposes the rows and the call log
(`cards-entry.tsx:112-115`). A check written above it can say what happened, not only what was sent.

- `arena-3d-entry.tsx` and `dashboard-entry.tsx` follow it: the arena settles a run from the
exchanges the page sent and answers a later history read with that run, and `agenda-skip` removes the
row `/api/dashboard` answers from instead of answering `{ ok: true }` and leaving the row in place.
- Not `timer-entry.tsx`, whatever an older note says: it holds no rows. Its POST answers the constant
at `timer-entry.tsx:77` and its GET answers the fixed array at `timer-entry.tsx:82-87` that the POST
never touches, so a proof written above it would be a proof about the fixture. `boards` has no
render-preview entry at all.
- `deck-save-failure-entry.tsx` is a deliberate failure fixture: a PATCH matched on URL and body so
the save-failure path can be exercised. It gets a note saying so, not a row store.

A preset that asserts a write still declares it under `writes`. The store is what lets its check say
more than that the request went out.

## Limits worth knowing

- No HTTP layer is exercised: the transport stub means a broken handler, a missing capability check or
  a route-level bug will not show up. This photographs layout, typography, RTL and labelling.
- Nothing runs in a Next runtime: `next/headers`, `next/navigation`, server actions and route
  middleware are not available, and the page's own default export is not mounted.
- `panel.css` and the bundles are generated. `apps/web/.gitignore` names some of them
  (`bundle.js`, `admin-`, `capacity-`, `billing-screen-`, `public-reader-`, `practice-`, `schedule-`,
  `focus-plan-`, `exam-a11y-bundle.js`); the rest (`billing-`, `layering-`, `lock-`, `page-`,
  `support-`, `tax-`, `usage-bundle.js`) are not ignored yet, which is how a 7 MB `tax-bundle.js`
  ended up committed. Add them to that file rather than committing a bundle.
- The `admin` shot renders an empty page: `AdminConsoleSettingsPage` throws
  (`Cannot read properties of undefined (reading 'find')`) against the shell's fixtures, so the probe
  reports `rootEmpty: true`. The fixture, not the runner, is what needs the fix.

## S4-S64: SkillsHUD and ToulminArgumentHUD

```bash
node render-preview/build.mjs s64
node render-preview/shoot-s64.mjs /tmp/s64 skills-hud toulmin   # 16 shots, each machine-checked
node render-preview/shoot-s64.mjs /tmp/s64 skills-studio        # the whole SkillsStudio page, 8 more
```

`s64-entry.tsx` wraps its views in a `QueryClientProvider` built from the app's own `QUERY_DEFAULTS`
(what `components/Providers.tsx` creates), so `SkillsStudio`'s `useQuery`/`useMutation` mount; the
shooter answers `/api/*` with 404. Views: `skills-hud`, `skills-studio`, `toulmin`; `?lang=ar` for RTL.
`fixtures-s64.ts` holds a complete Toulmin graph (claim, two grounds, warrant, backing, qualifier,
rebuttal) parsed through the engine's own schema. The shooter checks page errors, raw keys, overflow,
targets under 44px, contrast under 4.5:1 (alpha composited, animation off) and Latin words on the
Arabic page.

## Arabic face

`build-css.mjs` declares the five faces `app/layout.tsx` asks `next/font` for, reading the woff2 files out of
`fonts/` and defining `--font-heading`, `--font-body`, `--font-serif`, `--font-arabic` and
`--font-arabic-naskh` on `:root`, so every shell shoots in the app's real type instead of a fallback stack.

**All sixteen weights and their five licences are committed under `render-preview/fonts/` (SIL OFL 1.1 each,
checked per face).** They used to be fetched from a CDN at build time; that fetch is gone, so a build needs
no network. A missing face now **fails the build** and names the files it wants. That is deliberate: a build
that silently substituted a system stack produced frames that looked entirely correct and were the wrong
type, and nothing in the frame said so. When you know you are taking a fallback frame, ask for it:
`node build-css.mjs --allow-missing-fonts` (or `node build.mjs --allow-missing-fonts`), and the frame's
`documentElement.dataset.fonts` will read `fallback:<faces>` rather than `real`.

Shoot scripts wait on `document.fonts.ready` immediately before every screenshot, so a frame is never taken
while a face is still loading - the right family at the wrong weight is the same silent-fallback shape one
layer down. Check a shot with `document.fonts` if in doubt. Same mechanism as section 6 (`87e025b6`).

### The reader's find-in-document panel (S5-RV5A)

`s5-rv5a-search-entry.tsx` mounts the real `DocTextSearch` with a stubbed search answer; `?locale=ar|en`,
`?theme=dark|light` and `?state=mixed|scan|none|stale` pick the state. Build it with the esbuild command
above (entry `s5-rv5a-search-entry.tsx`, outfile `render-preview/s5-rv5a-search-bundle.js`, which is not
committed), then `node render-preview/shoot-s5-rv5a.cjs`. It writes 360 and 1280 shots in both themes and
both languages to /downloads, clicks a hit, and exits non-zero on a raw key, a page error or overflow.

## Stubbing a page's own reads, and why the obvious way fails

`pages-entry.tsx` installs its own `window.fetch` stub at module scope. A stub you inject before the
document loads is therefore replaced, silently, by the harness's own: the page renders the 404 failure
path when you meant to photograph a loaded state, and the frame looks plausible enough that you draw the
wrong conclusion from it. Two renders were spent learning this.

To photograph a state that needs data, override `window.fetch` **after** the page mounts, then trigger
the read the way a person would - type into the field, press the control - and wait for the settle.
`page.evaluate` with a `Response` payload is enough; the harness's other stubs keep answering everything
else.

## A shooter whose theme looks stuck in dark

Symptom: you ask for light and dark, you get two images, and both are dark. Or both are the same
palette with the accent from the other one. The frames are the evidence here, so `md5sum` the pair
before you send it: two identical files mean one theme, whatever the run printed.

Cause, most of the time: the theme was set before the bundle ran. `page.addInitScript` runs at
document start, the harness bundle mounts React afterwards and re-asserts its own class on the
document element, and the theme you set is overwritten before anything paints. Nothing errors, and
the script happily reports the theme it asked for.

Fix: set the mode and the palette after first paint, the way `shoot.mjs` does it.

```js
await page.goto(url)
await page.waitForTimeout(500)
await page.evaluate((t) => {
  document.documentElement.classList.toggle('dark', t === 'dark')
  document.documentElement.setAttribute('data-theme', 'atelier')
  document.documentElement.style.colorScheme = t === 'dark' ? 'dark' : 'light'
}, theme)
```

Related traps, same family, all found the hard way: a harness page with no `data-theme` loses the
palette entirely, because `--ac-strong` is declared per palette and not on `:root`, so buttons fall
back to Tailwind's literal indigo; and a bundle rebuilt from the wrong source photographs the wrong
page, so a "before" and "after" pair can come out identical while the run itself looks clean.
