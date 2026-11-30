# 50.1 FSRS optimizer handler (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/fsrs/optimize/route.ts` (re-exported by `apps/web/app/api/fsrs/optimize/route.ts`), `packages/db/src/repos/fsrs.ts` and `packages/core/src/fsrs-optimizer.ts`. The inventory entry for this route is in `26-local-sync-device-discovery/219-api-handlers-h.md`; these entries add the behavior that entry does not state. Nothing here was run; every rule was read in code.

### FSO-101 Status read and the deck scope it applies

- **Parent / sub-features:** FSO (FSRS optimizer handler). Children: FSO-102..105.
- **What it does:** `GET /api/fsrs/optimize` reports how the current FSRS-6 weights perform on the learner's own review history. It returns the desired retention, the custom weights in force (or null), a baseline evaluation with the stock weights, and an active evaluation with the custom weights. An optional `deckId` narrows both the history and the settings that are read.
- **Rules and edge cases:**
  1. `deckId` is read from the query string. A missing or empty value means global. Anything that is not a positive integer throws `ApiError(400, 'deckId must be a positive integer')`, so `-5`, `0`, `1.5` and `abc` all fail the same way (handler lines 25 to 33).
  2. Global settings come from the first `user_settings` row (`limit(1)`, no id filter). The write path in FSO-103 targets the row with id `default`. With a single row these are the same row; the read does not enforce that.
  3. With a `deckId`, a deck row that exists overrides the global retention only when `deck.desiredRetention` is not null, and overrides the weights only when `deck.fsrsWeights` is a non-empty array. A deck with null retention and no weights therefore reports the global values under the deck's id.
  4. A `deckId` that matches no deck is not an error. The deck lookup finds nothing, so the response carries the global retention and global custom weights, the echoed `deckId`, and evaluations built from zero reviews.
  5. History is every `revlog` row of the scope that has no matching row in `revlog_undos`, ordered by `reviewed_at` then `id`. A deck scope joins `cards` on `deck_id`. Undone reviews never count.
  6. The baseline always uses the stock FSRS-6 vector. The active evaluation equals the baseline object when no custom weights apply, so the two are identical in that case.
  7. With no scored long-term transition, `logLoss`, `rmse` and `rmseBins` are null while `totalReviews` still counts the rows passed in and `weights` is the 21-element vector evaluated.
- **Data:** reads `user_settings.desired_retention` (default 0.9) and `fsrs_weights`; `decks.desired_retention` and `fsrs_weights`; `revlog`; `revlog_undos`. Nothing is written.
- **API and events:** `GET /api/fsrs/optimize?deckId=<n>` returns `{ ok: true, deckId, desiredRetention, customWeights, baseline, active }`. No events.
- **UI:** the settings page loads the global status with query key `fsrs-status` and `global` (`apps/web/app/settings/page.tsx` line 379); the decks page reads per deck.
- **Repo placement:** `apps/web/src/server/handlers/fsrs/optimize/route.ts`; `getFsrsStatus` and `loadActiveRevlogs` in `packages/db/src/repos/fsrs.ts`; `evaluateFsrsWeights` in `packages/core/src/fsrs-optimizer.ts`.
- **Dependencies:** FSO-102 for what counts as a scored transition; the review undo rule in `packages/db/src/repos/fsrs.ts` `undoCardReview`.
- **Acceptance:**
  - [ ] `deckId=-5`, `deckId=0` and `deckId=abc` each return 400 with the same message.
  - [ ] An unknown deck id returns 200 with the global retention and weights and null metrics.
  - [ ] A review that was undone is absent from `totalReviews`.
- **Test plan:** handler test for each invalid id; handler test with an unknown deck; repo test that inserts one undone revlog row and asserts the count. `apps/web/tests/fsrs-optimize-api.test.ts` covers the happy GET and the `-5` case only.
- **Sources:** the three files above (read); `apps/web/tests/fsrs-optimize-api.test.ts` (read).
- **Baseline:** [x] works as described; the unknown-deck and null-metric paths have no test.
- **Arabic and RTL:** no direction-specific behavior; metrics are plain numbers.

### FSO-102 What the optimizer scores and its three outcomes

