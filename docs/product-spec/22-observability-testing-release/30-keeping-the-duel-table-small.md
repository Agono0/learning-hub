# 22.30 Keeping the duel table small

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/retention.ts` (66 lines, header and constants read): marked INACTIVE GROUNDWORK; a Durable Object persists its whole state on every accepted mutation, so duels, the only table that grows without bound, are pruned (the replay log, nonces and rate windows already prune themselves); points live in the league itself, so dropping an old duel never changes standing; rules after each accepted mutation: completed duels kept `COMPLETED_DUEL_RETENTION_MS` (7 days) after opening, expired open duels kept `EXPIRED_DUEL_GRACE_MS` (24 hours) past expiry so a late client can still read the duel_expired context, then dropped; the table never exceeds `MAX_DUELS` (400): oldest completed first, then oldest expired open ones; live open duels are never dropped by the cap; `PruneReport` has the kept duels and the dropped ids; `pruneDuels` at line 30. This also answers the open item in REL-2617 about closed duels.

### REL-2637 The three pruning rules

- **Parent / sub-features:** REL-2613 area 22.
- **What it does:** Duels are pruned by age and by count, and live duels are never lost.
- **Rules and edge cases:**
  - 1. 1. A completed duel is kept 7 days after opening and then dropped.
  - 2. 2. An expired open duel is kept 24 hours past its expiry and then dropped.
  - 3. 3. The table never holds more than 400 duels.
  - 4. 4. Over the cap, the oldest completed duels go first, then the oldest expired open ones.
  - 5. 5. A live open duel is never dropped by any rule.
  - 6. 6. The rules run after each accepted mutation.
  - 7. 7. A report lists the dropped ids.
  - 8. 8. A test builds 450 completed duels and asserts 400 remain, the oldest 50 dropped, and no live duel removed.
- **Data:** the duel table in the authority state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/retention.ts:30`.
- **Dependencies:** REL-2613.
- **Acceptance:**
  - [ ] All three rules are tested.
  - [ ] Live duels are never dropped.
- **Test plan:** a 450-duel test; an age test; a live-duel test.
- **Sources:** `packages/core/src/leagues/retention.ts:12` to `:23`.
- **Baseline:** `[~]` exists as inactive groundwork.
- **Arabic and RTL:** Not applicable.

### REL-2638 Dropping a duel never changes standing

- **Parent / sub-features:** REL-2637.
- **What it does:** The result of a dropped duel stays, and only the record of the match goes.
- **Rules and edge cases:**
  - 1. 1. Points live in the league itself.
  - 2. 2. A dropped duel does not subtract or add points.
  - 3. 3. A dropped duel cannot be reopened.
  - 4. 4. A learner may see that an old duel is no longer listed, with a plain line.
  - 5. 5. No total is recomputed from the duel table.
  - 6. 6. A test asserts points before and after pruning are equal.
  - 7. 7. Duel counts won and lost are stored apart from the table, `[unverified]`.
  - 8. 8. A test prunes all completed duels and asserts the roster is unchanged.
- **Data:** league points.
- **API and events:** none.
- **UI:** an old duel line.
- **Repo placement:** `packages/core/src/leagues/retention.ts:5`.
- **Dependencies:** REL-2637.
- **Acceptance:**
  - [ ] Points are unchanged by pruning.
  - [ ] Counts do not depend on the table.
- **Test plan:** a points test; a roster test; a count test.
- **Sources:** `packages/core/src/leagues/retention.ts:5` to `:9`.
- **Baseline:** `[x]` stated by the header, counts storage `[unverified]`.
- **Arabic and RTL:** The line is bilingual.

### REL-2639 The grace period for late clients

- **Parent / sub-features:** REL-2637.
- **What it does:** A client that was offline can still learn why its duel is gone.
- **Rules and edge cases:**
  - 1. 1. An expired open duel stays 24 hours after expiry.
  - 2. 2. A late client reading it gets the context duel_expired.
  - 3. 3. After the grace the client gets not found and shows a plain line.
  - 4. 4. The client never treats not found as a crash.
  - 5. 5. The sync queue marks the item rejected, not dead, on duel_expired.
  - 6. 6. Time uses the authority clock.
  - 7. 7. A test submits to an expired duel at 23 hours and at 25 hours past expiry and asserts duel_expired then not found.
  - 8. 8. The learner is told in words.
