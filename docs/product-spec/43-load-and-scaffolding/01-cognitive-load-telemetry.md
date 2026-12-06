# 43-01 Cognitive load telemetry

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: code read at `docs/product-spec-1` head `22dcf9ba780b4ae7d0fa0e9ffe48427f70fde69d`. Template: `../00-entry-template.md`. Existing contract entries DISC-610 (core tests), DISC-960 and the short `cognitive/load` entry in `25-platform-specific/227-cognitive-subroutes-b.md` pin the pieces; this file states the as-built behavior across them. Product intent for load lives in `10-learning-integration/15-cognitive-load-and-focus.md` (CLD-001 to CLD-003), which is not restated here.

### CLO-101 Per-answer telemetry route stores one append-only event

- **Parent / sub-features:** Parent: area 43. Related: CLD-003 (10/15), DISC-610.
- **What it does:** `POST /api/cognitive/load` takes one answer's timing, scores it with `evaluateCognitiveLoad`, appends a row to `cognitive_telemetry_events` and returns `{ ok: true, evaluation, eventId }`. `GET /api/cognitive/load` returns `{ ok: true, events }`, newest first, optionally for one card. The evaluation carries `cli` (0 to 1), `flowZone`, `intervention` and `reason`.
- **Rules and edge cases:**
  1. `responseLatencyMs` is required, 0 to 3,600,000. `baselineLatencyMs` must be positive; a zero, negative or non-finite baseline in the engine falls back to 4000 ms so the index never becomes NaN.
  2. `keystrokeTimestamps` (max 5,000 entries) are sorted before intervals are measured, because batched input events can arrive out of order and a negative gap would inflate the jitter.
  3. An unknown `cardId` is a 404 `card not found` from `cardExists`, not a 500. With no `cardId` the event is stored with a null card and the engine runs with card 0.
  4. `hesitationVariance` is stored only when keystrokes were sent, rounded to two decimals. Fewer than 3 timestamps give jitter 0.
  5. `GET` takes `limit` 1 to 200 (default 20) and `cardId`; a value outside the range is a validation error. The repo also caps rows through `rowLimit`.
  6. Events are never updated or deleted by this route. Deleting a card removes its events through `onDelete: 'cascade'`.
  7. The stored `flowZone` is one of underload, optimal_flow, overload and `interventionApplied` one of none, scaffold_hint, worked_example, format_stepdown.
