# Platform Spec Entries - Core Modules T

**Status:** reachable - `packages/core/src/productive-failure/index.ts` exists and the import graph reaches it; `packages/core/tests/quotes-context-cap.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 144, file 2 of 3: five core modules, P-R range continued. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1650

What it does: Productive Failure and Canonical Consolidation core exports. The barrel re-exports `pf-engine` from the directory.

Repo placement: `packages/core/src/productive-failure/index.ts` (6-line barrel).

Rules:

- The barrel exports the productive-failure engine from `pf-engine`.
- Header identifies the domain as Productive Failure and Canonical Consolidation.

Acceptance:

- [x] `productive-failure/index.ts` re-exports `pf-engine`
- [x] Domain identified as Productive Failure and Canonical Consolidation

Baseline: Implemented. Productive-failure engine shipped in packages/core.

Dependencies: related research line to pretesting PLAT-1649; engine internals live in `pf-engine.ts`.

Notes: Thin barrel entry; the engine file carries the substance. Canonical consolidation naming is recorded as the repo's domain label.

### PLAT-1651

What it does: Prototype-exemplar barrel. Re-exports the prototype-exemplar engine and a study-plan companion module.

Repo placement: `packages/core/src/prototype-exemplar/index.ts` (2-line barrel).

Rules:

- Barrel exports `prototype-exemplar-engine` and `study-plan`.

Acceptance:

- [x] `prototype-exemplar/index.ts` re-exports the engine and study-plan modules

Baseline: Implemented. Prototype-exemplar engine and study-plan shipped in packages/core.

Dependencies: none pinned in the barrel; study-plan companion ties category learning to planning.

Notes: Thin barrel entry; engine and study-plan internals live in their own files.

### PLAT-1652

What it does: Quotes - deterministic daily pick (stable within one day) and milestone quotes for level-ups and streak records. The pick is a seeded hash of the YYYY-MM-DD date key, so the server and any cached client agree on the day's quote without sharing state. Minimal quote shape `QuoteLike` (with optional `id`) keeps the pickers decoupled from DB rows - DB rows satisfy it.

Repo placement: `packages/core/src/quotes.ts` (48 lines).

Rules:

- Daily pick is deterministic: seeded hash of the YYYY-MM-DD date key, stable within one day.
- Server and cached clients agree on the pick without sharing state (both hash the same date key).
- Milestone quotes exist for level-ups and streak records.
- Pickers work on the minimal `QuoteLike` shape; DB rows satisfy it structurally.

Acceptance:

- [x] Deterministic daily quote via seeded hash of the YYYY-MM-DD date key
- [x] Milestone quotes for level-ups and streak records
- [x] `QuoteLike` minimal shape decouples pickers from DB rows
- [x] Server and cached clients agree without shared state

Baseline: Implemented. Quotes module shipped in packages/core.

Dependencies: `dateKeyOf` from streaks PLAT-1588; `hashString` from motivation PLAT-1639.

Notes: The no-shared-state agreement is the point: cached clients render the same daily quote offline.

### PLAT-1653

What it does: Readiness domain barrel. Re-exports model, forecast, aggregate, gap and report modules.

Repo placement: `packages/core/src/readiness/index.ts` (5-line barrel).

Rules:

- Barrel exports model, forecast, aggregate, gap, report.

Acceptance:

- [x] `readiness/index.ts` re-exports model, forecast, aggregate, gap, report

Baseline: Implemented. Readiness domain shipped in packages/core.

Dependencies: consumed by exam-readiness style API handlers (see the readiness route family under PLAT-1240-class entries).

Notes: Thin barrel entry; the five submodules carry the substance (model definition, forecasting, aggregation, gap analysis, reporting).

### PLAT-1654

What it does: Reading pipeline. SuperMemo-style incremental reading: a daily fragment chunker, Readwise-style highlight resurfacing, triage transitions, and a Ghostreader-style cloze prompt guardrailed to the provided text only. Pure logic - the DB layer persists positions and results.

Repo placement: `packages/core/src/reading.ts` (215 lines).

Rules:

- Pure logic; positions and results are persisted by the DB layer, not the module.
- Incremental reading uses a daily fragment chunker (DAY_MS constant of 86,400,000).
- Highlight resurfacing is Readwise-style.
- Triage transitions manage the reading queue.
- The cloze prompt is Ghostreader-style and guardrailed to the provided text only - it does not draw on outside knowledge.

Acceptance:

- [x] Daily fragment chunker for incremental reading with a DAY_MS day constant
- [x] Readwise-style highlight resurfacing
- [x] Triage transitions over the reading queue
- [x] Ghostreader-style cloze prompt guardrailed to the provided text only
- [x] Pure logic; persistence in the DB layer

Baseline: Implemented. Reading pipeline shipped in packages/core.

Dependencies: reading route handler PLAT-1316 (API surface); the `read_highlights`-family tables for persisted positions and highlights.

Notes: The guardrail (provided text only) is the safety property on the cloze prompt; it keeps generated clozes answerable from the fragment.

---

_Batch 144, file 2 of 3. Entries PLAT-1650 through PLAT-1654. Sources: packages/core/src heads (productive-failure/, prototype-exemplar/, quotes.ts, readiness/, reading.ts), 2026-11-29._
