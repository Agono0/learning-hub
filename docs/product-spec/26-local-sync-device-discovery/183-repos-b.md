# Core contracts: db repositories B (telemetry, trials, commitments, context variability, curriculum)

**Status:** reachable - `packages/db/src/repos/cognitive-telemetry.ts` exists and the import graph reaches it; `packages/db/tests/natural-key-goals-commitments.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{cognitive-telemetry,cognitive-trials,commitments,context-variability,curriculum}.ts` (read this session).

### DISC-799 Cognitive telemetry repository contract

- **What it does:** repos/cognitive-telemetry.ts (65 lines) persists real-time cognitive load telemetry events.
- **Repo placement:** `packages/db/src/repos/cognitive-telemetry.ts` over the cognitiveTelemetryEvents table.
- **Rules:**
  - recordCognitiveTelemetryEvent appends events; reads bound through rowLimit.
- **Acceptance:**
  - [ ] Events persist and query back in order.
- **Baseline:** [x] Implemented: `packages/db/src/repos/cognitive-telemetry.ts` shipped.
- **Dependencies:** DISC-733, PLAT-1267.
- **Cross-references:** Duplicate of PLAT-1673 (canonical) for the same subject.
- **Notes:** Telemetry is append-only by shape; analysis reads, never rewrites.

### DISC-800 Cognitive trials repository contract

- **What it does:** repos/cognitive-trials.ts (105 lines) holds the shared read-only queries that turn raw revlog history into the trial shapes the metacognition engines consume.
- **Repo placement:** `packages/db/src/repos/cognitive-trials.ts` (the header records the fixed drift: web handlers, the headless server, and MCP tools each re-implemented these queries, and only the web handlers excluded undone reviews, so an erased review still counted on other hosts).
- **Rules:**
  - One definition for the calibration profile and hypercorrection crucible trial shapes, consumed by every host.
  - Undone reviews are excluded uniformly (revlog_undos respected everywhere).
- **Acceptance:**
  - [ ] An undone review counts on no host.
- **Baseline:** [x] Implemented: `packages/db/src/repos/cognitive-trials.ts` shipped.
- **Dependencies:** DISC-733, DISC-792.
- **Cross-references:** Duplicate of PLAT-1674 (canonical) for the same subject.
- **Notes:** This is one of the drift classes the cross-host parity suite (DISC-792) now guards.

### DISC-801 Commitments repository contract

- **What it does:** repos/commitments.ts (203 lines) persists precommitment contracts and honest accountability tracking (the header cites Ariely and Wertenbroch and Bryan et al. as the repo's framework notes).
- **Repo placement:** `packages/db/src/repos/commitments.ts` with core dayKey and sync tombstones.
- **Rules:**
  - Contracts and their outcomes persist with day-keyed accountability.
  - Deletes tombstone for sync (DISC-461).
- **Acceptance:**
  - [ ] Contract state transitions persist with their day keys.
- **Baseline:** [x] Implemented: `packages/db/src/repos/commitments.ts` shipped.
- **Dependencies:** DISC-461.
- **Cross-references:** Duplicate of DISC-1156 (canonical) for the same subject.
- **Notes:** Honest tracking means missed commitments stay visible; the repo has no delete-and-forget path.

### DISC-802 Context variability repository contract

- **What it does:** repos/context-variability.ts (392 lines) stores study sessions (where and when), performance goals, and the audit that joins them to the review log.
- **Repo placement:** `packages/db/src/repos/context-variability.ts` over core CTX_DEFAULTS and NOISE_LEVELS.
- **Rules:**
  - Cards, schedules, and reviews are never written here: context is observational.
  - The audit joins context to revlog without mutating either.
- **Acceptance:**
  - [ ] The audit reads but never writes review data.
- **Baseline:** [x] Implemented: `packages/db/src/repos/context-variability.ts` shipped.
- **Dependencies:** DISC-801, DISC-330.
- **Cross-references:** DISC-1157 is a duplicate entry for the same repository (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-500 pins the test file.
- **Notes:** The write-scope restriction is the contract: measurement cannot distort the thing measured.

### DISC-803 Curriculum repository contract

- **What it does:** repos/curriculum.ts (516 lines) imports and exports LHCF courses, shared by every host so a course imported anywhere behaves identically.
- **Repo placement:** `packages/db/src/repos/curriculum.ts`.
- **Rules:**
  - Import is an idempotent upsert keyed by slugs: same course slug updates in place, never duplicates.
  - Lessons, modules, and project stages match by slug, so learner progress survives re-import.
- **Acceptance:**
  - [ ] Re-importing a course preserves progress and creates no duplicates.
- **Baseline:** [x] Implemented: `packages/db/src/repos/curriculum.ts` shipped.
- **Dependencies:** PLAT-1279, DISC-757.
- **Cross-references:** Duplicate of DISC-1158 (canonical) for the same subject.
- **Notes:** Slug-keyed upsert is what makes "import the new version" a safe everyday operation.
