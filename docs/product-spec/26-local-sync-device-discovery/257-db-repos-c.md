# Device & Sync Spec Entries - DB Repositories C

**Status:** reachable - `packages/db/src/repos/commitments.ts` exists and the import graph reaches it; `packages/db/tests/natural-key-goals-commitments.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 147, file 1 of 3: packages/db repositories (commitments, context-variability, curriculum, delayed-feedback, dialectic). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1156 Commitments repository contract

What it does: Commitments repository - precommitment contracts and honest accountability tracking. The header cites Ariely and Wertenbroch 2002 and Bryan et al. 2010 as the precommitment-device research basis, recorded descriptively. Uses `dayKey` from core for day bucketing and `pendingTombstone` for soft deletes.

Repo placement: `packages/db/src/repos/commitments.ts` (203 lines).

Rules:

- Precommitment contracts persist with accountability tracking.
- Day bucketing via core `dayKey` (the shared local-day convention).
- Soft deletes via `pendingTombstone`.
- Research citations in the header recorded descriptively.

Acceptance:

- [x] Precommitment contracts and accountability tracking persist
- [x] `dayKey` from core used for day bucketing
- [x] Soft deletes via `pendingTombstone`

Baseline: Implemented. Commitments repository shipped in packages/db.

Dependencies: core `dayKey` convention PLAT-1665; sync tombstone convention (sync module).

Cross-references: DISC-801 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Honest accountability means the tracking records what happened, not what the goal hoped for.

### DISC-1157 Context variability repository contract

What it does: Context variability repository: study sessions (where and when), performance goals, and the audit that joins them to the review log. Cards, schedules and reviews are never written by this repository. Uses `CTX_DEFAULTS` from core.

Repo placement: `packages/db/src/repos/context-variability.ts` (392 lines).

Rules:

- Persists study sessions (where/when) and performance goals, plus the audit joining them to revlog.
- Never writes cards, schedules or reviews.
- Defaults come from core `CTX_DEFAULTS`.

Acceptance:

- [x] Study sessions and performance goals persist
- [x] Audit joins sessions to the review log
- [x] No writes to cards, schedules or reviews
- [x] `CTX_DEFAULTS` sourced from core

Baseline: Implemented. Context variability repository shipped in packages/db.

Dependencies: context-variability core PLAT-1642-era contract (PLAT-1106 DISC entry covers the core contract).

Cross-references: Duplicate of DISC-802 (canonical) for the same repository; DISC-500 covers the test file.

Notes: The never-write rule keeps the audit read-side honest: it observes learning, it does not change it.

### DISC-1158 Curriculum repository contract

What it does: Curriculum repository - import/export of LHCF courses. Shared by every host (web handlers, MCP tools, CLI) so a course imported anywhere behaves identically. Import is an idempotent UPSERT keyed by slugs: the same course slug updates the course in place and is never duplicated.

Repo placement: `packages/db/src/repos/curriculum.ts` (516 lines).

Rules:

- Import/export format is LHCF.
- Import is an idempotent UPSERT keyed by slugs: same slug means update in place, never duplicate.
- One implementation shared by web handlers, MCP tools and the CLI.

Acceptance:

- [x] LHCF course import/export implemented
- [x] Import is idempotent UPSERT keyed by slugs
- [x] Shared by web handlers, MCP tools and CLI

Baseline: Implemented. Curriculum repository shipped in packages/db.

Dependencies: curriculum core barrel DISC-1099; LHCF format family PLAT-1345 (course export/import).

Cross-references: DISC-803 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Slug-keyed idempotency is what makes re-importing a course safe on every host.

### DISC-1159 Delayed feedback repository contract

What it does: Delayed-feedback repository (the header cites Butler and Roediger 2008: delaying feedback until after the response improved final-test performance over immediate feedback, recorded descriptively). When a deck runs delayed feedback, grades are committed blind (no answer shown), so the misses of the last 24 hours are restudied - front AND back - at the start of the next session, before any new card. This module owns that query; handlers and pages never inline it.

Repo placement: `packages/db/src/repos/delayed-feedback.ts` (77 lines).

Rules:

- Delayed-feedback decks commit grades blind (no answer shown at grade time).
- Misses from the last 24 hours are restudied front AND back at the start of the next session, before any new card.
- The restudy query lives only here; handlers and pages never inline it.

Acceptance:

- [x] Blind grade committing for delayed-feedback decks
- [x] Last-24h misses restudied front and back before any new card next session
- [x] Query owned by this module only

Baseline: Implemented. Delayed-feedback repository shipped in packages/db.

Dependencies: review pipeline PLAT-1496 (executeReview); feedback timing family PLAT-1514.

Cross-references: DISC-804 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Single-owner query rule prevents divergent restudy windows across surfaces.

### DISC-1160 Dialectic arena repository contract

What it does: Multi-agent dialectic arena DB repository. Persists `dialecticArenaDebates` rows with `DebateTurn` typing from core, with bounded reads via `rowLimit`.

Repo placement: `packages/db/src/repos/dialectic.ts` (124 lines).

Rules:

- Persistence target is `dialecticArenaDebates`.
- Turn typing (`DebateTurn`) comes from core.
- Reads bounded by `rowLimit`.

Acceptance:

- [x] Debates persist to `dialecticArenaDebates`
- [x] `DebateTurn` type shared from core
- [x] Bounded reads via `rowLimit`

Baseline: Implemented. Dialectic arena repository shipped in packages/db.

Dependencies: dialectic engine PLAT-1616 (core).

Cross-references: DISC-805 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Core-types-in-repo is the standing convention; the arena's turn shape is defined once in core.

---

_Batch 147, file 1 of 3. Entries DISC-1156 through DISC-1160. Sources: packages/db/src/repos heads (commitments.ts, context-variability.ts, curriculum.ts, delayed-feedback.ts, dialectic.ts), 2026-11-29._