- **Data:** Table `cognitive_telemetry_events` (`id`, `cardId`, `responseLatencyMs`, `hesitationVariance`, `editChurnCount`, `estimatedCli`, `flowZone`, `interventionApplied`, `createdAt`), indexes on card and on `createdAt`.
- **API and events:** `GET` and `POST /api/cognitive/load`. No events emitted.
- **UI:** No panel reads the event list. The review page posts to it (see CLO-102).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/load/route.ts`, `packages/core/src/cognitive-load/index.ts`, `packages/db/src/repos/cognitive-telemetry.ts`, `packages/db/src/schema.ts` (`cognitiveTelemetryEvents`).
- **Dependencies:** CLO-103 for the formula; CLO-102 for the caller.
- **Acceptance:**
  - [ ] A POST with an unknown `cardId` returns 404 and writes no row.
  - [ ] Keystroke timestamps sent in reverse order give the same stored `hesitationVariance` as sorted ones.
  - [ ] A GET with `limit=201` is rejected (relies on the zod bound, no test located).
- **Test plan:** Handler tests for the 404 and the sort; a repo test for the newest-first order.
- **Sources:** `apps/web/src/server/handlers/cognitive/load/route.ts` (read), `packages/core/src/cognitive-load/index.ts` (read), `packages/db/src/schema.ts` (read, `cognitiveTelemetryEvents`), `packages/db/src/repos/cognitive-telemetry.ts` (read, head).
- **Baseline:** [x] `apps/web/src/server/handlers/cognitive/load/route.ts` and the table in `packages/db/src/schema.ts`.
- **Arabic and RTL:** No direction-specific behavior. `reason` strings are English literals in `packages/core/src/cognitive-load/index.ts`.

### CLO-102 AS-BUILT: the review page overload alert cannot fire

- **Parent / sub-features:** Parent: CLO-101. Children: none.
- **What it does:** AS-BUILT: after each graded card, `apps/web/app/review/page.tsx` posts the answer's latency and the count of grade-1 results among the last 5 to `/api/cognitive/load` and expects a reply shaped `{ evaluation: { flowZone: 'boredom' | 'flow' | 'overload', interventionSuggestion?: string } }`. It shows the flow alert only when `flowZone === 'overload'` and `interventionSuggestion` is set. The route replies with `flowZone` values underload, optimal_flow and overload, and a field named `intervention`, never `interventionSuggestion`. So the condition is never true and the alert banner (`flowAlert`) stays hidden. The divergence is against the code's own sibling surface (route versus caller) and no owned entry is involved; it stays open for reconciliation.
- **Rules and edge cases:**
  1. The fix belongs to one side only: either the route adds `interventionSuggestion` (the `reason` text is the likely source) or the page reads `intervention` and `reason`. Both must not change at once.
  2. The zone union on the page (`boredom`, `flow`) is wrong for the route; only `overload` matches, so a type from core should replace the inline union.
  3. The call is fire and forget, and its `catch` swallows errors, so a failed post must still never interrupt grading.
  4. The page sends only latency and recent errors, no baseline, keystrokes or backspaces. Two of the four load components (jitter and churn) are therefore always 0 from this caller, while latency and recent errors are live, and overload needs `cli > 0.75` or 3 errors in the last 5.
  5. With only latency and errors, the maximum index is 0.40 + 0.15 = 0.55, so the `cli > 0.75` branch is unreachable here and only the error burst (3 or more of the last 5 cards) can trigger overload.
  6. An error burst returns `worked_example`; the banner text shown must say so in plain words, not the engine string unchanged.
- **Data:** None added.
- **API and events:** `POST /api/cognitive/load` as in CLO-101.
- **UI:** The sky-colored alert in the review page, below the card. Hidden by default.
- **Repo placement:** `apps/web/app/review/page.tsx` (`commit`, `flowAlert`), `apps/web/src/server/handlers/cognitive/load/route.ts`.
- **Dependencies:** CLO-101, CLO-103.
- **Acceptance:**
  - [ ] After 3 grade-1 results in the last 5 cards, the alert shows text on the next commit.
  - [ ] A clean session shows no alert.
  - [ ] A failed telemetry post leaves grading untouched.
- **Test plan:** Component test of `commit` with a mocked `apiSend` returning the real route shape; today's mismatch makes the first check fail.
- **Sources:** `apps/web/app/review/page.tsx` (read, lines 700 to 730 and `flowAlert`), `apps/web/src/server/handlers/cognitive/load/route.ts` (read), `packages/core/src/cognitive-load/index.ts` (read, return shape).
- **Baseline:** [x] corrected Dec 2: `apps/web/src/server/handlers/cognitive/load/route.ts:80` adds `interventionSuggestion` from `INTERVENTION_SUGGESTION`, the plain-words banner text declared at `:33`, so the review page's overload alert can fire.
- **Arabic and RTL:** The banner text must be a translatable string; layout uses block flow and mirrors.

### CLO-103 AS-BUILT: two load evaluators give different indexes for the same trace

- **Parent / sub-features:** Parent: area 43. Children: none.
- **What it does:** AS-BUILT: the product has two Cognitive Load Index formulas. `evaluateCognitiveLoad` in `packages/core/src/cognitive-load/index.ts` serves `POST /api/cognitive/load` and stores its result. `evaluateComprehensiveCognitiveLoad` in `intrinsic-load-engine.ts` serves `POST /api/cognitive-load` and the CLI `clt evaluate`, and stores nothing. For one keystroke trace they return different `cli` values. The divergence is between two code modules and is not against an owned entry; it stays open for reconciliation.
- **Rules and edge cases:**
  1. Weights differ. Simple evaluator caps: latency 0.40, jitter 0.25, churn 0.20, errors 0.15. Comprehensive caps: latency 0.35, jitter 0.25, churn 0.25, errors 0.15.
  2. Scales differ. Latency ratio divisor 3.0 versus 2.5, jitter 600 ms versus 500 ms, backspaces 5 versus 6.
  3. Overload rule differs. Simple: `cli > 0.75` or 3 errors. Comprehensive: tripartite overload, 3 errors, or a critical thrashing efficiency quadrant.
  4. Intervention names overlap but not fully: the comprehensive one adds `rest_pause` and `accelerate_challenge`; the simple one has none, scaffold_hint, worked_example and format_stepdown.
  5. Example: latency 4000 ms on a 4000 ms baseline, no keystrokes, 5 backspaces, no errors. Simple: 0.133 + 0.2 = 0.33. Comprehensive: 0.14 + 0.208 = 0.35.
  6. A reconciliation must keep the stored `estimatedCli` history interpretable, so changing the formula needs a version marker on new rows (proposal).
- **Data:** `cognitive_telemetry_events.estimatedCli` holds simple-evaluator values only.
- **API and events:** `POST /api/cognitive/load` (simple) and `POST /api/cognitive-load` (comprehensive).
- **UI:** The cognitive load studio shows the comprehensive result; the review page consumes the simple one.
- **Repo placement:** `packages/core/src/cognitive-load/index.ts`, `packages/core/src/cognitive-load/intrinsic-load-engine.ts`, tests `packages/core/tests/cognitive-load.test.ts` and `packages/core/tests/cognitive-load-engine.test.ts`.
- **Dependencies:** CLO-101, CLO-104.
- **Acceptance:**
  - [ ] A test documents both outputs for the example trace in rule 5 so a later merge changes them on purpose.
  - [ ] Exactly one function is named as the source of `estimatedCli` in the stored column description.
- **Test plan:** Add a parity test with the fixed trace; today it pins two values.
- **Sources:** `packages/core/src/cognitive-load/index.ts` (read), `packages/core/src/cognitive-load/intrinsic-load-engine.ts` (read, lines 299 to 540), `apps/cli/src/commands/cognitive-load.ts` (read, header).
- **Baseline:** [x] corrected Dec 2: `packages/core/src/cognitive-load/index.ts:58` and `packages/core/src/cognitive-load/intrinsic-load-engine.ts:525` both call `computeCognitiveLoadIndex` (`:326` in the same file), so the two evaluators no longer diverge on the same trace.
- **Arabic and RTL:** No direction-specific behavior.

**Dec 5 acceptance update:** CLO-102: the page's post and banner decision moved to `apps/web/src/lib/review-load-telemetry.ts` and are tested against the real route reply in `apps/web/tests/review-load-telemetry.test.ts` (error burst shows text, clean session none, failed post resolves to null).
