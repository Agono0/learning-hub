# 43-03 Scaffolding and worked examples

**Status:** reachable - `apps/web/app/scaffolding/page.tsx` exists and the import graph reaches it; `packages/core/tests/worked-example-engine.test.ts` imports it; not driven in a browser.

Existing coverage: DISC-747 (engine tests), PLAT-1498 (route contract), PLAT-1232 (studio contract), ELB-003 (10/16, product intent). This file adds the as-built session protocol and the grading edge cases those entries do not state.

### CLO-105 Stateless snapshot protocol for worked-example sessions

- **Parent / sub-features:** Parent: area 43. Related: ELB-003, PLAT-1498.
- **What it does:** The server holds no session. Each `POST /api/scaffolding` action carries the full session snapshot, the handler rebuilds a `WorkedExampleSession`, runs one engine step and returns the result and the next snapshot. Actions: `newSession`, `evaluateStep`, `hint`, `setStage`, `setStrategy`, `recordSelfExplanation`, `evaluateSelfExplanation`, `evaluateErroneous`, `fadingStatuses`, `exportCard`, `exportDeck`. `GET` returns the calibrated problem bank. Web, native, MCP and CLI use one contract.
- **Rules and edge cases:**
  1. Stage is 1 to 4 (a literal union), strategy is backward, forward or adaptive, `learnerExpertise` is -2 to 2 (default 0).
  2. The snapshot is validated field by field: step index 1 to 1000, up to 500 completed step ids, `hintsUsed` 0 to 100, attempts up to 100,000, self-explanation scores 0 to 1, and a nested load breakdown with its own bounds.
  3. A client can therefore forge a snapshot (for example `isCompleted: true` with a high expertise). Nothing is stored or scored server-side, so this affects only that client's own session; it must never feed a score or a leaderboard.
  4. An unknown `problemId` is an `ApiError` from the handler (404 `Unknown scaffolding problem: <id>`).
  5. `evaluateSelfExplanation` and `evaluateErroneous` look up a prompt or variant by id and return a 404 `Unknown self-explanation prompt` or `Unknown erroneous variant` when it is missing.
  6. Because the snapshot is the only state, two tabs diverge silently; the later POST wins in each tab.
- **Data:** No table. Wire shape is `ScaffoldingSessionState`.
- **API and events:** `GET` and `POST /api/scaffolding`. No events.
- **UI:** `WorkedExampleStudio` holds the snapshot in React state, with per-action pending flags for step, hint, explanation and erroneous review.
- **Repo placement:** `apps/web/src/server/handlers/scaffolding/route.ts`, `packages/core/src/scaffolding/worked-example-engine.ts`, `apps/web/src/components/WorkedExampleStudio.tsx`, `apps/web/app/scaffolding/page.tsx`.
- **Dependencies:** CLO-106.
- **Acceptance:**
  - [ ] `newSession` followed by `evaluateStep` with the right option returns `currentStepIndex` 2 and the correct step in `completedStepIds`.
  - [ ] A snapshot with `stage` 5 is rejected with a validation error.
  - [ ] Two identical POSTs return identical results (the route is deterministic).
- **Test plan:** Handler tests with a bank problem; no storage mocking needed.
- **Sources:** `apps/web/src/server/handlers/scaffolding/route.ts` (read, lines 1 to 140), `packages/core/src/scaffolding/worked-example-engine.ts` (read), `apps/web/src/components/WorkedExampleStudio.tsx` (read, state and imports).
- **Baseline:** [x] `apps/web/src/server/handlers/scaffolding/route.ts`.
- **Arabic and RTL:** Step text is English content from `scaffolding/content.ts`; no direction handling located.

### CLO-106 Step grading, hints and load update rules as built

- **Parent / sub-features:** Parent: CLO-105. Children: none.
- **What it does:** `evaluateCurrentStepAnswer` grades by step type: multiple choice by option index, cloze by case-insensitive exact match on `clozeTarget`, and free generation by a substring test. A correct answer completes the step and moves on; the last step sets `isCompleted` and adds 0.3 to expertise (cap 2.0). A wrong answer adds a hesitation penalty of 1.8 to the load update. A hint adds 1.4. A self-explanation score of 0.75 or more adds 0.15 expertise.
- **Rules and edge cases:**
  1. Free generation passes only when the answer is longer than 5 characters and either contains, or is contained in, the step content (lowercased). A 6-letter fragment of the answer can pass, and pasting the whole step text always passes.
  2. Multiple choice parses the answer with `parseInt`, so "1abc" counts as option 1.
  3. Hints are not capped. `hintsUsed` grows past 2, and in the correct branch `hintsRemaining` is `2 - hintsUsed`, which can be negative; in the wrong branch it is clamped at 0.
  4. The comment says a Stage 2 or 3 solve with full accuracy boosts expertise, but the code adds 0.3 on any completed run, whatever the stage or the number of misses.
  5. Overload is `overloadProbability >= 0.55`; the recommended intervention then depends on normalized expertise and stage (fade faster, add worked example or reduce split attention).
  6. A call with no active step returns `isCorrect: false` and the feedback "No active derivation step found." without raising an error.
  7. Self-explanation needs at least 10 characters; shorter text is scored as empty.
- **Data:** None stored.
- **API and events:** Through `POST /api/scaffolding` actions `evaluateStep`, `hint`, `recordSelfExplanation`.
- **UI:** Step input (choice, cloze or text), a hint button, a self-explanation box.
- **Repo placement:** `packages/core/src/scaffolding/worked-example-engine.ts` (`WorkedExampleSession`), tests `packages/core/tests/` (the DISC-747 file; name not re-read).
- **Dependencies:** CLO-105.
- **Acceptance:**
  - [ ] A free-text answer of 5 characters fails and one of 6 matching characters passes.
  - [x] A third hint returns without error and `hintsRemaining` is never negative in any response; both branches clamp with `Math.max(0, 2 - hintsUsed)` (`packages/core/src/scaffolding/worked-example-engine.ts:665` and `:675`).
  - [ ] Finishing the last step in Stage 4 raises expertise by 0.3 or documents why not.
- **Test plan:** Unit tests on `WorkedExampleSession`; the second check needs the clamp added first.
- **Sources:** `packages/core/src/scaffolding/worked-example-engine.ts` (read, lines 340 to 700), `apps/web/src/server/handlers/scaffolding/route.ts` (read).
- **Baseline:** [x] corrected Dec 2: `packages/core/src/scaffolding/worked-example-engine.ts:665` and `:675` clamp `hintsRemaining` with `Math.max(0, 2 - hintsUsed)` in both branches, and `:652` applies the 0.3 expertise boost from Stage 2 up.
- **Arabic and RTL:** Cloze and free-text matching lowercases with the default locale and does no Arabic normalization (no tashkeel or alef folding), so an Arabic answer must match exactly.

**Dec 5 acceptance update:** CLO-106: acceptance lines pinned in `packages/core/tests/load-scaffolding-spec43.test.ts` (5 versus 6 character free text, Stage 4 expertise with and without a miss). Arabic: `foldAnswerText` in `worked-example-engine.ts` now folds tashkeel, tatweel, alef and ya variants and Arabic-Indic digits for cloze and free-text matching.
