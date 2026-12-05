# Device & Sync Spec Entries - Core Modules U

**Status:** reachable - `packages/core/src/study-plan.ts` exists and the import graph reaches it; `packages/core/tests/study-plan.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 145, file 3 of 3: five core modules, S-T range. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1151

What it does: Study planner (M4). Turns course workload plus exam dates plus available minutes into a weekly template the learner can actually follow. The split honors spacing (distributed practice beats cramming - the header cites Dunlosky 2013, recorded descriptively): minutes are spread over as many days as possible, with the rest day excluded. `PlanCourse` is the planner's view of one course. Pure module.

Repo placement: `packages/core/src/study-plan.ts` (134 lines).

Rules:

- Pure module; no I/O.
- Inputs: course workload, exam dates, available minutes per week.
- Output: a weekly template.
- Spacing rule: minutes spread over as many days as possible, rest day excluded.

Acceptance:

- [x] Planner turns workload, exam dates and available minutes into a weekly template
- [x] Distribution honors spacing: spread over max days, rest day excluded
- [x] `PlanCourse` interface defined as the per-course input view
- [x] Pure module

Baseline: Implemented. Study planner shipped in packages/core as M4.

Dependencies: study-plan route family (plan-persistence and study-plan-db in packages/db persist plans); exam dates come from course/exam inputs.

Notes: The spacing-first split is the pedagogical stance of the module: it refuses to cram when days remain.

### DISC-1152

What it does: Successive-relearning barrel. Re-exports the successive-relearning engine (the practice schedule that re-teaches to criterion across spaced sessions).

Repo placement: `packages/core/src/successive-relearning/index.ts` (1-line barrel).

Rules:

- Barrel exports `successive-relearning-engine`.

Acceptance:

- [x] `successive-relearning/index.ts` re-exports `successive-relearning-engine`

Baseline: Implemented. Successive-relearning engine shipped in packages/core.

Dependencies: practice module PLAT-1648 also re-exports a successive-relearning integration from the practice side.

Notes: Thin barrel entry; engine internals live in `successive-relearning-engine.ts`.

### DISC-1153

What it does: Client-side and worker-side end-to-end encryption (E2EE) envelope for backups and cloud sync. Runtime-neutral: relies exclusively on standard Web Crypto (`crypto.subtle`, `crypto.getRandomValues`, `TextEncoder`/`TextDecoder`), available natively in Node 22+, modern browsers, Tauri WebView2 on Windows, and Android WebView Web Workers - zero external crypto dependencies.

Repo placement: `packages/core/src/sync-crypto.ts` (180 lines).

Rules:

- Runtime-neutral: Web Crypto only (`crypto.subtle` + `crypto.getRandomValues` + `TextEncoder`/`TextDecoder`).
- No external crypto dependencies.
- Works in Node 22+, browsers, Tauri WebView2 and Android WebView workers.
- Envelope covers backups and cloud sync payloads end-to-end.

Acceptance:

- [x] E2EE envelope implemented on standard Web Crypto only
- [x] Zero external crypto dependencies
- [x] Runs in Node 22+, modern browsers, Tauri WebView2 and Android WebView workers
- [x] Envelope used for backups and cloud sync

Baseline: Implemented. Sync-crypto envelope shipped in packages/core.

Dependencies: backup PLAT-1604 and cloud-sync PLAT-1599 in packages/db consume the envelope; the sync route family DISC-790/DISC-797 carries it over the wire.

Notes: Web-Crypto-only is a deliberate dependency stance: the same envelope code runs unmodified in every runtime the product ships to.

### DISC-1154

What it does: System-dynamics barrel. Re-exports the system-dynamics engine (stocks, flows and feedback loops over learning state).

Repo placement: `packages/core/src/system-dynamics/index.ts` (1-line barrel).

Rules:

- Barrel exports `system-dynamics-engine`.

Acceptance:

- [x] `system-dynamics/index.ts` re-exports `system-dynamics-engine`

Baseline: Implemented. System-dynamics engine shipped in packages/core.

Dependencies: telemetry and planner surfaces consume dynamics projections.

Notes: Thin barrel entry; engine internals live in `system-dynamics-engine.ts`.

### DISC-1155

What it does: Tasks - the Super Productivity-parity task domain (the header notes mega-run Epic 3, recorded descriptively). Pure model plus ops over the `task_items` shape persisted by packages/db. Everything is deterministic and I/O-free per the core rule: no DB, no fetch, no clock reads - callers pass `now` so tests and handlers stay in control of time. House conventions mirror `habits.ts`: zod schemas at the construction boundary (`createTaskInputSchema` / `updateTaskInputSchema` parse before anything else runs).

Repo placement: `packages/core/src/tasks/index.ts` (405 lines).

Rules:

- Pure model plus ops; deterministic and I/O-free (no DB, no fetch, no clock reads).
- Callers pass `now`; the module never reads the clock itself.
- Zod schemas at the construction boundary: `createTaskInputSchema` and `updateTaskInputSchema` parse before anything else runs.
- Persists over the `task_items` shape owned by packages/db.
- House conventions mirror `habits.ts`.

Acceptance:

- [x] Task domain implemented as pure model plus ops over `task_items`
- [x] No DB, fetch or clock reads inside the module; `now` passed by callers
- [x] `createTaskInputSchema` / `updateTaskInputSchema` zod-parse at the boundary before anything else runs
- [x] Conventions mirror `habits.ts` as documented

Baseline: Implemented. Tasks domain shipped in packages/core.

Dependencies: habits PLAT-1589 (convention source); `task_items` persistence in packages/db; tasks route handler DISC-840.

Notes: The "callers pass `now`" rule is what keeps task logic replayable in tests and deterministic in handlers.

---

_Batch 145, file 3 of 3. Entries DISC-1151 through DISC-1155. Sources: packages/core/src heads (study-plan.ts, successive-relearning/, sync-crypto.ts, system-dynamics/, tasks/), 2026-11-29._
