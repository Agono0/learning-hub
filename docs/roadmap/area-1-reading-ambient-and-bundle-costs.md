**Area 1 of 8 — reading, ambient and the three bundle costs.** Ids here match the index in the issue body; the full text of each task is below, and this is where a PR body copies from.

# Reading and ambient surfaces, and the three shared bundle costs

Scope: the reading cluster (`apps/web/app/reading`, `apps/web/src/components/reading`, `packages/core/src/reading`), the ambient cluster (`apps/web/app/scene`, `apps/web/src/components/ambient`, `packages/core/src/ambient`, `packages/core/src/motion`, `packages/core/src/shells`), and the three costs every route pays: the English message catalogs, the `@learning-hub/core` barrel, and `zod`.

Everything below was read on main at `8a3e1184` (`feat(callers): barrel-only is its own category, and the backlog has a fixed section order (#2066)`). Every number says which instrument produced it. Where a number is a static upper bound, it is called that and is not a browser measurement.

## How to read a task here

Each task carries: the outcome in its title, why it exists (measurement, spec id, consequence), the files and functions to change, what done looks like, how to verify with the before and after numbers, dependencies, and size. Tasks are sized S (one PR, under a day), M (one PR, a day or two), L (several PRs, and the task says how it splits).

Three instruments, and what each one can and cannot see:

- `node scripts/check-route-bytes.mjs --json --top 20` - per-route first-load bytes and a per-route **package breakdown**. This is esbuild 0.28.2 static eager-reach: an upper bound on first-load JS, not a browser figure. The header of that file forbids quoting its numbers as browser bytes, and so does this section. The baseline it compares against is `scripts/route-bytes-baseline.json` (generated 2026-12-03T23:53Z, 253 routes).
- `node scripts/check-perf-budget.mjs` - which heavy packages a route reaches statically, by walking the import graph from the root layout and every page. It only knows the packages listed in `packages/core/src/perf/heavy-modules.json` (13 of them today). It runs without a build and without `node_modules`, so it works on these boxes.
- `node scripts/check-bundle-budget.mjs --json` - real first-load bytes per route from `apps/web/.next/app-build-manifest.json`. It needs a production build, which does not finish on a 2 GB box and runs in CI on main only. This is the only instrument that measures what a browser downloads.

Numbers from `scripts/route-bytes-baseline.json` that the tasks below compare against (raw bytes, static upper bound): median route **4,641 KB**; `/scene` **7,169,098 B** (the heaviest route in the tree); `/reading` **6,364,158 B**; `/reading/book/[id]` **6,344,643 B**; `/reading/highlights` **6,307,786 B**; `/reading/[id]` **3,962,026 B**; `/reading/tools` **132,312 B**. Two routes are waived in that baseline's `accepted` map, each with the removal condition written into it: `/courses/course/progress` at 3,621,236 B and `/notes/graph/history` at 5,512,259 B. Both say the same thing: *"the i18n split - ship the active locale only, then merge lane catalogs lazily. Delete this entry when that lands."* Task BUNDLE-2 is that work; deleting those two entries is part of its definition of done.

---

## BUNDLE-1. Measure what `zod` actually ships before anyone changes an import

**Why it exists.** `zod@4.6.7` is a dependency of six workspaces, 179 files under `packages/core/src` import it, and 738 files under `apps/web` do. The working number for its cost has been "443 KB, of which 258 KB may be locale tables, unconfirmed". I confirmed the static half on 2026-12-04 and the answer is not "may":

- Bundled with esbuild 0.28.2 (the version `check-route-bytes.mjs` pins), minified, `import { z } from 'zod'` produces **443.3 KB (453,911 bytes), 91.2 KB gzip**, and **64 of the inputs are `node_modules/zod/v4/locales/*.js` contributing 257.6 KB** of that total.
- The mechanism is in the package, not in our code: `zod/index.js` re-exports `./v4/classic/external.js`, and that file ends with `export * as locales from "../locales/index.js"`, whose own first line is `export { default as ar } from "./ar.js"` and so on for 64 locales. `v4/index.js`, `mini/index.js` and `v4/core/index.js` all reach the same re-export, so **no import path in zod 4.6.7 avoids the tables**: measured, `zod/mini` is 417.3 KB and `zod/v4/core` is 399.0 KB, each still carrying the same 257.6 KB of locales. 4.6.7 is the newest published version (`npm view zod version`).
- The locale strings really are in the output, not just counted as inputs: the minified bundle contains `znak\u016F`, `bajt\u016F`, `prvk\u016F` (Czech), escaped by the minifier's ASCII charset.

What is **not** measured yet is whether the shipped Next build carries them. The app bundles with Turbopack/webpack, not esbuild, and zod's own `package.json` declares `sideEffects: ['./compile.js', ...]` - a package that claims to be shakeable - so a smarter bundler may drop the namespace. Nobody has looked, and no gate can see zod at all: it is absent from `packages/core/src/perf/heavy-modules.json`, so `check:perf` never reports it, and `check:route-bytes` reports it only inside a per-route package breakdown nobody has read for it.

**What to change.** Nothing, in this task. This task produces the number and records it.

