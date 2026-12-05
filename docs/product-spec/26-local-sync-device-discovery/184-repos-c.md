# Core contracts: db repositories C (delayed feedback, dialectic, difficulty audit, elaborative interrogation, exam prep)

**Status:** reachable - `packages/db/src/repos/delayed-feedback.ts` exists and the import graph reaches it; `packages/db/tests/delayed-feedback.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{delayed-feedback,dialectic,difficulty-audit,elaborative-interrogation,exam-prep}.ts` (read this session).

### DISC-804 Delayed-feedback repository contract

- **What it does:** repos/delayed-feedback.ts (77 lines) owns the delayed-feedback query: when a deck runs delayed feedback, grades commit blind and the last 24h of misses are restudied, front and back, at the start of the next session.
- **Repo placement:** `packages/db/src/repos/delayed-feedback.ts` (the header cites Butler and Roediger 2008 as the repo's framework note).
- **Rules:**
  - This module owns the restudy query; handlers and pages never inline it.
  - Restudy happens before any new card in the next session.
- **Acceptance:**
  - [ ] Misses from the pinned window surface in the next session's restudy set.
- **Baseline:** [x] Implemented: `packages/db/src/repos/delayed-feedback.ts` shipped.
- **Dependencies:** DISC-330.
- **Cross-references:** Duplicate of DISC-1159 (canonical) for the same subject under a spelling variant.
- **Notes:** Blind grading is the mechanism: no answer shown at grade time, so the miss list is honest.

### DISC-805 Dialectic arena repository contract

- **What it does:** repos/dialectic.ts (124 lines) is the multi-agent dialectic arena repository.
- **Repo placement:** `packages/db/src/repos/dialectic.ts` over the dialecticArenaDebates table with core DebateTurn and awardXp from the xp repo.
- **Rules:**
  - Debates persist with their turns.
  - XP awards route through the shared awardXp (PLAT-1282), not a local writer.
- **Acceptance:**
  - [ ] Debate XP lands through the canonical award path.
- **Baseline:** [x] Implemented: `packages/db/src/repos/dialectic.ts` shipped.
- **Dependencies:** DISC-781, PLAT-1282.
- **Cross-references:** Duplicate of DISC-1160 (canonical) for the same subject.
- **Notes:** Even the arena's repository uses the shared XP writer; the single-grading-path rule has no feature exceptions.

### DISC-806 Difficulty-audit repository contract

- **What it does:** repos/difficulty-audit.ts (90 lines) is the measured-behavior difficulty derivation shared by the web handler, headless server, MCP tool, and CLI.
- **Repo placement:** `packages/db/src/repos/difficulty-audit.ts` (the header cites the repo's own AGENTS.md convention that reusable queries live in repos, and Hard Rule #8 on append-only tables, recorded here as descriptive facts).
- **Rules:**
  - Pure read path: revlog plus cards, filtered through revlog_undos.
  - Append-only tables stay append-only; the audit never writes them.
- **Acceptance:**
  - [ ] All four hosts compute identical numbers from the same history.
- **Baseline:** [x] Implemented: `packages/db/src/repos/difficulty-audit.ts` shipped.
- **Dependencies:** DISC-800, DISC-792.
- **Cross-references:** Duplicate of DISC-1161 (canonical) for the same subject under a spelling variant.
- **Notes:** Same pattern as cognitive-trials: the parity suite guards the sameness this repo provides.

### DISC-807 Elaborative-interrogation repository contract

- **What it does:** repos/elaborative-interrogation.ts (273 lines) persists the fact bank, per-fact adaptive state, and an append-only attempt log.
- **Repo placement:** `packages/db/src/repos/elaborative-interrogation.ts` with grading and scheduling pure in `@learning-hub/core/elaborative-interrogation`.
- **Rules:**
  - This file only stores and reads; all grading and scheduling logic lives in core.
  - Day numbers are integer days since the Unix epoch (UTC), matching the core engine.
  - The attempt log is append-only.
- **Acceptance:**
  - [ ] Attempts append; adaptive state updates through the core engine's outputs.
- **Baseline:** [x] Implemented: `packages/db/src/repos/elaborative-interrogation.ts` shipped.
- **Dependencies:** DISC-330, DISC-461.
- **Notes:** The day-number convention is the kind of detail that silently breaks scheduling when repo and engine disagree; here it is pinned in both.

### DISC-808 Exam-prep repository contract

- **What it does:** repos/exam-prep.ts (131 lines) is one read-only pipeline for the API, CLI, and MCP: load cards, run core's pure planner, label the result.
- **Repo placement:** `packages/db/src/repos/exam-prep.ts` over core's parseExamDate and planExamPrep.
- **Rules:**
  - It never writes a review, a schedule, or a card.
  - All planning logic is core's pure planner (DISC-689); the repo is load-and-label only.
- **Acceptance:**
  - [ ] A plan call performs no writes.
- **Baseline:** [x] Implemented: `packages/db/src/repos/exam-prep.ts` shipped.
- **Dependencies:** DISC-689, DISC-782.
- **Cross-references:** Duplicate of DISC-1163 (canonical) for the same subject under a spelling variant.
- **Notes:** Read-only planning means asking "am I ready" can never change the answer.
