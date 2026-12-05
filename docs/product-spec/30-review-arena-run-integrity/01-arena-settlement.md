# 30.01 Arena settlement

**Status:** reachable - `apps/web/src/server/handlers/arena/route.ts` exists and the import graph reaches it; `packages/db/tests/arena-settlement.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/arena/route.ts` (581 lines), `packages/db/src/repos/arena.ts` (560), `packages/core/src/arena/index.ts` (715) and `docs/ARENA-3D.md` (62). Boundary: signed result envelopes and replay protection for peer matches belong to area 21 (SOC-208) and are not restated here. This file covers the local run only.

### ARN-101 A run is issued by the server before it can be settled

- **Parent / sub-features:** area 30. Children ARN-102 (settle call), ARN-103 (claim).
- **What it does:** Starting a run returns a server-issued run id together with the exact queue the server dealt. Settlement can only reference a run the server created.
- **Rules and edge cases:**
  - 1. The queue is built by the same session engine the review route uses, so weak-first priority and the due window behave as they do in normal review.
  - 2. The issued row stores the queue's card ids, the deck ids, the guardian archetype, the boss flag, the day's modifier and an optional drill lineage.
  - 3. The guardian rotates deterministically over the player's run count, so the client and the settlement recompute always agree on the tuning.
  - 4. A run is a boss run when the queue holds at least fifteen challenges.
  - 5. A drill run rebuilds the queue from cards the player graded weak in a settled run, and deliberately ignores the due window.
  - 6. The client never chooses the queue, the guardian, the modifier or the boss flag. It receives them.
- **Data:** one row in the arena session table.
- **API and events:** `GET /api/arena`.
- **UI:** the run setup and the HUD.
- **Repo placement:** the handler's GET branch and the session creation function.
- **Dependencies:** ARN-102.
- **Acceptance:**
  - [ ] Starting a run returns a run id and the dealt queue.
  - [ ] The stored row carries the queue ids, guardian and boss flag.
  - [ ] A queue of fifteen or more challenges is a boss run.
- **Test plan:** handler tests on the issued row and the boss threshold.
- **Sources:** repo verified at e248f30: the GET branch and the session creation function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the queue's card content follows the card renderer's direction rules.

### ARN-102 Settlement is one call carrying the run id and the grade log

- **Parent / sub-features:** ARN-101.
- **What it does:** A finished run is settled by one POST carrying the run id and the ordered list of graded exchanges. The body also carries a score, a combo and a result, which are treated as telemetry.
- **Rules and edge cases:**
  - 1. The run id must be a UUID, and the exchange list must hold between one and two hundred entries.
  - 2. Each exchange is a card id, a grade from one to four, a confidence of zero or one, and an elapsed time in milliseconds.
  - 3. The score, best combo and result fields are required by the schema and are never read as integrity inputs.
  - 4. A body that fails the schema is rejected before the run is touched.
  - 5. The exchange order is preserved, because the combat simulation applies grades in sequence.
  - 6. A run cannot be settled twice into two different outcomes, which is what the claim in the next entry enforces.
- **Data:** none on its own.
- **API and events:** `POST /api/arena`.
- **UI:** the results screen triggers it.
- **Repo placement:** the settlement schema.
- **Dependencies:** ARN-103.
- **Acceptance:**
  - [ ] A body with a non-UUID run id is rejected.
  - [ ] An exchange list of zero entries is rejected.
  - [ ] The telemetry fields are accepted and ignored by the recompute.
- **Test plan:** schema tests on the bounds and a handler test on the telemetry fields.
- **Sources:** repo verified at e248f30: the settlement schema.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-103 The settlement claim is atomic and fenced

