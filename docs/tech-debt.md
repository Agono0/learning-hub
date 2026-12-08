# Technical-debt register (The Architect)

> Maintained by the architecture agent (`agent/zcode2-architect`). Prioritized,
> evidence-backed, and incremental: every item states the demonstrated problem
> and the smallest safe fix path. Nothing here asks for a rewrite.
>
> Companion documents: [`../ARCHITECTURE.md`](../ARCHITECTURE.md) (the "why"),
> [`../PROJECT_ARCHITECTURE.md`](../PROJECT_ARCHITECTURE.md) (the component
> map), [`plans/MASTER-FIX-PLAN.md`](plans/MASTER-FIX-PLAN.md) (the 2026-11-08
> audit, all 26 findings resolved — this register only tracks what is new or
> still open after it). Status vocabulary: **OPEN** / **FIXED** (commit noted).

## P1 — drift and correctness risks (fix first)

### TD-01 · FIXED (`590ddbb`) — "today / due / stats" aggregation re-implemented per host

The same SQL blocks live in 4 hosts and had already started to diverge
(response shapes differ, undo-filters differ):

| Query                                                                      | Copies                                                                                                                                                      |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Due-count (`lte(cards.due, now) AND suspended = false`)                    | `apps/server/src/routes.ts:537`, `apps/mcp/src/index.ts` (~343), `apps/cli/src/index.ts` (~193, ~245), `apps/web/src/server/handlers/dashboard/route.ts:91` |
| Today tallies (revlog count/correct + revlog_undos exclusion + streak row) | server routes.ts (twice: today + stats), web `review/route.ts:135`, web `review/stats/route.ts:20`, MCP `index.ts` review_stats, CLI `stats()`              |
| Retention + forecast composition                                           | server routes.ts:579, web `review/stats/route.ts:8`, MCP index.ts:334, CLI index.ts:193                                                                     |
| Deck listing aggregate                                                     | server routes.ts:437 vs web `decks/route.ts:17` — byte-identical SQL, **response shapes already diverged** (web adds desiredRetention/hasCustomWeights)     |

**Demonstrated cost:** every fix to a tally had to be replicated ≤6×; the
deck-listing shapes already disagreed, so hosts reported different decks UIs.
**Fix shipped:** `repos/stats.ts` (getDueCardCount, getNewCardCount,
getTodayReviewTallies, getTrueRetention, getDueForecast, getStreakRow,
getXpTotals, getDeckSummaries) now backs web dashboard/review-stats/decks,
server today/stats/listDecks, MCP review_stats and CLI today/stats; the
aggregate deck SQL exists once and every host projects the same rows.
**Related, FIXED:** hypercorrection + metacognition JOL derivation was the
same disease — unified in commit `495b385` via `repos/cognitive-trials.ts`.

### TD-02 · PARTIAL (#81) — /cognitive/* payload schemas re-declared per host

~30 cognitive endpoints' zod input schemas exist three times: server
`routes.ts:124-400`, MCP tool arg shapes (`tools/*.ts`), CLI flag parsing
(`commands/advanced-learning.ts`). First increment shipped (PR #81): core owns the ZPD payload schemas (the
demonstrated default drift is fixed across server/MCP/CLI) and five
evaluate-route payloads reuse core submission schemas — including a fix
where the CER route had silently dropped core's `min()` constraints.
Remaining: ~20 route groups still without core input schemas, and the
inquiry/trial shape mismatch (route adds labId/previousSettings — an API
decision, not a refactor).
**Fix path:** each core engine exports its input schema (the pattern
`generationTrialInputSchema` already uses); hosts import instead of re-declare.
Add a structural test: every `/cognitive/*` route schema is imported from core.

### TD-03 · ACCEPTED (documented) — per-surface sampling windows are contracts

Web hypercorrection reads 2000 revlog rows, server/MCP read 200 — with more
than 200 rows of history the surfaces answer differently for the same learner.
Resolution: the window is part of each surface's contract (web is the product
UI with a long history; agent surfaces sample tightly) — documented in
ADR-0004 and enforced where it matters: the parity suite (TD-04) seeds below
the smallest window and asserts identical answers, so a divergence inside any
window still fails CI.

