# Device & Sync Spec Entries - DB Repositories D

**Status:** reachable - `packages/db/src/repos/difficulty-audit.ts` exists and the import graph reaches it; `packages/db/tests/exam-prep-cram.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 147, file 2 of 3: packages/db repositories (difficulty-audit, elaborative-interrogation, exam-prep, exposure, focus-extras). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1161 Difficulty audit repository contract

What it does: Difficulty-audit DB repository - the measured-behavior derivation shared by the web handler, the headless server, the MCP tool and the CLI. The header records the house rule descriptively: reusable queries live in repos so every host computes the same numbers (the file's own AGENTS.md citation). Pure read path: revlog plus cards, filtered through revlog_undos; append-only tables stay append-only (the file's "Hard Rule #8" note, recorded descriptively).

Repo placement: `packages/db/src/repos/difficulty-audit.ts` (90 lines).

Rules:

- Pure read path over revlog plus cards.
- revlog_undos filter applies so undone reviews do not count.
- Append-only tables are never mutated by this repo.
- One derivation shared by web handler, headless server, MCP tool and CLI.

Acceptance:

- [x] Measured-behavior derivation shared across all four hosts
- [x] Read path over revlog plus cards filtered through revlog_undos
- [x] Append-only tables unmutated

Baseline: Implemented. Difficulty-audit repository shipped in packages/db.

Dependencies: difficulty-audit engine PLAT-1617 (core); route-level contract DISC-806.

Cross-references: DISC-806 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: House-rule citations (AGENTS.md, Hard Rule #8) are recorded as the file's own notes, not adopted as spec directives.

### DISC-1162 Elaborative interrogation repository contract

What it does: Elaborative Interrogation repository. Persists the fact bank, per-fact adaptive state and an append-only attempt log. Grading and scheduling logic is pure and lives in `@learning-hub/core/elaborative-interrogation`; this file only stores and reads. Day numbers are integer days since the Unix epoch (UTC), matching the core engine.

Repo placement: `packages/db/src/repos/elaborative-interrogation.ts` (273 lines).

Rules:

- Persists fact bank, per-fact adaptive state, and an append-only attempt log.
- Grading and scheduling stay in core; this repo only stores and reads.
- Day numbers are integer days since the Unix epoch in UTC, matching the core engine exactly.

Acceptance:

- [x] Fact bank, adaptive state and append-only attempt log persisted
- [x] No grading/scheduling logic in the repo (core owns it)
- [x] Day numbering is integer days since Unix epoch UTC, matching core

Baseline: Implemented. Elaborative-interrogation repository shipped in packages/db.

Dependencies: elaborative-interrogation core PLAT-1622.

Cross-references: DISC-505 pins the test file.

Notes: The epoch-day convention matching core is the alignment rule that keeps adaptive state consistent across the boundary.

### DISC-1163 Exam prep repository contract

What it does: Exam prep repository - one read-only pipeline for the API, CLI and MCP. It loads cards, runs core's pure planner (`planExamPrep`, `parseExamDate`, `PrepPlan` types) and labels the result. It never writes a review, a schedule or a card.

Repo placement: `packages/db/src/repos/exam-prep.ts` (131 lines).

Rules:

- Read-only pipeline shared by API, CLI and MCP.
- Planning is core's pure `planExamPrep`; the repo loads cards and labels the result.
- Never writes reviews, schedules or cards.

Acceptance:

- [x] One pipeline shared by API, CLI and MCP
- [x] Core `planExamPrep`/`parseExamDate` used for planning
- [x] No writes to reviews, schedules or cards

Baseline: Implemented. Exam-prep repository shipped in packages/db.

Dependencies: exam-prep core PLAT-1627.

Cross-references: DISC-808 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Read-only planning repos keep "what if" surfaces side-effect free.

### DISC-1164 Exposure ledger repository contract

What it does: Ambient Exposure Ledger repository - reusable persistence and query helpers for incidental encounters of vocabulary and technical terms across reading, notes and lessons. `exposure_events` is append-only; every row is one encounter. Rollups (counts, distinct days) are computed at read time so the promotion rule in `@learning-hub/core/exposure` stays the single source of truth.

Repo placement: `packages/db/src/repos/exposure.ts` (191 lines).

Rules:

- `exposure_events` is append-only; one row per encounter.
- Rollups (counts, distinct days) computed at read time, never stored.
- The promotion rule lives only in core exposure; the repo does not duplicate it.

Acceptance:

- [x] Append-only `exposure_events` with one row per encounter
- [x] Rollups computed at read time
- [x] Promotion rule sourced from core exposure only

Baseline: Implemented. Exposure ledger repository shipped in packages/db.

Dependencies: exposure ledger core PLAT-1629; route contract PLAT-1301.

Notes: Read-time rollups are the consistency mechanism: there is no stored counter that can drift from the events.

### DISC-1165 Focus extras repository contract

What it does: Focus extras repository - distraction apps/sites blocklist, structured routines (morning/evening rituals) and time-boxed routine steps. Persists over `distractionApps`, `routines` and `routineSteps` schema tables, with soft deletes via `pendingTombstone` and multi-row writes via `withTransaction`.

Repo placement: `packages/db/src/repos/focus-extras.ts` (262 lines).

Rules:

- Three persisted families: distraction blocklist, routines, routine steps.
- Routine steps are time-boxed.
- Soft deletes via `pendingTombstone`.
- Multi-row writes go through `withTransaction`.

Acceptance:

- [x] Blocklist, routines and routine steps persist over their schema tables
- [x] Routine steps time-boxed
- [x] Soft deletes via `pendingTombstone`; multi-row writes transactional

Baseline: Implemented. Focus extras repository shipped in packages/db.

Dependencies: focus family PLAT-1499; transaction helper in packages/db PLAT-1605-era.

Cross-references: Duplicate of PLAT-1302 (canonical) for the same repository; DISC-510 covers the test file.

Notes: Routines and blocklists are "extras" around the focus session itself; the session core lives elsewhere.

---

_Batch 147, file 2 of 3. Entries DISC-1161 through DISC-1165. Sources: packages/db/src/repos heads (difficulty-audit.ts, elaborative-interrogation.ts, exam-prep.ts, exposure.ts, focus-extras.ts), 2026-11-29._
