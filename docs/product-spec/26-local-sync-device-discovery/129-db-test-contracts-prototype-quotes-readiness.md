# Db test contracts: prototype-exemplar, quotes and ideas, readiness, study plan, reading

Grounded in `packages/db/tests/{prototype-exemplar-repo,quotes-ideas-repo,readiness-repo,study-plan-repo,reading-repo}.test.ts` (read this session).

### DISC-520 Prototype and exemplar repository contract

- **What it does:** tests/prototype-exemplar-repo.test.ts (182 lines) pins the categorization session repository: an append-only session ledger, day-bucketed stats, and the zod boundary.
- **Repo placement:** `packages/db/tests/prototype-exemplar-repo.test.ts` over the prototype-exemplar repo and `evaluateCategorizationSession` from `@learning-hub/core`.
- **Rules:**
  - Sessions are an append-only ledger: each categorization session is recorded whole and never rewritten.
  - Stats are day-bucketed, computed from the ledger rather than stored as drifting counters.
  - Submissions pass a zod boundary (`CategorizationSubmission`) before any evaluation or write.
  - Evaluation runs through the shared core engine (`BIRD_TYPICALITY_SET` among its fixtures), so repo tests and host parity tests (PLAT-1041) grade identically.
- **Acceptance:**
  - [ ] A session records once and never mutates.
  - [ ] Day stats equal the ledger recomputation.
  - [ ] A malformed submission is rejected at the boundary.
- **Baseline:** [x] Implemented: `packages/db/tests/prototype-exemplar-repo.test.ts` shipped.
- **Dependencies:** DISC-338, PLAT-1041.
- **Notes:** Append-only plus derived stats is the same anti-drift doctrine as exposure (DISC-509) and notifications (DISC-517).

### DISC-521 Quotes and ideas repository contract

- **What it does:** tests/quotes-ideas-repo.test.ts (227 lines) pins quotes, ideas, hybrid ideas, idea links, and the daily quote.
- **Repo placement:** `packages/db/tests/quotes-ideas-repo.test.ts` over `src/repos/quotes-ideas.ts`.
- **Rules:**
  - Quotes: `createQuote`, `deleteQuote`, `getDailyQuote`; the daily quote is deterministic per day so every surface shows the same one.
  - Ideas: `createIdea`, `deleteIdea`, `createHybridIdea`; a hybrid idea composes existing ideas into a new one with provenance.
  - `createIdeaLink` and `deleteIdeaLink` manage the idea graph edges; links are typed rows, not text references.
  - All entities carry sync-safe ids and tombstoned deletes (DISC-460, DISC-461 doctrines).
- **Acceptance:**
  - [ ] The daily quote is stable within a day and changes across days.
  - [ ] A hybrid idea keeps links to its sources.
  - [ ] Deleting an idea does not strand its links.
- **Baseline:** [x] Implemented: `packages/db/tests/quotes-ideas-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-461.
- **Notes:** Deterministic daily selection avoids the "different quote on every screen" failure without any coordination.

### DISC-522 Readiness repository contract

- **What it does:** tests/readiness-repo.test.ts (120 lines) pins the exam-readiness repository: exam dates, skills, and the readiness input load.
- **Repo placement:** `packages/db/tests/readiness-repo.test.ts` over `src/repos/readiness.ts`.
- **Rules:**
  - Exam dates live in `examDates`; `listReadinessExams` and `getReadinessExam` read them.
  - `loadReadinessInputs` gathers the inputs the readiness engine needs (cards, decks, skills, exam dates) in one consistent read.
  - Readiness is computed from current skill and review state; nothing caches a stale score.
  - Skills in `skills` link to the decks and cards that evidence them.
- **Acceptance:**
  - [ ] The input load reflects the current database state.
  - [ ] An exam with no evidence reports low readiness rather than inventing a score.
  - [ ] Exam dates round-trip.
- **Baseline:** [x] Implemented: `packages/db/tests/readiness-repo.test.ts` shipped.
- **Dependencies:** DISC-460; study plans (DISC-523) consume the same exam dates.
- **Cross-references:** Test-side pair of DISC-1177 (canonical implementation entry).
- **Notes:** One input loader keeps every readiness surface reading the same snapshot definition.

### DISC-523 Study plan repository contract

- **What it does:** tests/study-plan-repo.test.ts (101 lines) pins study plans: generation, saving, retrieval, and plan-course linkage.
- **Repo placement:** `packages/db/tests/study-plan-repo.test.ts` over `src/repos/study-plan.ts`.
- **Rules:**
  - `generateAndSaveStudyPlan` builds a plan from the exam date and current state, then persists it; `saveStudyPlan` and `getSavedStudyPlan` round-trip plans.
  - `getPlanCourses` returns the courses a plan draws from; plans reference real course rows, not copies.
  - `deleteStudyPlan` removes a plan without touching the courses or exam dates it referenced.
  - Plans regenerate cleanly: saving a new plan for the same exam replaces the old one rather than stacking.
- **Acceptance:**
  - [ ] A saved plan reads back exactly.
  - [ ] Regenerating replaces, never duplicates.
  - [ ] Deleting a plan leaves courses intact.
- **Baseline:** [x] Implemented: `packages/db/tests/study-plan-repo.test.ts` shipped.
- **Dependencies:** DISC-522, DISC-502.
- **Cross-references:** Test-side pair of PLAT-1330 (canonical repository entry); PLAT-1697 is a duplicate repository entry.
- **Notes:** Replace-on-regenerate keeps one live plan per exam; stacked stale plans are how contradictory schedules happen.

### DISC-524 Reading repository contract

- **What it does:** tests/reading-repo.test.ts (237 lines) pins the reading surface: sources, SQ3R sessions, highlight candidates, and SQ3R-to-card conversion.
- **Repo placement:** `packages/db/tests/reading-repo.test.ts` over `src/repos/reading.ts`.
- **Rules:**
  - Sources: `createSource`, `getSource`, `deleteSource`; a source is the ingest unit for reading material.
  - SQ3R: `getOrCreateSq3rSession` is idempotent per source; `convertSq3rToCards` mints real cards from the session into a target deck.
  - `createHighlightCandidates` proposes highlights from source text; candidates become cards only through explicit conversion.
  - Converted cards record their origin (`cards.source` as `sq3r:<id>`), which the retrieval-coverage panel (DISC-527) counts as a link-back.
  - Source deletes are tombstoned (DISC-461 doctrine).
- **Acceptance:**
  - [ ] Two calls to get-or-create return the same session.
  - [ ] Converted cards carry their sq3r source tag.
  - [ ] A deleted source tombstones.
- **Baseline:** [x] Implemented: `packages/db/tests/reading-repo.test.ts` shipped.
- **Dependencies:** DISC-460, DISC-461, DISC-527, DISC-509 (exposure feeds reading difficulty).
- **Cross-references:** Test-side pair of DISC-823 (canonical repository entry); DISC-1178 is a duplicate repository entry.
- **Notes:** Reading is a card factory with provenance; the source tag is what keeps coverage stats honest.
