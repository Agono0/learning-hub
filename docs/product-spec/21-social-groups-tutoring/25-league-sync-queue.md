# 21.25 The league sync queue

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/sync-queue.ts` (read lines 20 to 160): schema tag `lh-league-sync/v1` at line 24, `MAX_ATTEMPTS` 8, `BASE_BACKOFF_MS` 2000, `MAX_BACKOFF_MS` 600000, `MAX_QUEUE_ITEMS` 200 (lines 26 to 29), statuses pending, sent, rejected, dead, `SyncItem` with lane, attempts, nextAttemptAt and lastCode, `laneFor` at line 58 (items in a lane send strictly in order, duel actions per duel), `classifyOutcome` at line 132 with four classes accepted, permanent, transient, resync, and `backoffMs` at line 145. The queue holds learner actions for a league authority and is offline first.

### SOC-2407 Queueing a league action

- **Parent / sub-features:** SOC-2301 area 21.
- **What it does:** A league action made offline is queued with an id and sent later.
- **Rules and edge cases:**
  - 1. 1. The queue holds at most 200 items, and a 201st raises `SyncQueueFullError` with the message sync queue is full.
  - 2. 2. A full queue is shown to the learner with the count and what to do.
  - 3. 3. Each item has a generated id from a monotonic counter.
  - 4. 4. An item stores the mutation, creation time, attempts, next attempt time, status and last code.
  - 5. 5. A new item has status pending and 0 attempts.
  - 6. 6. The queue is saved with its schema tag so a different version is detected.
  - 7. 7. A queue with an unknown schema tag is not read and the learner is told.
  - 8. 8. A test adds 201 items and asserts the error on the last and 200 kept.
- **Data:** the queue blob.
- **API and events:** none. Events: `league.queue.full` (`new`).
- **UI:** a full-queue notice.
- **Repo placement:** `packages/core/src/leagues/sync-queue.ts`.
- **Dependencies:** SOC-2301.
- **Acceptance:**
  - [ ] The 201st item is refused with a message.
  - [ ] An unknown schema tag is not read.
- **Test plan:** a 201-item test; a schema-tag test; an id-counter test.
- **Sources:** `packages/core/src/leagues/sync-queue.ts:24` and `:29`.
- **Baseline:** `[x]` exists, UI notices are `[unverified]`.
- **Arabic and RTL:** The notice shows counts in the user's numerals.

### SOC-2408 Lanes keep actions in order

- **Parent / sub-features:** SOC-2407.
- **What it does:** Actions in one lane go out strictly in order and other lanes are not blocked.
- **Rules and edge cases:**
  - 1. 1. `laneFor` returns a lane key per mutation, and duel actions are ordered per duel.
  - 2. 2. Within a lane the next item is not sent until the earlier one is sent or dead.
  - 3. 3. A stuck lane does not block others.
  - 4. 4. A rejected item in a lane is resolved before later items go, by rule: permanent rejects end the item and the lane moves on.
  - 5. 5. The lane key is derived, never stored by hand.
  - 6. 6. A lane with only sent items is empty.
  - 7. 7. A test queues three items in one lane and one in another and asserts order and independence.
  - 8. 8. A test makes the first item fail transiently and asserts the second waits.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/sync-queue.ts`.
- **Dependencies:** SOC-2407.
- **Acceptance:**
  - [ ] Order holds inside a lane.
  - [ ] Other lanes proceed.
- **Test plan:** an order test; an independence test; a transient-block test.
- **Sources:** `packages/core/src/leagues/sync-queue.ts:58`.
- **Baseline:** `[x]` per the code comment, test is `[unverified]`.
- **Arabic and RTL:** Not applicable.

### SOC-2409 Classifying what the authority said