- **Parent / sub-features:** FSO. Parent FSO-101; sibling FSO-103.
- **What it does:** `POST` with mode `optimize` (the default) fits a personal 21-weight vector to the learner's history and reports one of three outcomes. The optimizer needs at least 50 long-term transitions, and it keeps the stock weights when the fit does not beat them.
- **Rules and edge cases:**
  1. Reviews are grouped per card and sorted by time then id. Ratings outside 1 to 4 and unparseable dates are skipped before grouping.
  2. The gap between two reviews of a card is the rounded day difference, raised to the stored `elapsedDays` when that value is a finite non-negative number and larger. The first review of a card has gap 0.
  3. A transition is scored only when it is not the card's first review, the running stability is above 0 and the gap is at least 1 day. Same-day relearning steps are replayed but never scored. A rating above 1 counts as recalled.
  4. Fewer than 50 scored transitions (`MIN_OPTIMIZER_REVIEWS`) returns status `insufficient_data` with the stock weights and `improvementPct` 0. The count that matters is `sampleCount`, not `totalReviews`.
  5. Otherwise the search runs bounded gradient descent with 40 iterations by default (clamped 10 to 80 internally; the handler does not pass an iteration count) from the stock vector, pulled toward it by a shrinkage term. The route never passes the current custom weights as a starting point.
  6. The result is rounded to 4 decimals. If its log loss is not at least 0.00001 below the stock log loss, status is `already_optimal` and the stock weights are returned. Otherwise status is `optimized` and `improvementPct` is the relative log-loss drop in percent with 2 decimals, never below 0.
  7. The response carries both `baseline` and `optimized` evaluations, so a client can show the before and after numbers without a second call.
- **Data:** the `FsrsOptimizationResult` object: `status`, `minRequired` (50), `sampleCount`, `baseline`, `optimized`, `improvementPct`, `weights`.
- **API and events:** `POST /api/fsrs/optimize` with `{ "mode": "optimize" }` or an empty object; the result sits under `optimization` in the response.
- **UI:** the decks page shows a note that a minimum number of deck reviews is needed, with the count so far, for `insufficient_data` (`apps/web/app/decks/page.tsx` lines 261 to 264); the settings page reads the same object.
- **Repo placement:** `optimizeFsrsWeights`, `scoreSequences`, `buildSequences` in `packages/core/src/fsrs-optimizer.ts`; the call is in `optimizeAndPersistFsrs`.
- **Dependencies:** FSO-101 (history scope); FSO-103 (what is saved).
- **Acceptance:**
  - [ ] A history of 49 scored transitions returns `insufficient_data` and 50 can return another status.
  - [ ] Same-day repeat reviews do not raise `sampleCount`.
  - [ ] A fit that does not beat the stock log loss returns `already_optimal`.
- **Test plan:** `packages/core/tests/fsrs-optimizer.test.ts` already covers the under-50 guard and a fitted run; add a case for same-day steps and one for `already_optimal`. Handler test for the response shape.
- **Sources:** `packages/core/src/fsrs-optimizer.ts` lines 32, 176 to 262, 295 to 442 (read); `packages/core/tests/fsrs-optimizer.test.ts` test names (read).
- **Baseline:** [x] works; `already_optimal` has no test.
- **Arabic and RTL:** no direction-specific behavior.

### FSO-103 What gets saved: the null-weights overwrite and the three modes

