# E2E test contracts: tier 3 combinations A

Grounded in `tests/e2e/tier3-combinations/{cli-remote-sync,cross-feature,dialectic-flow,exam-prep-surfaces,images-flow}.test.ts` (read this session).

### DISC-779 E2E CLI remote sync contract

- **What it does:** tests/e2e/tier3-combinations/cli-remote-sync.test.ts (146 lines) pins leagues-remote sync and state against the real worker LeagueRoom: the CLI signs with the stored device key, the room verifies and applies, and state prints what the room returned.
- **Repo placement:** `tests/e2e/tier3-combinations/cli-remote-sync.test.ts` over `apps/cli/src/commands/leagues-remote` with the worker's ambient types; the only stub is the network edge.
- **Rules:**
  - The full sign-verify-apply loop runs between the real CLI and the real LeagueRoom class.
  - state renders the room's returned authority state.
- **Acceptance:**
  - [ ] A queued mutation syncs and applies through the room.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/cli-remote-sync.test.ts` shipped.
- **Dependencies:** PLAT-1278, PLAT-1246.
- **Notes:** The dormant groundwork (PLAT-1246) still has a live integration contract: activation flips the gate, not the code.

### DISC-780 E2E cross-feature contract

- **What it does:** tests/e2e/tier3-combinations/cross-feature.test.ts (283 lines) pins cross-feature interactions: decks, skills, cards, revlog, streaks, focus sessions, notes, and sources in combination.
- **Repo placement:** `tests/e2e/tier3-combinations/cross-feature.test.ts` via callRoute with direct db access to the shared tables.
- **Rules:**
  - Features compose: actions in one area produce the pinned effects in another (review into streaks, focus into sessions, notes into sources).
  - Assertions read the database directly to verify side effects, not only route responses.
- **Acceptance:**
  - [ ] The pinned cross-feature flows produce their expected db state.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/cross-feature.test.ts` shipped.
- **Dependencies:** DISC-751, DISC-753.
- **Notes:** Tier 3 exists because tier 1 proves features work and tier 3 proves they work together.

### DISC-781 E2E dialectic flow contract

- **What it does:** tests/e2e/tier3-combinations/dialectic-flow.test.ts (82 lines) pins the full dialectic courtroom flow: initiation, fallacy grading, verdict, and canonical XP award.
- **Repo placement:** `tests/e2e/tier3-combinations/dialectic-flow.test.ts` over `app/api/dialectic/arena/route` with db xpEvents assertions.
- **Rules:**
  - A complete case runs from initiation through fallacy grading to verdict.
  - XP lands in xpEvents through the canonical path (PLAT-1282).
- **Acceptance:**
  - [ ] The pinned case completes with its XP event recorded.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/dialectic-flow.test.ts` shipped.
- **Dependencies:** PLAT-1040, PLAT-1282.
- **Notes:** The XP assertion reads the ledger, not the response: rewards are real only when they persist.

### DISC-782 E2E exam prep surfaces contract

- **What it does:** tests/e2e/tier3-combinations/exam-prep-surfaces.test.ts (210 lines) pins exam prep across surfaces: web route, CLI, and MCP over the same database.
- **Repo placement:** `tests/e2e/tier3-combinations/exam-prep-surfaces.test.ts` via callRoute, runCli, and McpTestClient with examDates, decks, cards, and revlog.
- **Rules:**
  - The exam-prep flow works identically through all three surfaces.
  - Exam dates and review data share one database across the surfaces.
- **Acceptance:**
  - [ ] Plan operations agree across web, CLI, and MCP.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/exam-prep-surfaces.test.ts` shipped.
- **Dependencies:** DISC-689, DISC-770.
- **Notes:** Another parity suite in the tier-3 pattern: the surfaces differ, the answers do not.

### DISC-783 E2E images flow contract

- **What it does:** tests/e2e/tier3-combinations/images-flow.test.ts (87 lines) pins the dual-coding image cycle: upload, storage, and review.
- **Repo placement:** `tests/e2e/tier3-combinations/images-flow.test.ts` over `app/api/images`, `images/[id]`, `cards`, and `review` routes with db decks and revlog.
- **Rules:**
  - An uploaded image stores, attaches to a card, and survives into the review cycle.
  - Reviewing an image card writes revlog like any other card.
- **Acceptance:**
  - [ ] The upload-to-review cycle completes for an image card.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/images-flow.test.ts` shipped.
- **Dependencies:** DISC-777, DISC-753.
- **Notes:** Dual coding only pays if the image is there at review time; the cycle assertion is the whole point.
