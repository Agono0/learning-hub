# Rendering a component in a real browser

`scripts/browser-render.mjs` renders a component from this tree in real Chromium, presses real keys, and exits non-zero when what a person would see or feel stops being true. It exists because two questions an RTL or keyboard fix turns on cannot be answered in the DOM test environment:

- **Which way does this text run?** happy-dom returns `ltr` for everything, including an element with an explicit `dir="rtl"`, so a test there has to stub the answer.
- **Did the box scroll?** happy-dom has no layout: `scrollHeight` and `scrollTop` stay 0, so a PageDown cannot be measured at all.

Both are answered in Chromium with nothing stubbed.

## Running it

```bash
npx playwright install chromium          # once per box
node scripts/browser-render.mjs apps/web/tests/browser/windowed-list-keyboard.mjs
```

`npm run browser:render -- <spec>` does the same thing. Several specs can be passed in one run. `--out DIR` moves the screenshots (default `.artifacts/browser-render/`, gitignored) and `--headed` shows the window.

**What the install costs, measured on a 2 GB Linux box:** 125.7 MB for the headless shell, about 14 seconds. No sudo, no display, no system libraries missing. Node 22. `@playwright/test` is already a devDependency of `apps/web`; only the browser binary has to be fetched.

## Writing a spec

A spec is a module with a default export. `entry` is a component file path from the repo root; it renders into `#root`.

```js
export default {
  entry: 'apps/web/tests/browser/entries/windowed-list.tsx',
  viewport: { width: 1000, height: 600 },
  steps: [
    {
      name: 'PageDown scrolls the list and focus stays on it',
      run: async ({ page, check }) => {
        await page.keyboard.press('PageDown')
        const top = await page.evaluate(() => document.querySelector('[role="list"]').scrollTop)
        check(top > 0, `scrollTop stayed at ${top}`)
      },
    },
  ],
}
```

`check(condition, message)` records a failure and keeps going, so one run reports every broken assertion rather than the first. Each step gets a screenshot, pass or fail, and a console error on the page counts as a failure too. The process exits 1 if anything failed. A step that waits for the page to reach a state uses `waitFor(page, { read, ok, expected })` rather than `page.waitForFunction`: the bare wait throws `Timeout 15000ms exceeded`, which names nothing, while `waitFor` throws with the value the page did reach, so the red says which behaviour was lost.