- **Parent / sub-features:** FSO. Parent FSO-102.
- **What it does:** After the mode logic picks a weight vector, the handler saves it to the deck (when `deckId` is sent) or to the global settings row. The save is unconditional, which has a consequence for the two non-improving outcomes of FSO-102.
- **Rules and edge cases:**
  1. Mode `reset` sets the weights to null. Mode `set` requires `weights`; without them the handler throws `ApiError(400, 'weights are required when mode is "set"')` before any database call. Mode `optimize` sets the weights to the optimized vector only when status is `optimized`, and to null otherwise.
  2. The save writes `fsrsWeights: nextWeights` whatever the status. So an `optimize` run that returns `insufficient_data` or `already_optimal` clears any custom weights the deck or the global row held before, including weights the learner pasted with mode `set`. The learner returns to the stock vector without being told: the response shows the status and the stock weights, and the decks page note about needing 50 reviews does not say that existing weights were removed.
  3. `set` accepts an array of 17, 19 or 21 numbers or a comma or whitespace separated string, with or without brackets, so an Anki paste works. 17 and 19 element vectors are migrated to 21, values are clipped to the model bounds, rounded to 4 decimals, then checked. Any other length, an empty string or a non-finite number is rejected as a validation issue, and the route answers 400 because the schema runs inside `readJson`.
  4. A deck save patches only `fsrs_weights` and, when sent, `desired_retention`. A global save updates the row with id `default`, or inserts it with retention 0.9 when none exists, and stamps `updatedAt`.
  5. A `deckId` that matches no row saves nothing: the update touches zero rows. The response still returns `mode`, the echoed `deckId`, `weights` and an effective retention, so the call looks successful.
  6. The response also carries a fresh `status` (the FSO-101 shape) read after the write, so a client can refresh in one round trip.
- **Data:** `decks.fsrs_weights` and `user_settings.fsrs_weights` (JSON arrays of numbers); `updated_at` on the settings row only.
- **API and events:** `POST /api/fsrs/optimize` body `{ deckId?, mode, weights?, desiredRetention?, reschedule? }`; response `{ ok, mode, deckId, optimization?, weights, desiredRetention, rescheduledCards, status }`.
- **UI:** the decks page and settings page send `optimize`, `set` or `reset` and render the mode's message (`apps/web/app/settings/page.tsx` lines 468 to 480; `apps/web/app/decks/page.tsx` lines 260 to 267).
- **Repo placement:** `optimizeAndPersistFsrs` in `packages/db/src/repos/fsrs.ts` lines 117 to 253; `parseFsrsWeights` and `fsrsWeightsSchema` in `packages/core/src/fsrs-optimizer.ts`.
- **Dependencies:** FSO-102; the transaction wrapper in `packages/db/src/transaction.ts`.
- **Acceptance:**
  - [ ] A deck with custom weights and fewer than 50 transitions keeps its weights after `optimize` (target behavior; as built they are cleared, so this check fails today).
  - [ ] `set` with 17 numbers saves a 21 element vector.
  - [ ] `set` with 20 numbers returns 400.
  - [ ] An unknown `deckId` is reported to the caller instead of answering success (target; as built it answers 200).
- **Test plan:** handler tests for each mode; a repo test that seeds weights, runs `optimize` on a small history and asserts what is stored; `apps/web/tests/fsrs-optimize-api.test.ts` covers `reset` and the missing-weights 400 only.
- **Sources:** `packages/db/src/repos/fsrs.ts` (read); `apps/web/src/server/handlers/fsrs/optimize/route.ts` (read); `apps/web/tests/fsrs-optimize-api.test.ts` (read).
- **Baseline:** [~] works for the three modes; the overwrite on non-improving runs and the silent unknown deck are open questions for the owner, not built-in guarantees.
- **Arabic and RTL:** no direction-specific behavior; weights are pasted as Latin digits.

### FSO-104 Desired retention and how it resolves

- **Parent / sub-features:** FSO. Parent FSO-103.
- **What it does:** The same POST can change the desired retention. The handler clamps it, treats null as a deck level reset, and works out one effective retention that the reschedule step and the response use.
- **Rules and edge cases:**
  1. The schema accepts `desiredRetention` as a number, null or absent. The handler clamps a number to the range 0.5 to 0.97 inclusive; `0.3` becomes `0.5` and `0.99` becomes `0.97` without an error.
  2. Absent means leave things as they are. Null on a deck sets `decks.desired_retention` to null, so the deck follows the global value again. Null on the global scope writes nothing, because the global patch applies the value only when it is a number.
  3. Effective retention starts as the clamped number if one was sent, else the global value (0.9 when no settings row exists). With a `deckId` and no retention in the request, a deck value that is not null replaces it.
  4. A request in mode `reset` or `set` may carry retention and it is saved the same way. The response `desiredRetention` is the effective value, not the stored one: for global null it reports the existing global value.
  5. Retention is applied in the same transaction as the weights (FSO-103), so a failed write keeps both unchanged.
  6. Out of range values are never rejected, so a caller cannot tell from the status code that the stored value differs from the one sent.