- **Parent / sub-features:** ARN-102, ARN-108.
- **What it does:** Before doing any work, settlement claims the run by flipping it from open to settling inside an immediate transaction and taking a fencing token. Concurrent submissions serialize, and exactly one can commit.
- **Rules and edge cases:**
  - 1. A run that is not found, or that belongs to another owner context, reports missing and the caller gets a not-found response either way, so the response never reveals whether an id exists.
  - 2. A run already settling returns a conflict, and a run already settled takes the replay path.
  - 3. The claim increments an attempt counter, which is the fencing token.
  - 4. A claim older than two minutes may be reclaimed, so a crashed settler cannot wedge a run forever.
  - 5. The completion update matches on the attempt number, so a stale claimant's commit affects zero rows and throws, rolling back its whole transaction.
  - 6. A claim is released when post-claim validation fails, and the release is fenced the same way, so a stale release cannot clobber a newer owner.
- **Data:** the session row's status, start instant and attempt counter.
- **API and events:** `POST /api/arena`.
- **UI:** none directly.
- **Repo placement:** the claim, completion and release functions.
- **Dependencies:** ARN-104.
- **Acceptance:**
  - [ ] Two concurrent settlements produce one commit and one conflict.
  - [ ] A claim older than the time-to-live is reclaimable.
  - [ ] A stale claimant's completion throws and rolls back.
- **Test plan:** repo tests with two claims in sequence and a simulated stale commit.
- **Sources:** repo verified at e248f30: the claim and completion functions.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-104 Every graded card must belong to the issued queue, once

- **Parent / sub-features:** ARN-103.
- **What it does:** After the claim, each graded card is checked against the server's stored queue. A card that was not dealt, or that appears twice, is rejected and the claim is released.
- **Rules and edge cases:**
  - 1. The queue is read from the run row, not from the request, so the client cannot widen it.
  - 2. An invented card produces a bad-request response naming the card id.
  - 3. A repeated card produces its own bad-request response, distinct from the invented-card one.
  - 4. The claim is released on either rejection, so the run stays settleable after the client fixes its state.
  - 5. The check is a set membership test, so the order of the log is not constrained by the queue's order.
  - 6. Nothing checks that the log is complete: a defeated run legitimately submits fewer exchanges than its queue.
- **Data:** none written on failure.
- **API and events:** `POST /api/arena`.
- **UI:** none directly.
- **Repo placement:** the handler's validation loop.
- **Dependencies:** ARN-105.
- **Acceptance:**
  - [ ] A card outside the queue is rejected.
  - [ ] A repeated card is rejected with its own message.
  - [ ] The run is settleable again after a rejection.
- **Test plan:** handler tests for both rejections plus a retry after each.
- **Sources:** repo verified at e248f30: the validation loop.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-105 The outcome is recomputed, and the queue length is passed in

- **Parent / sub-features:** ARN-104, ARN-201.
- **What it does:** The summary is recomputed from the validated log by replaying the combat simulation with the run's own guardian tuning and modifier. The queue's length is passed in so a short log cannot shrink the queue.
- **Rules and edge cases:**
  - 1. The recompute takes the defaults, the run's archetype, the run's modifier and a card-format lookup taken from the server's card rows.
  - 2. The queue length is the stored queue's length, and the simulation pads the queue with placeholder entries up to that length.
  - 3. Padding is what stops a defeat from being replayed as a victory: a defeated run's log is shorter than its queue, and replaying only the log would end in victory.
  - 4. The same padding keeps a boss run a boss run, because the boss flag comes from the queue's length rather than the log's.
  - 5. Card formats come from the database, never from the log, so a client cannot claim a different format.
  - 6. The recomputed summary supplies the result, the rounds, the accuracy, the combo, the coins and the experience.
- **Data:** none stored directly.
- **API and events:** `POST /api/arena`.
- **UI:** the results screen shows the recomputed numbers.
- **Repo placement:** the summary function and the handler's recompute call.
- **Dependencies:** ARN-201.
- **Acceptance:**
  - [ ] A short log on a full queue is recomputed against the queue's length.
  - [ ] A defeat cannot be replayed into a victory by omitting later exchanges.
  - [ ] A card's format comes from the database.
- **Test plan:** unit tests on the summary function with an explicit queue size.
- **Sources:** repo verified at e248f30: the summary function's queue-size parameter.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-106 One transaction carries reviews, rewards, the record and achievements