- **Data:** none.
- **API and events:** none.
- **UI:** a plain message.
- **Repo placement:** `packages/core/src/leagues/retention.ts:22`.
- **Dependencies:** REL-2637, SOC-2409.
- **Acceptance:**
  - [ ] Two outcomes at the grace edge.
  - [ ] Not found is handled.
- **Test plan:** a 23-hour test; a 25-hour test; a message test.
- **Sources:** `packages/core/src/leagues/retention.ts:14` to `:18`.
- **Baseline:** `[x]` described, client handling `[unverified]`.
- **Arabic and RTL:** The messages are bilingual.

### REL-2640 State size and the Durable Object write

- **Parent / sub-features:** REL-2637.
- **What it does:** The whole state is written on every accepted action, so size is a release check.
- **Rules and edge cases:**
  - 1. 1. The header says the full state persists per accepted mutation.
  - 2. 2. Members, duels, log, nonces and rate windows are all bounded.
  - 3. 3. The largest state is computed from the caps: 500 members, 400 duels, 200 log entries.
  - 4. 4. A state of the maximum size must fit the host's single value limit, which was not read and is `[unverified]`.
  - 5. 5. A test builds the maximum state and records its byte size.
  - 6. 6. A release check fails if that size grows past a stated budget, `proposal` 1 MB.
  - 7. 7. No new unbounded table may be added without a cap and a test.
  - 8. 8. A test lists the state keys and asserts each has a cap.
- **Data:** the authority state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/league-state-size.test.ts` (`new`).
- **Dependencies:** REL-2637, REL-2617.
- **Acceptance:**
  - [ ] Maximum size is recorded.
  - [ ] Every key has a cap.
- **Test plan:** a max-state test; a budget test; a key-cap test.
- **Sources:** `packages/core/src/leagues/retention.ts:1` to `:10` and `packages/core/src/leagues/authority.ts:41` to `:46`.
- **Baseline:** `[ ]` no size test found.
- **Arabic and RTL:** Not applicable.

### REL-2641 Pruning is deterministic

- **Parent / sub-features:** REL-2637.
- **What it does:** The same table at the same time prunes to the same result.
- **Rules and edge cases:**
  - 1. 1. `pruneDuels` takes the table and a time and returns a report.
  - 2. 2. Ties in age are broken by duel id.
  - 3. 3. The function does not read the clock.
  - 4. 4. It does not change its input.
  - 5. 5. Repeating it on its own output drops nothing.
  - 6. 6. The dropped list is in a stable order.
  - 7. 7. A test runs it twice on the same input and asserts equal reports.
  - 8. 8. A test runs it on its output and asserts an empty dropped list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/retention.ts:30`.
- **Dependencies:** REL-2637.
- **Acceptance:**
  - [ ] Output is stable.
  - [ ] Pruning is idempotent.
- **Test plan:** an equal-report test; an idempotent test; a tie test.
- **Sources:** `packages/core/src/leagues/retention.ts:25` to `:30`.
- **Baseline:** `[~]` exists, tie rule `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2642 What an operator sees

- **Parent / sub-features:** REL-2637.
- **What it does:** A pruning event is counted so a surprising drop is visible.
- **Rules and edge cases:**
  - 1. 1. Each prune records the number dropped and the reason class: age, grace or cap.
  - 2. 2. Counts are in the metrics, with no duel content.
  - 3. 3. A cap drop is rare, so a cap drop raises a note in the log.
  - 4. 4. The log note has counts only.
  - 5. 5. No duel text, handle or answer is logged.
  - 6. 6. The counts are available through the worker's health detail, `proposal`.
  - 7. 7. A test prunes by cap and asserts the note and counts.
  - 8. 8. A test asserts no handle appears in the note.
- **Data:** a counter set (`new`).
- **API and events:** none. Events: `league.duels.pruned` (`new`).
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/retention.ts`.
- **Dependencies:** REL-2637.
- **Acceptance:**
  - [ ] Counts are logged.
  - [ ] No content is logged.
- **Test plan:** a count test; a note test; a no-handle test.
- **Sources:** `packages/core/src/leagues/retention.ts:25`.
- **Baseline:** `[ ]` no metrics found.
- **Arabic and RTL:** Not applicable.