- **Data:** `decks.desired_retention` (nullable real); `user_settings.desired_retention` (real, not null, default 0.9).
- **API and events:** field `desiredRetention` on the POST body and in the response.
- **UI:** the settings page exposes global retention through the settings form; the decks page passes a deck value in its payload.
- **Repo placement:** `packages/db/src/repos/fsrs.ts` lines 155 to 171 and 198 to 226; clamp bounds repeated in `rescheduleCardHistory` of `packages/core/src/fsrs-optimizer.ts`.
- **Dependencies:** FSO-103; FSO-105.
- **Acceptance:**
  - [ ] `0.3` is stored as `0.5` and `0.99` as `0.97`.
  - [ ] Null on a deck clears its retention; null globally leaves it as it was.
  - [ ] The response `desiredRetention` equals the value the reschedule step used.
- **Test plan:** repo test per rule on an in-memory database; handler test for clamping.
- **Sources:** `packages/db/src/repos/fsrs.ts` (read); `apps/web/src/server/handlers/fsrs/optimize/route.ts` schema (read).
- **Baseline:** [x] works; no test covers retention.
- **Arabic and RTL:** no direction-specific behavior.

### FSO-105 Rescheduling cards after a change

- **Parent / sub-features:** FSO. Parent FSO-103.
- **What it does:** With `reschedule: true` every card that has review history is replayed through the scheduler with the new weights and retention, and its stored due date and memory state are replaced. The default is false.
- **Rules and edge cases:**
  1. History is the same active revlog set as FSO-101, grouped by card. The patches are computed before the write transaction opens, because the replay is async and the transaction is synchronous.
  2. A card's history is sorted by time then id. Rows with a rating outside 1 to 4 or an invalid date are dropped, and a card with nothing left gets no patch and keeps its row.
  3. The replay uses version FSRS-6 with short-term steps enabled, the clamped retention (0.5 to 0.97, default 0.9) and the weights in force: the new vector, or the library defaults when it is null.
  4. In a global run (no `deckId`), one retention and one weight vector are applied to every card. Deck level overrides of retention or weights are ignored for those cards, so a global reschedule can move a card away from its own deck's saved settings.
  5. In a deck run, only that deck's reviewed cards are replayed, with the effective retention from FSO-104.
  6. The patch replaces due, stability, difficulty, scheduled days, reps, lapses, state, last review and learning step. Only cards that still exist at write time count in `rescheduledCards`.
  7. No `revlog` row and no `revlog_undos` row is written, so the change cannot be reversed through the review undo path. The old values are not stored anywhere by this route.
  8. `optimize` with `reschedule: true` and a non-improving status replays with null weights, so cards are rescheduled on the stock vector as well (FSO-103 rule 2).
- **Data:** updates `cards` columns listed in rule 6; no new table.
- **API and events:** `reschedule` on the POST body; `rescheduledCards` in the response. No events.
- **UI:** the settings page and the decks page show the count in their result message (`apps/web/app/settings/page.tsx` line 475).
- **Repo placement:** `rescheduleCardHistory` in `packages/core/src/fsrs-optimizer.ts` lines 452 to 487; the loop in `packages/db/src/repos/fsrs.ts` lines 173 to 192 and 229 to 242. The same core function serves sync merge, covered under `09-collab-sync-ai/144-schedule-replay-after-merge.md`.
- **Dependencies:** FSO-104; the merge replay entry above.
- **Acceptance:**
  - [ ] `reschedule: false` changes no card row.
  - [ ] A card with only invalid rows keeps its due date and is not counted.
  - [ ] A global run uses one retention for all cards.
  - [ ] A reschedule leaves no undo record (documents the present state).
- **Test plan:** repo test with two decks of different retention run globally; repo test with a card whose history is all invalid; handler test that `rescheduledCards` matches the number of changed rows.
- **Sources:** `packages/db/src/repos/fsrs.ts` and `packages/core/src/fsrs-optimizer.ts` (read); `09-collab-sync-ai/144-schedule-replay-after-merge.md` (named for the shared core function only).
- **Baseline:** [x] works; reschedule has no handler test.
- **Arabic and RTL:** no direction-specific behavior; due dates are stored as ISO strings.