- **Parent / sub-features:** SOC-2407.
- **What it does:** Every reply falls into one of four classes and an unknown reply is retried.
- **Rules and edge cases:**
  - 1. 1. accepted ends the item as sent.
  - 2. 2. A transport error is transient.
  - 3. 3. The code bad_seq is resync.
  - 4. 4. The code replayed_nonce is transient.
  - 5. 5. A code in the permanent set ends the item as rejected.
  - 6. 6. A code in the transient set retries.
  - 7. 7. An unknown code is transient, because dropping work on an unknown code is the worse mistake, as the code comment says.
  - 8. 8. A test sends one of each and an unknown code and asserts the class.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/sync-queue.ts`.
- **Dependencies:** SOC-2407.
- **Acceptance:**
  - [ ] An unknown code is transient.
  - [ ] bad_seq is resync.
- **Test plan:** a class table test; an unknown-code test; a transport-error test.
- **Sources:** `packages/core/src/leagues/sync-queue.ts:132`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### SOC-2410 Backoff and giving up

- **Parent / sub-features:** SOC-2407.
- **What it does:** Retries wait longer each time and stop after 8 attempts.
- **Rules and edge cases:**
  - 1. 1. `backoffMs` returns 2000 times 2 to the power attempts minus one, capped at 600000.
  - 2. 2. Attempt 1 waits 2 seconds, attempt 2 waits 4, attempt 3 waits 8.
  - 3. 3. The cap is reached at attempt 10 by the formula, but attempts stop at 8, so the cap is not reached in practice, a finding.
  - 4. 4. An item at 8 failed attempts becomes dead.
  - 5. 5. A dead item stays listed so the learner can see it and discard it.
  - 6. 6. The wait is deterministic, with no random part, as the code comment says.
  - 7. 7. A dead item is never silently deleted.
  - 8. 8. A test computes attempts 1 to 8 and asserts values, and asserts item 8 goes dead.
- **Data:** attempts on the item.
- **API and events:** none. Events: `league.item.dead` (`new`).
- **UI:** a dead items list.
- **Repo placement:** `packages/core/src/leagues/sync-queue.ts`.
- **Dependencies:** SOC-2407.
- **Acceptance:**
  - [ ] Backoff follows the formula.
  - [ ] A dead item is shown.
- **Test plan:** a formula test; a dead-item test; a no-delete test.
- **Sources:** `packages/core/src/leagues/sync-queue.ts:26` and `:145`.
- **Baseline:** `[x]` formula exists, the finding on the cap is by arithmetic: 2000 times 2 to the 7 is 256000 ms, under 600000.
- **Arabic and RTL:** Times show in the user's numerals.

### SOC-2411 Resync after a sequence error

- **Parent / sub-features:** SOC-2407.
- **What it does:** A bad_seq reply makes the device fetch state and rebuild before sending more.
- **Rules and edge cases:**
  - 1. 1. A resync class pauses the lane.
  - 2. 2. The device fetches the authority's state for that lane.
  - 3. 3. Queued items are rebased on the new state or marked rejected with a reason.
  - 4. 4. A rebase never invents actions the learner did not make.
  - 5. 5. Resync is tried once per lane per 60 seconds, `proposal`.
  - 6. 6. Failure to resync is transient.
  - 7. 7. The learner sees a plain message that a league state was refreshed.
  - 8. 8. A test returns bad_seq and asserts one fetch, then items rebased or rejected.
- **Data:** none new.
- **API and events:** a state fetch route on the league authority `[unverified]`.
- **UI:** a refresh message.
- **Repo placement:** `packages/core/src/leagues/sync-queue.ts`.
- **Dependencies:** SOC-2407.
- **Acceptance:**
  - [ ] One fetch per resync.
  - [ ] No invented actions.
- **Test plan:** a bad_seq test; a rate test; a rebase test.
- **Sources:** `packages/core/src/leagues/sync-queue.ts:130`.
- **Baseline:** `[~]` the class exists, the resync flow is `[unverified]`.
- **Arabic and RTL:** The message is in both languages.

### SOC-2412 The learner sees queue state

- **Parent / sub-features:** SOC-2407.
- **What it does:** A learner can see what is waiting, sent and failed.
- **Rules and edge cases:**
  - 1. 1. The view lists pending, sent, rejected and dead counts.
  - 2. 2. A rejected item shows the code in words.
  - 3. 3. A pending item shows when it will next try.
  - 4. 4. A learner can discard a dead or rejected item.
  - 5. 5. A learner cannot reorder items.
  - 6. 6. Sent items older than 7 days are hidden, `proposal`.
  - 7. 7. The view shows no other learner's data.
  - 8. 8. A test builds one item per status and asserts the counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a queue status view.
- **Repo placement:** `apps/web/src/features/leagues/queue.tsx` (`new`).
- **Dependencies:** SOC-2407.
- **Acceptance:**
  - [ ] Counts per status are shown.
  - [ ] Codes are in words.
- **Test plan:** a counts test; a discard test; a no-reorder test.
- **Sources:** `packages/core/src/leagues/sync-queue.ts:31`.
- **Baseline:** `[ ]` no view found.
- **Arabic and RTL:** The view mirrors and codes have Arabic words.