### TD-04 · FIXED (`549e0a3`) — cross-host parity suite

The drift in TD-01/TD-02 was invisible because each host is tested in
isolation with its own fixtures. **Fix shipped:** `tests/e2e/tier4-scenarios/cross-host-parity.test.ts` —
seeds one scripted history (corrections, armed miss, an undone review)
through the canonical web pipeline and asserts identical hypercorrection,
metacognition-trial, stats/today/forecast and deck-count answers through
the web handler, the headless server's node:http dispatch and the MCP
stdio subprocess. Delta-based assertions; runs in CI per the owner's
CI-only test policy.

## P2 — structural debt (schedule, don't scramble)

### TD-05 · FIXED (#95 + #97 + #PR-E) — engines bundle zod schemas + scenario corpora + logic

25 engine files >800 LOC; the biggest (`dynamic-assessment/zpd-engine.ts`,
1,854) is ~80% hardcoded scenario data. The data is _content_, not logic — it
inflates diffs, merge conflicts, and review noise. **Fix path:** for engines
touched anyway, split `<domain>/content.ts` (scenario constants) from
`<domain>-engine.ts`. No big-bang split.

**Shipped (complete — every engine file >800 LOC split, ~14,850 lines of
corpora moved across three batches):** each engine now keeps only logic with
verbatim corpora in `<domain>/content.ts`, re-exported from the engine (or
served via accessors where the constant was module-private) so no import
path changed — batch 1 (#95): `dynamic-assessment` (1,905→425),
`productive-failure` (1,822→485), `spatial` (1,555→1,193), `anchored`
(1,478→563), `model-inquiry` (1,394→626), `system-dynamics` (1,377→695),
`complex-problem-solving` (1,258→557), `prototype-exemplar` (1,421→1,126);
batch 2 (#97): `reciprocal-teaching` (1,215→733), `scaffolding`
(1,197→702), `contrasting` (1,120→381), `dialectic` (1,106→471),
`inquiry` (1,051→507), `argumentation` (1,044→529), `interactivity`
(971→571), `peer-instruction` (960→345), `equilibrium` (945→547);
batch 3 (#PR-E): `knowledge-graph/schema-distillation` (969→632),
`interleaving/structural-invariance` (937→626), `practice/cat` (862→629),
`conceptual-change` (859→322), `collaborative` (852→487), `dualprocess`
(851→294), `apprenticeship` (846→376), `explanation` (841→492),
`flexibility` (821→413), `metacognition/hypercorrection` (809→633).
TD-02 contract schemas stayed in every engine; no test file was touched.

### TD-06 · PARTIAL (#PR-C) — duplicated micro-helpers inside core

`clamp` ×17 in 14 files (despite `math.ts`), day-key/ISO-slice helpers ×11,
calibration math ×5, `hashString` ×2. **Shipped:** `math.ts` now owns the
canonical `clamp` (3-arg) and `hashString` (FNV-1a 32-bit, verbatim from
motivation.ts) with invariants documented; 11 files migrated with zero
behavior change — elo, prototype-exemplar, spatial (re-export keeps the
subpath API), motivation, habits (inline FNV + day-key), curriculum/lhcf
slug, share checksum, notification-center (→ streaks `localDayKey`), fsrs
forecast, freshStart, exposure. **Intentionally kept:** fixed-bound
one-arg variants (`clamp01`, `clampPct`, spatial's rounded clamp, the
analytics [0,100] closure) — different semantics, not duplicates; the
calibration "×5" turned out to be five distinct domain functions, not
copies. Remaining `clamp` locals migrate on next touch of their files.

### TD-07 · FIXED (#78) — `practice` exported; barrel risk realized and contained

Name-collision risk grows with every domain; nothing is tree-shakeable.
`practice` is now exported from the barrel (PR #78) — and the predicted
collision immediately materialized: `normalizeAnswer` exists in both
`cards.ts` and `practice/text.ts`, so the root barrel needed an explicit
resolution (kept the pre-existing `./cards` binding; the
`@learning-hub/core/practice` subpath keeps its own). `export *` stays.

Tree-shaking is now demonstrated, and the missing half was the declaration:
`packages/core/package.json` declared no `sideEffects`, so the ESM default
("may have side effects") kept every module the barrel re-exported, and the
barrel cost 3,222,306 B of eager reach for a one-symbol import against
2,382,816 B for the deep import of the same module (esbuild 0.28.2, a static
upper bound, not browser bytes). Declaring `"sideEffects": false` there is the
one line that lets a bundler drop an unused re-export;
`scripts/check-perf-budget.mjs` now reads that declaration instead of assuming
it, and `apps/web` still declares none, which is why the four eager findings in
`scripts/perf-eager-baseline.json` are `direct` rather than `indirect`.

### TD-08 · FIXED (#78 + #PR-C) — 6 of 7 wrapped, 1 documented exception

`analytics`, `achievements`, `journal/weekly`, `curriculum/skills`,
`images/[id]` (intentional: binary response), `review/stats`, `graph` — these
returned bare JSON without the ApiError envelope, so their failure shape
differed from every other route. **Shipped (PR #78):** analytics, achievements, journal/weekly,
curriculum/skills and graph now return the ApiError envelope. **Shipped
(#PR-C):** `review/stats` wrapped in `withRoute` (the last bare-JSON route);
`images/[id]` documented as the deliberate binary exception in the
`lib/api.ts` header — every `/api` route now either shares the
`{ error, detail? }` failure shape or is that one documented route.

### TD-09 · FIXED (#76) — typed query-key factory + 60 sites migrated

No key factory; `'decks'` appears as a literal in 22 files, invalidations
scattered. One factory exists (`lib/curriculum-api.ts` `curriculumKeys`) —
the model to replicate. **Fix path:** add `src/lib/query-keys.ts`, migrate
mechanically when feature agents are idle (wide but shallow).

### TD-10 · FIXED (#78) — zustand removed

Declared in `apps/web/package.json`, zero `create(` usage, no stores dir.
**Fix path:** remove it (or adopt it consciously); either way the stack
description in README/ARCHITECTURE stops advertising it.

### TD-11 · FIXED (#PR-A) — `apps/server` routes.ts is a monolith with parity gaps

**Fix shipped:** the 3,334-line `routes.ts` monolith is split into
`src/routes/<area>.ts` modules (`system`, `review`, `interleaving`,
`cognitive`, `advanced`, `studios`) with the same `Route[]` table pattern —
`routes.ts` is now a 9-line composition root re-exporting `dispatch`,
`routes`, `prototypeExemplarRouteJson` so `apps/server/src/index.ts` and the
cross-host parity tests keep their import surface. All 89 existing routes
kept their paths, validation, and registration order. The missing domains
landed as new area modules reusing the shared repos: `curriculum` (5 routes),
`ideas` (7), `focus` (10), `habits` (4), `notes` (7) — plus
`/cognitive/exposure`, `/cognitive/workload`, `/cognitive/weakness` and
`/cognitive/load` computation routes (Krashen exposure ledger, forecast
workload, confusion-pair weakness radar, CLT benchmarks + Paas/flow
evaluation). Every body/query stays zod-validated (`readJson`/`readQuery`);
`Route.method` remains `GET | POST` (deletes are POST subpaths).

### TD-12 · FIXED (#78) — leaf-module types broke both cycles

`spatial/palace-engine.ts:14` and `knowledge-graph/traversal.ts:13` import
types from their own barrels (`./index` re-exports them back). Erased at
runtime, so `packages/core/tests/architecture.test.ts` (deliberately) does
not flag them — but they make hoisting order load-bearing for any future
value import. **Fix path:** move the imported types into leaf modules when
the files are touched anyway.

### TD-13 · FIXED (#PR-C) — architecture docs drift

All headline claims re-verified against code (counted, not guessed) and the
drifted numbers corrected across `PROJECT_ARCHITECTURE.md`,
`ARCHITECTURE.md`, `README.md`, `PROJECT_CONTEXT.md`, with a
"Verified against codebase: 2026-11-21" date: 128 MCP tools (was 51/93),
58 CLI commands (was 25/47), zustand removed from the stack description
(TanStack Query + React local state), 94 tables (was 92), 29 migrations (was
27), 47 repos (was 40), 10 card formats (was 8, list corrected), PBKDF2
210k iterations (was 100k), Node 24, AI SDK 7, 300+ test files. Where cheap,
doc claims stay next to registry tests that fail when the code moves.

### TD-14 · OPEN (waits for a measured number) — the core barrel's Node-only edges are lazy, and their bundle cost is unmeasured

`packages/core/src/index.ts` is imported by every web page, so anything it
reaches through a **static** `import`/`export` lands in the browser graph.
Measured on 2026-12-02 with `npm run check:client-graph` (added in the same
change): **zero static Node-only edges**. Every Node-only dependency is reached
through `await import()` inside a function, i.e. an async chunk, not a static
pull:

| Edge                                 | Where it is imported                                               |
| ------------------------------------ | ------------------------------------------------------------------ |
| `@learning-hub/db`                   | `ai/settings.ts:13-14` (`await import('@learning-hub/db')`)        |
| `better-sqlite3`                     | `anki.ts:1123` (Node default opener, deliberately lazy)            |
| `node:fs` / `node:path` / `node:url` | `plugin-loader.ts:252-254` (directory scanning, deliberately lazy) |

**This is not a correctness problem, and the CI evidence says so.** The
`Production build` job passed on `28546f3d6` (run `46720945909`, 2026-12-01
18:58Z) and on `bba216c78` (run `46706721425`, 17:44Z), both with these edges
present. The app builds. Nothing here is a P0.

**What is missing is the number.** Whether those three async chunks cost a
client anything needs a real Next production build's chunk report. That cannot
be produced in this workspace (2 GB box, the Next build OOMs). CI is back on
push to main only (`0929d3bf`: no `pull_request` trigger), so the
`Production build` job runs after a merge rather than on a PR head, and its log
is where a real chunk report would come from if the job printed one. An esbuild
probe on the i18n subpath entry measured 1,550,876 raw / 280,162 gzip,
indicative of that subpath only, **not** a Next build and not attributable to
these edges.

**Trigger to start the work:** a measured client chunk for `@learning-hub/db`,
`better-sqlite3` or `node:fs` in a real build, large enough to matter. Until
then this stays deferred: the lazy imports are the intended design (they are
what lets `media.ts`, `anki.ts` and `plugin-loader.ts` degrade gracefully in a
browser), so removing them without a measured cost is churn.

**What whoever picks this up will hit.** The obvious first move — drop the
`settings` re-export from `ai/index.ts` and repoint `apps/web/src/lib/ai.ts`
plus `apps/mcp/src/tools/ideas.ts` at `ai/settings` — fails typecheck, because
`media.ts:9` imports the same symbol through `./ai`:

```
packages/core/src/media.ts(9,10): error TS2305: Module '"./ai"' has no exported member 'getActiveAIClientFromDb'.
```

`media.ts:9` imports `getActiveAIClientFromDb` through `./ai`, and `media.ts` is
exported from the barrel (`index.ts:59`), so the injection refactor has to touch
`media.ts` and the two spies in `packages/core/tests/media.test.ts:94,130` in
the same change.

**Guard shipped:** `scripts/check-client-graph.mjs` walks the static graph from
the barrel, prints the chain that reaches any Node-only module, and exits 1 on a
static edge (verified by planting `import { db } from '@learning-hub/db'` in
`media.ts`: exit 1, `index.ts -> media.ts -> @learning-hub/db`). `--strict`
also fails on the lazy edges. Acceptance for this item is
`npm run check:client-graph --strict` exiting 0.

### TD-15 · OPEN (waits for a real-build number) — zod ships 443 KB on the esbuild bound, 257.6 KB of it locale tables

Measured 2026-12-04 with esbuild 0.28.2 (the version `check-route-bytes.mjs` pins), minified:
`import { z } from 'zod'` is **443.3 KB (453,911 B), 91.2 KB gzip**, and 64 inputs under
`node_modules/zod/v4/locales/` contribute **257.6 KB**. The cause is in the package: `zod/index.js`
reaches `export * as locales from "../locales/index.js"`, and so do `zod/mini` (417.3 KB) and
`zod/v4/core` (399.0 KB), so no import path in 4.6.7 avoids the tables. 4.6.7 is the newest version.
`check:route-bytes` counts zod on **255 of 264 routes** (453,767 B on most, 457,799 B on `/scene` and
`/settings/privacy`), so the finding is "nearly everywhere", not "five routes": the five routes
(`/boards`, `/planner`, `/schedule`, `/tasks`, `/tasks/projects/detail`) are only the ones where a page
imports zod _directly_ (`check:perf`, via four `apps/web/src/lib` files). The rest reach it through
the core barrel.

**Real-build figure: not measured.** `next build` does not finish on a 2 GB box, and Turbopack/webpack
may shake the namespace (zod declares `sideEffects`), so 257.6 KB is an esbuild upper bound until a
build says otherwise. On a build box: `cd apps/web && next build && grep -l 'bajt' .next/static/chunks/*.js`
(`bajt` appears only in a locale table). A hit means the tables ship: record the chunk and its size here.
No hit means the bundler already drops them and this item closes.

**Trigger to start the work:** that grep hits. Then BUNDLE-5 moves the four client libs behind a
server boundary, and the barrel work (BUNDLE-3) removes the core path.

**Guard shipped:** `zod` is in `packages/core/src/perf/heavy-modules.json`, so a sixth route that imports
it eagerly fails `check:perf`.

**Update 2026-12-08 (#7391).** The guard fired on six routes (`/focus/max`, `/pages`, `/pages/print`,
`/search/result`, `/secrets`, `/settings/text-display`) and the finding was mostly the instrument:
`check:perf` read `import { type A } from 'x'` as a value import, so a route was charged for zod
through a clause the compiler erases. With the parser fixed (`clauseIsTypeOnly`), the route walk
reports **25 routes and 22 importers** where it reported 261 and 29 - 234 of the old routes had no
path to zod except a type-only clause, most through one line of
`apps/web/src/ui/FeynmanExplanationCard.tsx` that the `@/ui` barrel re-exports everywhere. The
accepted 258/57 in `scripts/perf-eager-baseline.json` was recorded with the bug and is now an upper
bound; it comes down with a `--write-baseline` run on the merge lane, never by hand. The two routes
that really did ship zod on first load are `/focus` and `/focus/max`: the Max Focus exit gate
validates the device-held PIN vault with `pinVaultSchema` in the browser, and that gate now loads
through `next/dynamic`, so zod is in its own chunk. The 443 KB bound and the "255 of 264 routes" line
above still describe a build, because the layout's own chain
(`AppShell` -> `OnboardingWizard` -> `core/tasks/short-syntax` -> `core/tasks/repeat` -> zod) puts
zod in the shared chunk; that is #2089, not this gate.

## FIXED (evidence)

| Item                                                                                           | Commit    | Note                                                                                                       |
| ---------------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| Hypercorrection + metacognition JOL derivation drift (undo-exclusion, per-host inline mappers) | `495b385` | one repo (`repos/cognitive-trials.ts`) + one core mapper; server/MCP gained web's undo-exclusion semantics |
| fsrs.ts ↔ fsrs-optimizer.ts runtime cycle                                                      | `caaa764` | optimizer re-export moved to `src/index.ts`; guard test added                                              |
| generation engine ↔ own-barrel runtime cycle                                                   | `caaa764` | `generation/shared.ts` leaf module                                                                         |
| No acyclicity/dependency enforcement for core                                                  | `caaa764` | `packages/core/tests/architecture.test.ts` (verified to fail on planted cycles)                            |