Two examples ship with it: `apps/web/tests/browser/table-block-direction.mjs` (an Arabic cell's arrow keys in a right-to-left table) and `apps/web/tests/browser/windowed-list-keyboard.mjs` (the task list scrolling from the keyboard).

## What a mutation proof must assert

A mutation proof asserts the stub's row changed, not that the UI accepted a response.

The stub holds rows. A write appends or merges by id, a later read returns what the write left behind, and the entry exposes those rows to the probe (`window.__timer.sessions()` and friends). A proof that only checks the toast, the spinner stopping or an `{ ok: true }` reply proves the request was accepted. It cannot tell "the request was right" from "the thing happened", and with canned ids it cannot tell two records apart at all. Where a page's writes matter, give its entry a row store and an id merge before writing the proof.

## What it does not prove

- **Not how a page looks.** The harness does not load the app's Tailwind stylesheet. Layout, CSS direction and key handling are real; the styling is not. It is evidence about behaviour, not about appearance. Do not read a screenshot from it as a design review.
- **Not translated.** Entries pass `t = (key) => key`, so the toolbar in a screenshot reads `editor.block.table.deleteCol`. That is the harness having no translator, not a missing catalog entry. Do not file a bug about untranslated buttons.
- **Not the whole app.** It renders one component, not a route. Booting the app itself is a different job: `next dev` compiling `/tasks` is killed on a 2 GB box (the log stops at "Compiling /tasks ..." with no error and the process is gone), so a full page render needs a production build and enough memory.
- **Not a CI gate.** Nothing runs this automatically.

## Running a route sweep on a box that can serve one

The database a served run needs is built once:

```bash
npm run db:push   # Schema ready at data/learning-hub.db (723 tables, migration v732)
npm run db:seed   # quotes 127, achievements 28, distraction_apps 6, mnemonic_tables 20
```

Then, on a box that compiles a route in under a minute:

```bash
node tests/ui/setup/with-test-server.mjs          # serves http://localhost:3100
node scripts/ux-shots.mjs http://localhost:3100  # 360 and 1280, dark and light
```

`ux-shots.mjs` takes the base URL as its first argument and defaults to `http://localhost:3000`, so the port the test server uses has to be named.

**Measured limit, 2026-12-06, on a 1993 MB / 1 CPU box.** The server answers `Ready in 437ms`, then prints `Compiling instrumentation Node.js ...` and `Compiling / ...` and does not answer a request for `/` within 97 s (`node fetch`) or 100 s (`curl`). A route sweep cannot run there inside a command window, which is the same wall the section above describes from the other direction. A production build is further away than the dev compile that already dies.

**Route queue for a sweep of the 2026-12-06 landings**, newest first, from the last 40 merges: `/weakness`, `/graph`, `/reading`, `/settings`, `/`, `/tasks/finish-day`, `/backup`, `/share/plan`, `/review`, `/tasks`, `/tasks/projects`, `/tasks/projects/detail`, `/tasks/tags`, `/tasks/tags/detail`, `/courses/catalogue`, `/focus`, `/courses/preview`, `/courses/authoring/outlines`.

## When the harness cannot bundle a component

A fresh `npm install` resolves this repo's lockfile, but two of its dependencies ship no ESM build
in some boxes: `framer-motion` and `lucide-react` arrive with `dist/cjs` only, and their
`package.json` still points `import` at `dist/es`, which is not there. The failure reads
`Failed to resolve entry for package "framer-motion"` at `src/motion/index.ts`, which looks like a
broken component and is not one. Until the install carries the ESM files, give the spec an alias:

```js
alias: {
  'framer-motion': 'node_modules/framer-motion/dist/cjs/index.js',
  'lucide-react': 'node_modules/lucide-react/dist/cjs/lucide-react.js',
}
```

`alias` paths resolve from the repo root, so the same two lines work from any spec.

A frame from this harness proves content and direction, never spacing or layout: the app's Tailwind
stylesheet is not loaded, so panels run edge to edge and controls overlap. Read the text and the
direction, not the geometry. And assert a known string from the catalog before trusting a frame
labelled Arabic: a harness entry that never loads the catalog chunk flips `dir` to `rtl` while every
string falls back to English, which looks like a translation bug and is an entry bug.

## The browser binary

Playwright's own Chromium is **not** installed on these boxes, so a fresh worktree fails every shoot with
`Executable doesn't exist at .../chromium_headless_shell-<rev>/chrome-headless-shell-linux64/chrome-headless-shell`.
Two routes work, and both are in use:

- `npx playwright install chromium-headless-shell` (about 2 MB of download; installs into
  `~/.cache/ms-playwright` and the harness then finds it on its own), or
- point the harness at the system browser: `BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs <spec>`.

Do not read the launch error as a broken spec: it is a missing binary.

## Shoot with the app's stylesheet, or the frame proves nothing about layout

A spec with no `css` entry renders unstyled DOM: every Tailwind class and token in the component does
nothing, so rows collapse into one inline run, text slides under buttons, and a correct row looks
broken. That mistake cost a round on #3811: the row was fine, the frames were naked.

Build the stylesheet once per worktree, then name it in the spec:

```sh
node apps/web/render-preview/build-css.mjs      # writes apps/web/render-preview/panel.css (git-ignored)
```

```js
export default {
  entry: 'apps/web/tests/browser/entries/page-trash-restore.tsx',
  css: ['apps/web/render-preview/panel.css'],
  // ...
}
```

Then a frame shows what a person sees. Without it, say in the PR body that the frame proves content,
direction and text runs only, not layout.