1. `cd apps/web && node scripts/check-route-bytes.mjs --json --top 20 > /tmp/route-bytes.json`, then for every row in `rows`, read `packages` and pull the entry whose package is `zod`. Write the top ten routes by zod bytes into the issue for BUNDLE-5 to consume. Today the expectation from the graph is that five routes carry it (see BUNDLE-5); if the number is non-zero on 250 routes, that is the finding and BUNDLE-5 changes shape.
2. Confirm against a real build. On a box where `next build` fits (CI on main, or the `Production build` job's `next-build` artifact), grep the built chunks for a locale-only ASCII string: `grep -l 'bajt' apps/web/.next/static/chunks/*.js`. A hit proves the tables ship; no hit means the bundler shook them and the 257.6 KB is an esbuild-only artefact. Record which chunk and its size.
3. Add `zod` to `packages/core/src/perf/heavy-modules.json` with `publishedUnpackedKb` from the registry (`https://registry.npmjs.org/zod`, `dist.unpackedSize`) and a `why` that states the measurement, `eagerOn` naming the routes that genuinely need a schema on the client. This is what makes a future client-side import of zod fail `check:perf` instead of silently shipping 443 KB.
4. Add a TD row to `docs/tech-debt.md` next to TD-14 (the unmeasured-barrel item), carrying the esbuild figure, the real-build figure, and the condition that would start the work.

**Done looks like.** The issue has one table: route, zod bytes (esbuild upper bound), zod bytes (real build, or "not measured, and why"), and one sentence saying whether the locale tables ship.

**Verify.** `node scripts/check-perf-budget.mjs` lists zod in its heavy table and either reports no eager chain (good) or names the chain (the input to BUNDLE-5). `node scripts/check-route-bytes.mjs --json` still runs and its baseline is unchanged (this task changes no route).

**Dependencies.** None. BUNDLE-5 depends on this.

**Size.** S. One PR touching a JSON table, one doc row, and the measurement pasted into the issue.
---

## BUNDLE-2. A route carries the catalog lanes it renders, not all 194

**Why it exists.** Every route that renders a translated string pays for the whole English catalog. The chain is exact:

`apps/web/src/lib/app-translator.ts` `createAppTranslator` calls `createTranslator(locale, undefined, { numerals, grouping })`; the `undefined` falls into the default parameter `catalogs: Record<string, Record<string, string>> = CATALOGS` in `packages/core/src/i18n/index.ts` (`createTranslator`, line ~112); `CATALOGS` is built in `packages/core/src/i18n/catalogs/registry.ts` as `{ en, ar: {} }`; `en` is `packages/core/src/i18n/catalogs/en.ts`, which is `{ ...LEGACY_EN, ...LANE_EN }`; `LANE_EN` is `Object.assign({}, ...LANE_EN_MAPS)` in `packages/core/src/i18n/catalogs/lanes/index.ts`; `LANE_EN_MAPS` is a generated static import list in `packages/core/src/i18n/catalogs/lanes/en-lanes.ts` naming **194 lane files** (generated by `scripts/gen-lane-catalogs.mjs`, "Do not edit by hand"). Source sizes: 194 English lane files = **1,093,848 bytes**, `en.ts` = 72,983 bytes, and the Arabic side is already a lazy chunk (`ar.ts` 93,597 B plus 188 `.ar.ts` lane files = 1,203,245 B, reachable only through `import('./ar')` in `registry.ts` `ensureCatalog`).

The Arabic half was split out in #1765 and the registry header records what it saved: *"the Arabic half of the merged catalog was 1,786,382 bytes inside every route that translates, which is 1,745 KB of the median route's static eager reach"* (`catalogs/registry.ts`, lines 6-8). The English half was never split, and the two waived routes in the route-bytes baseline name this as their removal condition. The user-visible consequence: an English reader on `/reading` waits on 194 lane catalogs of which their screen uses a handful, and every future lane file grows every route - the baseline's own note on `/courses/course/progress` counts `l15b-admin-console +20,955`, `l34-card-browser-bulk +12,572`, `l3-designer-settings +25,538` landing on a course-progress page that shows none of them.

**What to change.**

1. Make the English catalog loadable per lane, in the same shape Arabic already has. In `catalogs/registry.ts`, replace the single `en` import with an eager core (`LEGACY_EN` plus the shell's own lanes) and a per-lane loader: `ensureLanes(tags: string[]): Promise<void>` that `await import()`s each lane's English map and `registerCatalog`-style merges it into `CATALOGS.en` in place. The object identity must not change - `CATALOGS` is documented as built once and filled in place, and `layerCatalogs` already reads it through a live `Proxy`, which is the mechanism that lets a translator created before a chunk lands resolve it afterwards. Reuse `layerCatalogs` rather than inventing a second live view.
2. Give each surface its lane list and pass it explicitly. `createAppTranslator` already accepts `options.catalogs`; `apps/web/src/lib/use-app-translator.ts` does not pass one. Add a per-surface lane manifest (one file per surface directory, e.g. `apps/web/src/components/reading/reading-lanes.ts` exporting `['l6-reading', 'l6u-lists', 'l6m-split', ...]` for the reading surface) and have the reading hook `apps/web/src/components/reading/reading-locale.ts` (`useReadingTranslator`) pass `layerCatalogs({ en: own })` instead of the default. The studio, the lists route, the split route, the reader and `/scene` each get their own list.
3. Keep the shell's lanes eager: `AppShell` and `BranchedNav` render nav labels and route titles on first paint in every route, so the lanes behind `components/nav.ts` (`a16-nav`, `a15-route-titles`, `a15-announce`) and `LEGACY_EN` stay in the eager core. Everything else is per surface.
4. Close the key-miss hole before landing. A key that is not in the lanes a surface loads renders as the key itself, in English as well as Arabic - the fallback chain ends at the key (`createTranslator`'s `lookup(...) ?? key`). `scripts/check-i18n-keys-used.mjs` and its baseline `scripts/i18n-keys-used-baseline.json` are the nearest existing gate; extend them (or add `scripts/check-surface-lanes.mjs`) to fail when a file under a surface directory calls `t('k')` and `k` is not in that surface's lane list plus `LEGACY_EN`. This gate is the task's safety net and is not optional.
5. Fix the two stale pointers while in the file: `packages/core/src/i18n/index.ts:51` and `catalogs/registry.ts:22` both tell the reader that server code and tests register catalogs "through `catalogs/eager`", and **there is no `packages/core/src/i18n/catalogs/eager.ts` in the tree**. The six places that actually register Arabic are `apps/web/src/lib/api.ts:19-34`, `packages/core/tests/setup/i18n-catalogs.ts`, `apps/web/tests/setup/i18n-catalogs.ts`, `apps/web/render-preview/support-entry.tsx`, `apps/web/render-preview/lock-entry.tsx` and `scripts/check-i18n-parity.mjs`. Point the comments at those, or create the module they name.

**Risk notes, because this can break every page.**

- Server-rendered responses must never come back English for an Arabic reader. Server code registers Arabic synchronously at `apps/web/src/lib/api.ts`; keep that. This task only changes what the *client* bundle carries.
- `useStoredSetting('language.locale')` is read after mount, so the first paint is English and the Arabic chunk arrives through `apps/web/src/components/LocaleBootstrap.tsx` calling `ensureCatalog`. A surface that loads its lanes asynchronously inherits the same shape: first paint English, then the reader's language. Do not "fix" that by awaiting lanes before paint on the server.
- `packages/core/src/i18n/catalogs/lanes/index.ts` deliberately does not re-export `LANE_AR` ("a re-export is an edge from this static module to ./ar"). Any new per-lane index must keep the same one-directional rule or it drags the Arabic lanes back into every route and undoes #1765.
- Do not hand-edit `lanes/en-lanes.ts`; regenerate with `node scripts/gen-lane-catalogs.mjs`.

**Done looks like.** `packages/core/src/i18n/catalogs/lanes/en-lanes.ts` is no longer a static import of all 194 lanes; each surface passes its own lanes; `/reading` measures materially lower than 6,364,158 B and no route measures higher; both `accepted` entries are deleted from `scripts/route-bytes-baseline.json` because the routes now sit under their recorded bytes; the new lane gate is green and has been seen to fail on a planted missing key.

**Verify.** Before and after, on the same box and esbuild version: `node scripts/check-route-bytes.mjs --json --top 20`, comparing `/reading`, `/reading/book/[id]`, `/reading/highlights`, `/scene`, `/notes/graph/history` and `/courses/course/progress`, and the `@learning-hub/core` entry in each route's `packages` breakdown. Then `npm run check:route-bytes`, `npm run check:i18n`, `npm run check:translators`, `npm run check:arabic`. A render of `/reading` and `/scene` in Arabic with `localStorage.setItem('language.locale', JSON.stringify('ar'))` (the value is JSON - see `docs/render-verification.md`) shows no raw keys.

**Dependencies.** The lane gate (step 4) must land before the split, or the split ships visible keys. BUNDLE-4 and BUNDLE-5 measure on the same instrument and should not be rebaselined in the same PR.

**Size.** L, and it splits into three PRs: (a) `ensureLanes` + the eager core + the lane gate, with no surface changed (no byte change, all gates green); (b) the reading surface's lane manifest and hook; (c) `/scene` and the remaining surfaces, then the two baseline entries deleted. Do not do it in one PR.
---

## BUNDLE-3. Delete the 56 namespace exports in the core barrel that nothing outside core uses

**Why it exists.** `packages/core/src/index.ts` is 450 lines: **323 `export *` lines and 75 `export * as <name>` lines**. A namespace export is not a name a bundler can drop per symbol: `export * as release from './release'` materialises a whole module namespace object, so anything that imports the barrel has an edge to that module. Checked name by name on 2026-12-04, the same name-level technique the backlog uses (a file that mentions the name and imports the barrel): **56 of the 75 namespace names appear in no file outside `packages/core/src`** - no `apps/web`, `apps/cli`, `apps/mcp`, `apps/server`, `apps/worker`, `packages/db` or `packages/ai-adapters` file imports any of them. The 75 targets are 268,466 bytes of source before their own imports. The 19 with consumers are `flags` (32 files), `capacity` (19), `health` (17), `release` (14), `integrity` (8), `teaching` (7), `deps` (7), `discussion` (3), `streakPause`, `reliability`, `calendarFeed` (2 each), `captureRules`, `examRules`, `glossary`, `integrityDuplicates` (1 each). `docs/tech-debt.md` TD-07 already measured what a barrel edge costs in this tree: 3,222,306 B of eager reach for a one-symbol import against 2,382,816 B for the deep import of the same module (esbuild 0.28.2, static upper bound).

The user-visible consequence is the one already in the file's own notes: `/scene` at 7,169,098 B and `/reading` at 6,364,158 B, where the route's own code is a few hundred lines.

**What to change.**

1. Delete the 56 unconsumed `export * as` lines from `packages/core/src/index.ts`. `npm run typecheck` is the proof: `packages/core/tests/architecture.test.ts` and the workspace typecheck fail on a name that no longer resolves, so a namespace with a consumer outside the seven directories I scanned cannot be deleted silently.
2. Move the 19 consumed namespaces to subpath imports at their call sites (`@learning-hub/core/flags` and so on), then delete those lines too. Keep `flags`, `health`, `capacity` and `release` in the barrel only if their consumers are inside `apps/web` client code and the measurement in step 4 shows no cost; otherwise move them and say so in the PR.
3. Leave `export *` alone in this task. 323 star exports are a different problem with a different gate (`scripts/check-export-ambiguity.mjs`, `scripts/check-barrel-imports.mjs`, and TD-07's `sideEffects` declaration) and mixing the two makes a revert impossible.
4. Measure before and after on the routes that actually import the barrel: `/scene` and `/reading` are the two heaviest. Read the `@learning-hub/core` entry from the `packages` breakdown of `node scripts/check-route-bytes.mjs --json`.

**Done looks like.** `grep -c '^export \* as' packages/core/src/index.ts` reports a number the PR body states (today 75), the 19 survivors each name their consumer, and `npm run check:callers` does not regress (`--ratchet --strict` on `scripts/module-callers-baseline.json`).

**Verify.** `npm run typecheck`, `npm run check:barrel-imports`, `npm run check:export-ambiguity`, `npm run check:callers`, and the route-bytes comparison on `/scene` and `/reading` with the `@learning-hub/core` bytes quoted before and after. If a route grows, a consumer was moved to a path that reaches more, not less - find it before rebaselining.

**Dependencies.** None, but land it separately from BUNDLE-2 so a byte change has one author.

**Size.** M. One PR; the mechanical part is small, the typecheck-and-repoint loop is what takes the time.

---

## BUNDLE-4. The shell imports the barrel for a symbol it never uses

**Why it exists.** `apps/web/src/components/AppShell.tsx` line 24 is `import { createTranslator } from '@learning-hub/core'`. The file never calls it: its translator comes from `useAppTranslator(locale).t` (line 64 imports the hook, line 76 returns `.t`). `createTranslator` appears exactly once in the file, on the import line. `AppShell` is mounted by `apps/web/app/layout.tsx`, so that dead import is on the shell's import list for every route in the app, and it is the only barrel-root import among the layout's eight children (`Providers`, `AppShell`, `GlobalErrorBoundary`, `LocaleBootstrap`, `LastPathTracker`, `RouteTitle`, `FirstRunGate`, `ui/card-aura` - the other seven import no barrel root at all).

Whether the bundler drops it today is exactly the `sideEffects` question TD-07 answered: `packages/core/package.json` declares `"sideEffects": false`, so esbuild drops it, which is why `/reading/tools` measures 132,312 B while importing core modules through deep subpaths. The line is still wrong twice over: it is dead code in the one file every route renders, and `scripts/check-translator-construction.mjs` exists to keep `createTranslator` out of `apps/web` outside `app-translator.ts` - it passes today only because the rule is written for *calls*, not imports.

**What to change.** Delete line 24 of `AppShell.tsx`. Then extend `scripts/check-translator-construction.mjs` to fail on an *import* of `createTranslator` in `apps/web` outside `apps/web/src/lib/app-translator.ts` (the AST walk already visits every file; the check currently only inspects call expressions, so add the import-declaration case), with the type-position exemption kept.

**Done looks like.** `grep -rn "from '@learning-hub/core'" apps/web/src/components/AppShell.tsx` returns nothing; `npm run check:translators` fails if the import comes back.

**Verify.** `node scripts/check-route-bytes.mjs --json` before and after, pointed at the shell entry (`ROUTE_BYTES_ROOT` is not needed: measure `/` and `/reading`, the two routes the layout wraps). Expect zero change if the bundler was already dropping it - that is the honest result, and the PR says so rather than claiming a saving. Then `npm run check:translators` with a planted import to see it fail.

**Dependencies.** None.

**Size.** S.

---

## BUNDLE-5. Get `zod` out of the five client routes that reach it

**Closed 2026-12-08 (#7391).** The five client routes this task named left zod's reach when the four `apps/web/src/lib` modules were rewritten with hand-written narrowing and `import type` for the engine types (`board-views.ts`, `calendar-feeds.ts`, `task-view-settings.ts`, `project-bookmarks.ts`; each says why at the top), and `packages/core/src/perf/heavy-modules.json` still accepts no eager route for zod (`eagerOn: []`).

The closing run found that the instrument was wrong, not the tree. `scripts/check-perf-budget.mjs` read the per-specifier type modifier (`import { type A } from 'x'`) as a value import, so a route was charged for zod through a clause the compiler erases. Measured 2026-12-08 on main: of the 261 routes the walk reported, **234 had no other path** - most of them through one line of `apps/web/src/ui/FeynmanExplanationCard.tsx`, which the `@/ui` barrel re-exports to every route that imports it. That is why the ratchet moved by three routes in a day without a byte changing. The rule is now `clauseIsTypeOnly` in the check, with a fixture in `scripts/check-perf-budget.test.mjs` for both the type-only clause and the mixed one that binds a value.

With the parser fixed the walk reports **25 routes and 22 importers** against the accepted 258 and 57. Two routes did carry zod into the browser on first load, and both are fixed here: `/focus` and `/focus/max` reach `pinVaultSchema` through `apps/web/src/components/MaxFocusExitGate.tsx`, which validates the device-held PIN vault in `localStorage`, and that gate now loads through `next/dynamic` (the same pattern as `WorldCanvas` and `ImmersiveFocusScene` on the same page), so zod sits in the gate's own chunk and not in either route's first load. The remaining 25 routes and the root layout reach zod through `@learning-hub/core`'s own value imports (boards, tasks, ics) - #2089's scope, not this task's.

The accepted 258/57 in `scripts/perf-eager-baseline.json` was recorded with the parser bug and is now an upper bound, not a measurement. It comes down when someone runs `--write-baseline` on the merge lane: the list and the count have to be written together, and a hand-written pair is exactly what the check's own comment warns about.

**Why it exists.** Using the same graph rules as `scripts/check-perf-budget.mjs` (static specifiers, type-only imports erased, server-only files excluded), **5 of 259 start points reach `zod`**: the root layout plus 258 pages, walked on 2026-12-04. All five arrive through a `lib` module, not through a component:

- `apps/web/app/boards/page.tsx` -> `apps/web/src/lib/board-views.ts`
- `apps/web/app/schedule/page.tsx` -> `apps/web/src/lib/calendar-feeds.ts`
- `apps/web/app/planner/page.tsx` -> `apps/web/src/components/CalendarSubscriptions.tsx` -> `apps/web/src/lib/calendar-feeds.ts`
- `apps/web/app/tasks/page.tsx` -> `apps/web/src/lib/task-view-settings.ts`
- `apps/web/app/tasks/projects/detail/page.tsx` -> `apps/web/src/lib/project-bookmarks.ts`

Two of those four lib files are themselves `'use client'` (`board-views.ts`, `calendar-feeds.ts`); the other two are imported by client components. Each one, if it ships zod, ships 443.3 KB of which 257.6 KB is 64 locale tables (BUNDLE-1). `zod` is not in `packages/core/src/perf/heavy-modules.json`, so no gate has ever reported this.

**What to change.** Read BUNDLE-1's numbers first. Then, per file: if the schema only validates what comes back from our own API, delete it and trust the response type (`apiGet<T>` already carries one); if it guards a user-editable local payload, keep a hand-written narrowing function in that file instead of a schema (these are small shapes: a board view, a feed list, a task view preference, a bookmark list). Do not replace zod with another schema library.

**Done looks like.** `node scripts/check-perf-budget.mjs` (with zod added to the heavy table by BUNDLE-1) reports no eager chain for zod, and the route-bytes `packages` breakdown shows no `zod` entry on the five routes.

**Verify.** The zod rows in the BUNDLE-1 table, re-measured; `npm run check:perf -- --strict` green with zod in the table; a unit test per converted file that a malformed stored payload falls back to the default instead of throwing (the behaviour zod was providing).

**Dependencies.** BUNDLE-1 (the number decides whether this is worth doing at all).

**Size.** M. Four files plus tests; one PR.
---

# Reading cluster

State on 2026-12-04, measured, not taken from `docs/wiring-backlog.md` (whose `reading` section predates the studio): `node scripts/module-callers.mjs --dir packages/core/src/reading --json` reports **85 modules, 0 without a reader path**. The studio wired the cluster. What that same output also reports is the gap: **371 exports across those 85 modules have no caller** - `epub-links.ts` 12, `arabic-fonts.ts` 12, `delete.ts` 11, `reader-zoom.ts` 9, `epub.ts` 9, `book-search.ts` 9, `reader-book.ts` 8, `mixed-lang.ts` 8, `epub-anchor.ts` 8, `cockpit.ts` 8. A module counts as reached because a panel imports it; a rule counts as wired only when something calls it. The backlog's own note on the barrel says the same thing about reading a count (`docs/wiring-backlog.md`, "Barrel exports make a module look reachable"): when a count and an import disagree, the count is the one to check.

## READ-1. The reading studio and the reader tools have no way in

**Why it exists.** `apps/web/app/reading/studio/page.tsx` (3,837 lines of panels behind it in `apps/web/src/components/reading/studio/`) and `apps/web/app/reading/tools/page.tsx` are reachable by typing the URL and by nothing else. Checked across `apps/web` on 2026-12-04: `href="/reading/studio"` appears **zero** times anywhere in the app; `href="/reading/tools"` appears once, inside `/reading/tools` itself. `/reading` links only to `/reading/lists` and `/reading/split` (its `PageHeader` actions, `apps/web/app/reading/page.tsx:650,656`). The nav has a single `Reading` item (`apps/web/src/components/nav.ts:54`).

The naming makes it worse: `/reading` is titled **"Reading Studio"** (`apps/web/app/reading/page.tsx:643`, hardcoded), while `/reading/studio` is the actual studio. A person looking for the studio lands on the shelf and has no next step.

**What to change.** In `apps/web/app/reading/page.tsx`'s `PageHeader` actions, add links to `/reading/studio` and `/reading/tools` beside the existing lists/split buttons, with catalog keys (not literals - see READ-2). In `apps/web/src/components/nav.ts`, either add the studio as a child of the Reading item or add a short sub-nav rendered by `/reading`, `/reading/studio`, `/reading/lists`, `/reading/split` and `/reading/tools` so all five are one click apart. Rename `/reading`'s title to what it is (the shelf/library) and give `/reading/studio` the studio's own title, so the two screens stop sharing a name.

**Done looks like.** From `/`, a reader reaches the studio, the lists, the split view and the tools in at most two clicks; no route in `apps/web/app/reading` is URL-only.

**Verify.** A DOM test on `/reading` asserting the four links exist with the right `href`s; a render of `/reading` and `/reading/studio` in English and Arabic showing two different, translated titles.

**Dependencies.** READ-2 if the link labels are to be translated at the same time.

**Size.** S.

## READ-2. The reading surface types its copy in English

**Why it exists.** The app is bilingual (English source, Arabic translation; `packages/core/src/i18n`), and the reading surface carries **37 English attribute strings** (`title=`, `subtitle=`, `aria-label=`, `placeholder=`, `label=`) and **19 English JSX text nodes** of two words or more - a conservative count, since single-word JSX text is not in it. Hotspots: `apps/web/app/reading/page.tsx` (13 attributes, including the page's own title and subtitle "PDF, EPUB, Web Articles, YouTube transcripts & Markdown - incremental reading or guided SQ3R"), `apps/web/src/components/reading/HighlightLinks.tsx` (9), `HighlightList.tsx` (7). Samples: `title="The library is empty"`, `title="No ink on this page yet"`, `placeholder="Write or refine the answer before minting card…"`, `>Nothing to clean up in this document.<`, `>Letting these go would be honest<`.

No gate catches this. `scripts/check-copy-literals.mjs` says so itself: *"Inline component copy is invisible. This only sees strings that match a catalog entry"*, and it is diff-scoped to test files anyway. `scripts/check-i18n-keys-used.mjs` catches keys that exist and are unused, not copy that never became a key.

**What to change.** For each of the 37 + 19: move the string into the lane file that owns the surface (the reading lanes already exist under `packages/core/src/i18n/catalogs/lanes/`, e.g. `l6-*`, `l6u-lists`, `l6m-split` - pick by prefix, and add the Arabic side in the matching `.ar.ts`), then call `t('key')`. Keep the English text byte-identical so no screen changes. Where a string is a proper noun or a format token (`SQ3R`, `PDF`, `MB`), leave it and say why in a comment.

**Done looks like.** `grep -rhoE '(title|subtitle|aria-label|placeholder|label)="[A-Z][^"]{3,60}"' apps/web/app/reading apps/web/src/components/reading | wc -l` reports 0 (or only the documented exceptions), every moved string has an `ar` translation, and `npm run check:i18n` (parity + keys-used) is green.

**Verify.** The count above before and after; a render of `/reading` and `/reading/studio` with `localStorage.setItem('language.locale', JSON.stringify('ar'))` showing Arabic where English was; `npm run check:arabic`.

**Dependencies.** None. If BUNDLE-2 lands first, add these keys to the reading surface's lane manifest.

**Size.** M. Mechanical but wide; one PR.

## READ-3. 651 of the reading spec's 1,139 rule ids appear in no source file

**Why it exists.** The reading spec is `spec:18-reading-annotation-ink/@97ddee95b^` - 77 files, 1,139 distinct rule ids. Searching every non-test source file (`packages/core/src`, `apps/web/src`, `apps/web/app`, `packages/db/src`, `apps/extension`, `apps/native`) for each id: **651 ids are absent**. Three files have **no** id present at all: `32-pen-settings-and-tools.md` (`PEN-001`…), `49-welcome-and-first-reading.md` (`WLC-001`…), `72-audio-digest-card.md` (`ADC-001`… - note a component exists, `apps/web/src/components/AudioDigestCard.tsx`, it just does not cite the rule, so check before calling this one missing). Ten more are close to empty: `38-audio-synced-notes.md` 20/21 absent (`ASY-*`), `21-ink-layers-and-object-order.md` 18/20 (`LYR-*`), `34-page-management-and-notebooks.md` 18/19 (`PGE-*`), `06-reading-workflows.md` 17/26 (`RWF-*`), `08-ink-tools.md` 17/22 (`IKT-*`), `15-scanned-pdf-text-layer.md` 17/24 (`TLR-*`), `29-history-erase-and-input.md` 17/18 (`UND-*`), `18-ink-notebooks-and-page-templates.md` 15/19, `19-handwriting-math-and-shapes.md` 15/19 (`MSH-*`), `20-ink-rendering-and-latency.md` 15/17 (`IRQ-*`).

Method and its limit, stated so the number can be trusted: an id counts as present if the literal string appears anywhere in a non-test source file, including a doc comment. So "absent" means "no file mentions this rule", which is the technique `docs/wiring-backlog.md` already uses ("Same rule id also cited by live …"). It does not prove the rule is unimplemented under another name - each task below starts by reading the spec file.

**What to change.** This is not one task; it is the inventory the rest of the reading work is cut from. Pick by user value, one spec file per PR, in this order:

1. `32-pen-settings-and-tools.md` - pen settings and tools have no surface at all. `packages/core/src/penhints` and `packages/core/src/ink` exist; no settings sheet does. Read the file, then either build the sheet (size it from the file) or record why the rule is dormant.
2. `49-welcome-and-first-reading.md` - a first reading experience. `apps/web/src/components/FirstRunGate.tsx` and `FirstRunChecklist.tsx` exist for the app, not for reading.
3. `21-ink-layers-and-object-order.md` + `20-ink-rendering-and-latency.md` - ink layers and rendering have a layer in `apps/web/src/ui/PdfReader.tsx` but the rules (layer order, object order, latency budget) are uncited.
4. `15-scanned-pdf-text-layer.md` - the reader shows the stored text layer by design (`PdfReader.tsx` header), so the rules for a *scanned* page (no text layer at all) have nowhere to run.

**Done looks like.** Per file: every rule id either appears in the code that enforces it, or the spec file carries a one-line "not built, because …" that names the blocker (the pattern `docs/wiring-backlog.md` uses for `billing/*`). The issue's checklist ticks a file only when one of the two is true.

**Verify.** Re-run the id scan (`node` script, method above) and report the count for that file before and after; `npm run check:spec` for the honesty gate.

**Dependencies.** None per file.

**Size.** L overall, S-to-M per spec file.

## READ-4. The reading surface is reachable but 371 of its exports are never called

**Why it exists.** The measured state above: 85 modules reached, 371 exports with no caller. Examples with the rule behind them: `packages/core/src/reading/epub-links.ts` (12 unused exports - link handling inside an EPUB), `arabic-fonts.ts` (12 - Arabic font selection for the reader), `delete.ts` (11 - deleting a source and what happens to its annotations), `reader-zoom.ts` (9), `book-search.ts` (9), `cockpit.ts` (8). The studio panel imports the module to render a control; the module's actual rules are not on the path. This is the "tested and uncalled" shape the backlog describes at scale: 593 of its 607 modules have tests, so a green suite says nothing about a call site.

**What to change.** Per module, one of two outcomes, decided by reading it: (a) call the rule from the panel that already imports the module (most of these are one call in an existing handler), or (b) delete the module and its test, with the spec id it cites moved to the file that does enforce it. Start with `delete.ts` and `book-search.ts` - both are user-visible behaviours (deleting a source; searching inside a book) that a reader will look for and not find.

**Done looks like.** `node scripts/module-callers.mjs --dir packages/core/src/reading --json`, summed over `exportsWithNoCaller`, reports a number the PR body states (today 371), and each module touched has either a caller or is gone.

**Verify.** That sum before and after; `npm run check:callers` (`--ratchet --strict`) green; a DOM test per newly called rule.

**Dependencies.** None.

**Size.** L, and it splits per module group.

## READ-5. A reader's lists, tabs and pairs live in nine localStorage keys nothing can export or reset

**Why it exists.** The reading surface keeps its state on the device, which the spec asks for (`18/50` lists are local; `18/62` windows are per-device). The keys, read from the code: `reading.lists.v1`, `reading.lists.pinned`, `reading.lists.skipped` (`apps/web/src/components/reading/lists/use-lists.ts:29-31`), `reading.multidoc.window.v1`, `reading.multidoc.tabs.v1`, `reading.multidoc.pairs.v1`, `reading.multidoc.percent`, `reading.multidoc.device` (`apps/web/src/components/reading/multidoc/use-multidoc.ts:43-47`), `reading.studio.device` (`apps/web/src/components/reading/studio/ReadingStudio.tsx:27`). None of them is in `scripts/settings-device-key-baseline.json` (17 keys, none `reading.*`), so nothing inventories them. `ReadingStudio.tsx` mints its device id with `Math.random().toString(36).slice(2, 10)` - not a stable identity, and nothing shows or resets it. A reader who builds a reading list on their laptop has no way to see where it went, move it, or clear it, and a cleared browser cache loses it silently.

**What to change.** Add the nine keys to the device-key inventory with a one-line purpose each, and give the lists screen an export/import pair in `apps/web/src/components/reading/lists/ListExportPanel.tsx` that writes and reads the whole `ListsState` (`{ lists, due, views, pinned, skipped }`), not just the markdown a list renders to. Give `/reading` a single "device data" line that names the storage in use and offers a reset with a confirm - the pattern already exists for settings.

**Done looks like.** A reader can export their lists and tabs to a file, import them on another device, and reset them; `scripts/settings-device-key-baseline.json` lists every `reading.*` key with a reason.

**Verify.** A DOM test round-tripping `ListsState` through the export/import pair; a render of the lists screen showing the export and reset controls at 390 and 1280.

**Dependencies.** None.

**Size.** M.
## READ-6. No reading or ambient route is in any shot list, and the sweep keeps no record

**Why it exists.** `docs/render-verification.md` opens with the reason: *"No gate in CI opens a browser on a page, so a page that merges without a render has never been seen by anyone."* Two tools exist and neither covers this cluster.

- `scripts/ux-shots.mjs` has a fixed `ROUTES` list of 19 entries (dashboard, review, settings, courses, notes, decks, focus, games, metacognition, tasks, boards, schedule, worklog, metrics, planner, diagnostics, diagnostics/spec-honesty, diagnostics/capacity, 404). **No `/reading/*` route and no `/scene`.** Its light-theme set is four pages (`LIGHT_PAGES`).
- `apps/web/render-preview/sweep/sweep.cjs` photographs every page at 360 and 1280 in light and dark - the right instrument - but writes its results to `/tmp/sweep-results.json` and its images to `/downloads/sweep/`, neither of which is in the repo (`git ls-files | grep sweep` returns only the harness and two seed files, `reading-lists.json` and `reading-split.json`). So "has this page been looked at?" has no answer that survives a reboot.

**What to change.** Add `/reading`, `/reading/studio`, `/reading/lists`, `/reading/split`, `/reading/tools`, `/reading/highlights`, `/reading/book/[id]` and `/scene` to `ROUTES` in `scripts/ux-shots.mjs` with names, and add the reading and scene routes to `LIGHT_PAGES` so the light theme is shot too. Then commit a sweep baseline: run the sweep over those eight pages, and commit `apps/web/render-preview/sweep/baseline.json` with one row per page per variant - `status`, `crashed`, `empty`, `errors`, node count, text length, computed background and colour, `scrollWidth` vs `clientWidth` - plus a `README` line saying when it was taken and at which commit. A page that is `cannot-bundle` or `crashed` in the baseline is a bug with a name, not a footnote.

**Done looks like.** The eight pages appear in the ux-shots list; the committed baseline exists and a page that newly crashes, empties or overflows at 360 is visible as a diff in the PR that causes it.

**Verify.** `node scripts/ux-shots.mjs` against a dev server produces the eight images; the sweep run reproduces the committed baseline byte-for-byte on the recorded commit (the sweep's own RUN.md documents the CSS build step and the `/usr/bin/google-chrome` fallback); `npm run check:tests` and the tooling tests still pass.

**Dependencies.** None. Do this early: it is the instrument every other task in this section is verified with.

**Size.** M. One PR plus one sweep run.

---

# Ambient cluster

State on 2026-12-04, measured with `node scripts/module-callers.mjs --dir packages/core/src/ambient|motion|shells --json`: **ambient 36 modules, 4 with no reader** (`fallbacks.ts`, `image-provenance.ts`, `presets.ts`, `scene-meta.ts`); **motion 7 modules, all 7 with no reader**; **shells 7 modules, all 7 with no reader**. `rg "core/motion" apps packages` returns nothing outside `packages/core` itself.

## AMB-1. The motion law is in core and the app animates from somewhere else

**Why it exists.** `packages/core/src/motion` holds seven rule modules and none is imported by any app or package: `transitions.ts` (one rule for a scene change - a 600 ms crossfade, never a slide, zoom, flash or strobe), `reduced-motion.ts` (the system preference is read and applied without asking; the in-app toggle may only make it stricter), `degradation.ts` (fewer layers, then fewer frames, then a still frame, sound left alone), `budget.ts` (how many layers may move, what frame time is allowed), `shared-display.ts` (a public space shows a still frame), `cues.ts` (every meaningful motion is paired with a non-motion cue, listed in a manifest), `claims.ts` (scenes describe what they look like, never what they do to a person). Meanwhile the live layer is `apps/web/src/motion/`: `capability.ts` re-implements reduced motion and tiering itself (`prefersStillness()` reads `matchMedia('(prefers-reduced-motion: reduce)')` at line 50, then returns a `tier` of `off | low | full`), and `tokens.ts` / `primitives.tsx` own the durations. Two implementations of one law, and only one of them runs - the TWIN pattern `docs/wiring-backlog.md` calls "cheapest to resolve by deleting".

The user-visible consequence: the 600 ms crossfade and the degradation order are documented and tested in core and enforced nowhere, so a scene change can be whatever the component wrote.

**What to change.** Resolve the twin, do not add a third. In `apps/web/src/motion/capability.ts`, replace the local reduced-motion and tier logic with calls into `packages/core/src/motion/reduced-motion.ts` and `degradation.ts`, keeping `capability.ts` as the browser adapter that reads `matchMedia` and passes the answer in (core is pure by design). Wire `transitions.ts` into the scene change in `apps/web/src/components/ambient/SceneScreen.tsx` so the crossfade duration comes from the rule, not from a token. For `claims.ts` and `cues.ts`, the backlog's own disposition applies: their reader is a copy or manifest check - wire them into `scripts/check-copy-literals.mjs` (which currently only reads test files) or delete them, and say which.

**Done looks like.** `node scripts/module-callers.mjs --dir packages/core/src/motion --json` reports 0 modules with an empty `readerPath`; a scene change in the app uses the rule's duration; the reduced-motion path is one implementation.

**Verify.** The module-callers count before (7) and after (0); a DOM test that a `prefers-reduced-motion: reduce` context yields the `off` tier through the core rule (the existing `packages/core/tests/motion-*.test.ts` files stay green); a render of `/scene` with reduced motion forced, showing a still frame.

**Dependencies.** None.

**Size.** M.

## AMB-2. "One session, three shells" has no surface at all

**Why it exists.** `packages/core/src/shells` holds seven modules and **none is imported anywhere**: `shells.ts` (the same timer, scene, sound and record across web, desktop and mobile, with the differences in one table), `shell-audio.ts` (what each shell can do, per shell, with no promise the platform controls), `shortcuts.ts` (one map with a shell column, nothing shown in a shell that cannot receive it), `unavailable.ts` (disabled with the shell named, never "coming soon"), `window-behaviour.ts` (full screen, a tray text, a widget that only displays), `background-tab.ts` (a monotonic clock, no catch-up burst), `parity-statement.ts` (what parity does not mean). The app ships a web target, a Tauri desktop target and a Tauri Android target (`apps/native`, `scripts/tauri-*.mjs`), so the shells exist and the rules that describe their differences do not run.

The named reader in the backlog is `apps/web/src/lib/platform-surface-facts.ts`. Check whether that file exists; if it does not, the first PR creates it.

**What to change.** Build the one surface the rules imply: a per-shell facts table (`apps/web/src/lib/platform-surface-facts.ts`) that reads `shells.ts` and `shell-audio.ts`, and use it where the app currently hides or shows a control per platform. `shortcuts.ts` and `unavailable.ts` feed the shortcut sheet and the disabled-state copy. If any module has no honest reader once the table exists, delete it with its test and move its spec id to the table.

**Done looks like.** The module-callers count for `packages/core/src/shells` goes from 7 to 0, each by a reader or a deletion, and a native build shows a control disabled with the shell named rather than hidden or promised.

**Verify.** The count; `npm run check:platform-mobile`; a render of the shortcut sheet on web and a statement of what the desktop build shows (the native build is manual per `docs/ci.md`, so record which target was built).

**Dependencies.** None.

**Size.** M-L depending on how much of the shortcut sheet exists.

## AMB-3. The four ambient modules left over from #2008

**Why it exists.** #2008 wired six of ten ambient modules into `ScenePreferencesSheet.tsx` and `SceneQualityNotice.tsx` and pruned their baseline lines (544 -> 538). The four left are known and each has a different disposition:

- `fallbacks.ts` (scenes that work with no connection) and `image-provenance.ts` (a user image keeps a local record of how it arrived, when, and its hash, and never the original file name in anything shared) - the backlog calls these "the next ambient PR", read by `SceneSwitcher` (the offline plan and its chip) and `BackgroundPicker` (record on import, remove, metadata policy).
- `presets.ts` - a duplicate of the live `core/ambient/generated-presets.ts` (same AMB-951 rule, same five presets, same three parameters). Proposed for deletion.
- `scene-meta.ts` - deferred because there is no publish flow to run it in. Do not build a publish flow to give it a reader; the backlog says so and the spec's own baseline (`spec:09-assets-and-content-pipeline.md@97ddee95b^`) says the same.

**What to change.** Delete `presets.ts` and its test (one line in the backlog's Deleted section, the AMB-951 rule stays with `generated-presets.ts`). Wire `fallbacks.ts` into `SceneSwitcher`'s offline chip and `image-provenance.ts` into `BackgroundPicker`'s import path. Leave `scene-meta.ts` alone with its stated blocker.

**Done looks like.** Ambient's no-reader count goes 4 -> 1, and the one left is `scene-meta.ts` with a reason a reader of the backlog can act on.

**Verify.** `node scripts/module-callers.mjs --dir packages/core/src/ambient --json`; `npm run check:callers`; a render of `SceneSwitcher` with the network offline (the sweep's stub can simulate it) showing the offline chip.

**Dependencies.** None.

**Size.** S-M.

**State on 2026-12-08 (`1b2928054`).** The count this task starts from is stale in both directions:
ambient is 7 modules with no reader, not 4, and the three the older count does not have are
`image-rules.ts`, `scene-engine.ts` and `storage-budget.ts`. `presets.ts` is deleted and
`scene-engine.ts` is now read by `/scene`; the rest need the surfaces named in
`docs/wiring-backlog.md` ("Ambient cluster, one reader and one duplicate gone"), and neither
`SceneSwitcher` nor `BackgroundPicker` has the branch this task says to wire into.

## AMB-4. The ambient screen's failure and edge states have specs and no surface

**Why it exists.** The same id scan as READ-3, run over `spec:08-ambient-focus/@97ddee95b^` (411 files, 1,572 rule ids): **920 ids appear in no non-test source file**, and **92 whole files** have not a single id present. The ones that matter for `/scene` are the states a session actually lands in:

`74-session-start-fails.md` (AMB-7200), `79-low-battery.md` (AMB-7700/7701), `83-scene-download-fails.md` (AMB-8100), `87-session-length-change.md` (AMB-7900/8500), `55-clock-change-mid-session.md` (AMB-5300), `54-language-change-mid-session.md` (AMB-5200), `56-reinstall.md` (AMB-5400), `60-pack-uninstalled-mid-session.md` (AMB-5800), `53-damaged-pack-files.md` (AMB-5100), `98-a-long-break.md` (AMB-8800), `99-taking-the-record-out.md` (AMB-9100), `113-a-break-started-by-hand.md` (AMB-8800), `66-small-screens-and-watches.md` (AMB-6400/1400/5501), `51-scene-count-limits.md` (AMB-4900), `68-scene-library-order.md` (AMB-6600).

Each of these is a state nobody has rendered: the screen a person sees when the session cannot start, when the battery is at 3%, when a scene pack fails to download mid-session, when the language changes while a scene is running. `/scene` today has one path (a scene is chosen and it renders) and a bare empty branch (`apps/web/app/scene/page.tsx`, the `if (!current)` block).

**What to change.** One task per group, in this order, because they share a surface:

1. The session-failure group (74, 83, 60, 53): what `/scene` shows when the scene cannot load or a pack fails, and the one action offered. `SceneScreen.tsx` and `SceneQualityNotice.tsx` are where it lands.
2. The device-state group (79, 87, 55): low battery, a length change, a clock change mid-session. `useScenePower.ts` already reads power; `core/ambient/quality.ts` is wired to `SceneQualityNotice` and is the rule source.
3. The small-screen group (66, 51, 68): what the scene looks like at 360 and on a watch-sized viewport, and what the switcher does with a long list.

**Done looks like.** Per group: each cited rule id appears in the code that enforces it, the state is in the committed sweep baseline (READ-6) with a shot at 360 and 1280 in both themes, and the copy is a catalog key.

**Verify.** The id scan for that file cannot be run - the folder is not in the tree (see the citation rule in `docs/roadmap/board.md`) and a search for these ids finds only this row - so the built half is cited by code: `sceneLayout()` in `packages/core/src/ambient/scene-states.ts` (AMB-6401/6403) read through `useSceneLayout()` in `SceneScreen.tsx` for the layout, and `saveScene` in `packages/db/src/repos/scenes.ts` for the cap and the order. Then the sweep baseline row for the state; a render of each state (the sweep's `stub-transport-full.ts` can answer the API for a failing scene - if a fixture is needed, add it there and not in a second file, per the sweep's RUN.md).

**Dependencies.** READ-6 for the baseline. BUNDLE-2 if the copy lands in lanes.

**Size.** L overall, S-M per group.

## AMB-5. `/scene` types two strings in English and has no empty state worth seeing

**Why it exists.** `apps/web/app/scene/page.tsx` calls `useAppTranslator()` and then renders `<h1 className="mb-4 text-lg font-semibold">Choose a scene</h1>` (line 82) and a `Scenes` button label (line 102), both hardcoded English, in a page that otherwise translates (`t('ambient.share.open')`, `t('ambient.prefs.open')`, `t('ambient.preset.title')`). The `if (!current)` branch shows an `AmbientFace` with `empty` and the untranslated heading - which is what an Arabic reader sees when the scene list is empty or has not loaded. Nothing else in `apps/web/src/components/ambient` turned up a multi-word English JSX text node, so this reads as a two-string fix rather than a sweep - confirm with a single-word scan before calling it done.

**What to change.** Move both strings into the ambient lane (`packages/core/src/i18n/catalogs/lanes/`, matching `ambient.*` keys already used on the page), add the Arabic side, and give the empty branch a real empty state: what it is, why it is empty (no scenes installed vs still loading), and the one action (open the switcher).

**Done looks like.** `grep -nE ">[A-Z][a-z]+" apps/web/app/scene/page.tsx` returns no user-visible English; an Arabic render of `/scene` with an empty scene list shows Arabic copy.

**Verify.** A render of `/scene` in Arabic with `localStorage.setItem('language.locale', JSON.stringify('ar'))` and an empty `/api/scenes` response; the sweep row for that state.

**Dependencies.** READ-6 for the shot.

**Size.** S.

## AMB-6. `/scene` is the heaviest route in the app, and the ambient components are why

**Why it exists.** `/scene` measures **7,169,098 B** of static eager reach, the heaviest route in `scripts/route-bytes-baseline.json` (median 4,641 KB). The route's own code is 144 lines. What it pulls: seven ambient components, and **11 of the 14 files in `apps/web/src/components/ambient` import the core barrel root** for values, not types: `SceneScreen.tsx` (`formatNumber`), `SceneSwitcher.tsx` (`hiddenScenesInOrder`, `visibleScenes`), `SceneBackground.tsx` and `SceneOverlays.tsx` (`createRandom`), `SharedTimerChip.tsx` (`correctDrift`, `displayedLeftMs`, `settleTimer`), `MixerPanel.tsx` (`MIXER_LIMITS`, `SOUND_GENERATORS`, `TONAL_DISCLOSURE_KEYS`, `TONAL_VOLUME_CAP`, `addChannel`, `createDefaultScene`, `createMixerState`, `enforceTonalMasterRule`, `formatNumber`, `isTonalSound`, `removeChannel`, …), `SceneShareSheet.tsx` (`applyImport`, `buildShareString`, `exportScene`, `readShareString`, `reviewImport`, `parseSceneDocument`), `SceneTaskStrip.tsx` (`SCENE_TASK_LIMITS`, `buildSceneTaskStrip`, `nextCurrentTask`). Each of those names has a deep module behind it (`@learning-hub/core/i18n`, `@learning-hub/core/ambient/scenes`, `@learning-hub/core/math`, `@learning-hub/core/audio/mixer`, `@learning-hub/core/ambient/share`), and the file already imports deep elsewhere (`@learning-hub/core/ambient/content-names`, `@learning-hub/core/ambient/generated-presets`), so the pattern is established.

**What to change.** Repoint every value import in those seven files to its deep module, leaving type-only imports as they are (`type Scene`, `type SceneBackground`, `type MixerState` are erased and cost nothing). Then move the four sheets behind `next/dynamic`: `SceneShareSheet`, `BackgroundPicker`, `ScenePreferencesSheet` and `SceneSwitcher` are each opened by a click and never on first paint, which is exactly the rule `packages/core/src/perf/heavy-modules.json` states for a lazy import ("The command palette opens on a keypress or a click and never on first paint"). `SceneScreen` and `AmbientFace` stay eager: they are the screen.

**Done looks like.** `/scene` measures materially below 7,169,098 B, its `@learning-hub/core` entry in the route-bytes `packages` breakdown drops, and the baseline row for `/scene` is rewritten with the new number and a one-line reason in the PR (the baseline's own instruction: "Regenerate with --write-baseline when a change legitimately moves a route, and say why in the PR").

**Verify.** `node scripts/check-route-bytes.mjs --json --top 5` before and after, quoting `/scene` and its `packages` list; `npm run check:route-bytes`; a render of `/scene` (READ-6 baseline) proving the sheets still open, and the share sheet's screenshot in the PR.

**Dependencies.** BUNDLE-3 first if it lands - both change the same bytes, and measuring one change at a time is the only way to attribute the drop.

**Size.** M.

---

# Coverage and caveats

What this section verified and what it did not, so nobody has to guess:

- Verified by reading the tree at `8a3e1184`: every file path, function name, import line and key name above; the module-callers counts; the route-bytes baseline numbers and both `accepted` entries; the copy counts; the inbound-link counts; the nine device-storage keys; the 5-of-259 zod reachability walk; the zod 4.6.7 tarball contents and the esbuild 0.28.2 measurements.
- **Not** verified, and named as such in the tasks that depend on it: whether the shipped Next build carries zod's locale tables (BUNDLE-1 step 2); whether the 651/920 absent rule ids are unimplemented or implemented without citing the id (READ-3, AMB-4 - the tasks start by reading the spec file); whether `apps/web/src/lib/platform-surface-facts.ts` exists (AMB-2 says to check).
- The route-bytes figures are esbuild static eager-reach, an upper bound. They are the right instrument for a ratchet and the wrong one for "what a reader downloads". Nothing here should be quoted to the user as browser bytes; `check-bundle-budget.mjs` on a real build is the only source for that.
- `docs/wiring-backlog.md`'s reading section (37 modules with no reader) is stale: the studio wired the cluster, and the current count is 0 of 85. The backlog's ambient section is current as of #2008.