- **Parent / sub-features:** ARN-105, ARN-107.
- **What it does:** The graded exchanges run through the canonical batch review path, and the bonus coins, the arena experience, the run record, the achievements and the settled flip all commit in the same transaction.
- **Rules and edge cases:**
  - 1. Each exchange becomes a review payload with its card, grade, confidence and elapsed time, so the schedule moves exactly as it would in the normal queue.
  - 2. The bonus coins and the arena experience are awarded inside the review batch's after-reviews hook, which is already inside the transaction.
  - 3. The run record is written with the recomputed summary, the reference id and the summed duration.
  - 4. Achievements are evaluated after the run row exists, so they can only unlock once per run.
  - 5. The settled flip is the last write and is the one that throws on a fencing loss.
  - 6. Any failure anywhere in the transaction rolls back every part, so a partial settlement is impossible.
- **Data:** reviews, coins, experience, the run record, achievements and the session row.
- **API and events:** `POST /api/arena`.
- **UI:** the results screen shows the schedule recap and the rewards.
- **Repo placement:** the handler's settlement transaction.
- **Dependencies:** ARN-107.
- **Acceptance:**
  - [ ] A failure in the settled flip leaves no coins and no reviews written.
  - [ ] Each exchange produces one review.
  - [ ] Achievements are evaluated inside the same transaction.
- **Test plan:** integration test with a forced fencing loss asserting the rollback.
- **Sources:** repo verified at e248f30: the settlement transaction.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-107 Coins mint once, keyed by the run id

- **Parent / sub-features:** ARN-106.
- **What it does:** The coin award is written with a reference id built from the run id, so the ledger cannot count the same run twice even outside the session state machine.
- **Rules and edge cases:**
  - 1. The reference is the run id prefixed with the arena namespace.
  - 2. The coin row records the amount, the arena reason and the balance after the award.
  - 3. When the recomputed summary awards no coins, the handler reads the latest balance instead of writing a zero row.
  - 4. The arena experience is awarded as a distinct source, so an economy audit can separate arena bonus experience from per-grade review experience.
  - 5. The experience award carries the reference id and the summary's result, rounds, accuracy and combo as metadata.
  - 6. The reference is what makes a retried double submission harmless even if the session claim were bypassed.
- **Data:** one coin ledger row and one experience row per run.
- **API and events:** `POST /api/arena`.
- **UI:** the results screen shows the coins awarded and the balance.
- **Repo placement:** the coin and experience calls inside the transaction.
- **Dependencies:** ARN-108.
- **Acceptance:**
  - [ ] The coin row's reference contains the run id.
  - [ ] A zero-coin run writes no coin row and reports the current balance.
  - [ ] Arena experience is recorded under its own source.
- **Test plan:** repo tests on the ledger row and the zero-coin path.
- **Sources:** repo verified at e248f30: the coin and experience calls.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### ARN-108 A replay returns the stored response, and a changed log is rejected

- **Parent / sub-features:** ARN-107, ARN-103.
- **What it does:** Settling an already settled run with the same grade log returns the stored settlement response and mints nothing. The same run with a different log is rejected.
- **Rules and edge cases:**
  - 1. The comparison uses a fixed-key-order projection of the log, so two logs that differ only in JSON key order are the same log.
  - 2. An identical log returns the exact stored response object, so the client sees what it saw the first time.
  - 3. A different log returns a conflict rather than a second settlement.
  - 4. The stored log is the normalized accepted log, not the raw request body, so the comparison is against what was actually applied.
  - 5. Nothing is re-awarded on the replay path: no coins, no experience, no achievements, no reviews.
  - 6. The replay path is the reason a network retry after a lost response is safe.
- **Data:** reads the stored log and settlement response.
- **API and events:** `POST /api/arena`.
- **UI:** a retry renders the same results screen.
- **Repo placement:** the handler's settled branch and the normalization helper.
- **Dependencies:** ARN-103.
- **Acceptance:**
  - [ ] Replaying the same log returns the stored response and changes no balance.
  - [ ] A log with a different grade is rejected with a conflict.
  - [ ] Key order alone does not change the comparison result.
- **Test plan:** handler tests for the three cases.
- **Sources:** repo verified at e248f30: the settled branch and the normalization helper.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.
