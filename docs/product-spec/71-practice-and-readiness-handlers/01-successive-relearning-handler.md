# 71.1 Successive relearning handler (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: repo checked at commit 86523e836edc4298dc08d600b424d0d3477eee32 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/practice/successive-relearning/route.ts` (149 lines, read in full) and the shim `apps/web/app/api/practice/successive-relearning/route.ts` (one re-export line), and driven by `apps/web/tests/practice-successive-relearning-route.test.ts`. The route contract DISC-981 covers structure only; the core engine `packages/core/src/successive-relearning/successive-relearning-engine.ts` (707 lines) is catalogued in the core-module entries and is not restated here; the studio component `SuccessiveRelearningStudio.tsx` is owned by `../25-platform-specific/205-web-studios-o.md`. This file covers only the API handler, which no existing entry describes in depth.

Reading, not running: every claim comes from reading the code. Anything only a run can settle is `[unverified]` and is a note for review, not a finding.

### RDH-101 GET builds a fresh plan for a suite, with queue and audit

- **Parent / sub-features:** area 71 practice and readiness handlers. Children: none. Sibling RDH-102 (POST). Contract: DISC-981.
- **What it does:** `GET /api/practice/successive-relearning?suiteId=` returns a brand-new relearning plan for one calibrated suite, plus the computed review queue and an audit of that fresh plan. Nothing is stored: the plan is built in memory and handed to the client, which sends it back on every POST.
- **Rules and edge cases:**
  1. The handler is `export const GET = withRoute(...)` and calls `requirePrincipal(req)`, like the POST beside it, so an unexpected throw answers `{ error: 'Internal error' }` with status 500 and the call is written to the route timings. Pinned by `apps/web/tests/successive-relearning-get-envelope.test.ts` (#3779).
  2. `suiteId` comes from the query string; a missing or unknown id silently falls back to `CALIBRATED_SUCCESSIVE_SUITES.distributed_systems`. There is no 404 for a bad suite id.
  3. The plan is fixed-shape: id `sr-plan-<suite.id>`, `targetCriterion: 2`, `currentSessionIndex: 0`, `scheduleDays: [1, 3, 7, 16, 35]`, empty `sessionHistory`, and `createdAt`/`updatedAt` set to the server's `new Date().toISOString()` at request time.
  4. Every suite item becomes a relearning item through `createRelearningItem` with `acquisitionCriterion: 2`, carrying the item's id, prompt, target answer, concept cluster and mnemonic cue.
  5. The constructed plan is validated by `relearningPlanSchema.parse` before it is returned, so a malformed suite definition throws here rather than shipping a bad plan. Because of rule 1, that throw is shaped by `withRoute` (500, shared envelope).
  6. The response is `{ ok: true, plan, queue, audit }` where `queue = computeQueueState(plan)` and `audit = generateRelearningAudit(plan)` (no explicit `nowIso`, unlike the POST paths).
- **Data:** no tables read or written; the plan JSON is the payload, shaped by `relearningPlanSchema` from `@learning-hub/core/successive-relearning`.
- **API and events:** `GET /api/practice/successive-relearning`. No events.
- **UI:** the Successive Relearning and Ebbinghaus Savings Studio at `/successive-relearning` (`apps/web/app/successive-relearning/page.tsx`, component `apps/web/src/components/SuccessiveRelearningStudio.tsx`). Note the page route is top-level while the API route is nested under `/api/practice/`.
- **Repo placement:** handler `apps/web/src/server/handlers/practice/successive-relearning/route.ts`; shim `apps/web/app/api/practice/successive-relearning/route.ts`; core `packages/core/src/successive-relearning/` (`CALIBRATED_SUCCESSIVE_SUITES`, `createRelearningItem`, `computeQueueState`, `generateRelearningAudit`, `relearningPlanSchema`); test `apps/web/tests/practice-successive-relearning-route.test.ts`, which imports the shim.
- **Dependencies:** DISC-981 (route contract), RPR-105 to RPR-107 (pretest lab, the sibling practice surface), the studio entry in `../25-platform-specific/205-web-studios-o.md`.
- **Acceptance:**
  - [x] A GET with no `suiteId` returns the distributed-systems plan with 0 session history.
  - [x] A GET with an unknown `suiteId` returns the same fallback plan, not an error.
  - [x] Every returned item carries its suite prompt, target answer, cluster and cue.
- **Test plan:** `apps/web/tests/practice-successive-relearning-route.test.ts` drives the shim through the real `withRoute`/`requirePrincipal`: the default and fallback suite selection (the two bodies are compared whole under a frozen clock), the named biochemistry suite, the fixed plan fields (`scheduleDays`, `targetCriterion`, `createdAt`), the queue and audit, all four actions, the 400/404/500 branches and the anonymous 401. Not covered there: a suite definition that fails `relearningPlanSchema.parse`, because the suites are module constants a test would have to patch; that one stays a reading claim.
- **Sources:** `practice/successive-relearning/route.ts` (read in full at 16a06ea1).
- **Baseline:** `[x]` ships; the shim re-exports the handler's GET and POST.
- **Arabic and RTL:** no direction work in the handler; suite prompts, answers and cues travel byte for byte.

### RDH-102 POST records trials, advances sessions, audits and synthesizes decks

- **Parent / sub-features:** area 68. Sibling RDH-101 (GET). Contract: DISC-981.
- **What it does:** `POST /api/practice/successive-relearning` takes the client-held plan and one of four actions: record one trial against one item, advance the plan to the next session wave, regenerate the audit, or turn the plan into FSRS deck cards. The updated plan is returned to the client each time; the server keeps nothing.
- **Rules and edge cases:**
  1. The body is validated by `requestActionSchema` through `withRoute`/`readJson`: `action` is one of `record_trial`, `advance_session`, `audit`, `synthesize_deck` (default `record_trial`), `plan` must satisfy `relearningPlanSchema`, and `trial` must satisfy `trialInputSchema` when present. A bad body is a schema failure, not a 404.
  2. `record_trial` without a `trial` payload answers 400 `{ ok: false, error: 'Trial payload required for record_trial action' }`.
  3. `record_trial` with a trial whose `itemId` is not in the plan answers 404 `{ ok: false, error: 'Item with id <id> not found in plan' }`; the error message embeds the submitted id.
  4. A recorded trial replaces exactly one item in the plan (`recordItemTrial`), sets `updatedAt` to now, and answers `{ ok, action, updatedItem, justMetCriterion, queue, plan }` with a recomputed queue. `justMetCriterion` tells the studio the item hit the acquisition criterion on this trial.
  5. `advance_session` calls `advancePlanToNextSession(plan, nowIso)` and answers the updated plan plus `sessionSummary`, recomputed `queue` and `audit`.
  6. `audit` answers only the fresh `audit` for the submitted plan; the plan is returned unchanged (it is not echoed).
  7. `synthesize_deck` answers `{ ok, action, totalCards, cards }` from `synthesizeFSRSDeckCards(plan)`; the cards are a payload, not a saved deck.
  8. All four paths stamp time from the server clock (`new Date().toISOString()`), so wave scheduling depends on server time, not client time.
- **Data:** no tables; the plan round-trips through the request body. `updatedAt` is rewritten server-side on `record_trial` and `advance_session`.
- **API and events:** `POST /api/practice/successive-relearning`. No events.
- **UI:** the same studio as RDH-101; `justMetCriterion` drives the criterion feedback and `sessionSummary` the wave-advance summary.
- **Repo placement:** as RDH-101, plus `recordItemTrial`, `advancePlanToNextSession`, `synthesizeFSRSDeckCards`, `trialInputSchema` from `@learning-hub/core/successive-relearning`.
- **Dependencies:** DISC-981, RDH-101, the core-module catalogue entry for `successive-relearning`.
- **Acceptance:**
  - [x] `record_trial` without a trial is 400; with an unknown item id is 404.
  - [x] `advance_session` returns a session summary and a recomputed queue.
  - [x] `synthesize_deck` returns `totalCards` equal to `cards.length`.
  - [x] `audit` does not echo the plan.
- **Test plan:** `apps/web/tests/practice-successive-relearning-route.test.ts` covers the 400 and 404 branches, each of the four actions, that `record_trial` rewrites only the item the trial names (the other three items compare equal to the submitted plan), and that `updatedAt` moves to the server clock while `createdAt` stays.
- **Sources:** `practice/successive-relearning/route.ts` (read in full at 16a06ea1).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** no direction work; item text and card content travel byte for byte.
