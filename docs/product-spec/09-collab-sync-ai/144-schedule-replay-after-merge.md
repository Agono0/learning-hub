# 09.144 Schedule replay after merge

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading the replay steps at the end of mergeBackup in packages/db/src/sync.ts. Folder 26 owns the merge engine; this file states only what a member sees about schedules. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1470 Which cards get a new schedule after a merge

- **Parent / sub-features:** parent COL-010, children COL-1470.1 to COL-1470.2
- **What it does:** States which cards are rescheduled after reviews arrive from another device.
- **Rules and edge cases:**
  1. Only cards that received a merged review are touched: a new revlog row, or a new revlog_undos row for that card.
  2. Cards with no new review keep their schedule.
  3. The replay needs the cards and revlog tables to be present in the merge.
  4. A touched card with no review history is skipped.
  5. A touched card whose deck row cannot be found is skipped.
  6. A test asserts that a card with no new review is not replayed.
- **Data:** cards row after replay.
- **API and events:** rescheduledCards in the merge result.
- **UI:** a count of cards rescheduled.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Touched only.
  - [ ] Missing skipped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts collects touchedCardIds and builds cardsToReplay as described.
- **Arabic and RTL:** Counts follow the locale.

### COL-1471 Review list used for a replay

- **Parent / sub-features:** parent COL-1470, children COL-1471.1 to COL-1471.2
- **What it does:** Pins which reviews feed the replay.
- **Rules and edge cases:**
  1. Reviews are read for the one card, oldest first by review time, then by id.
  2. When the undo table exists, reviews that have an undo row are left out.
  3. When it does not exist, every review counts.
  4. Each review gives id, rating, review time and elapsed days.
  5. The merged history from both devices is used, not only the new rows.
  6. A test asserts that an undone review is excluded.
- **Data:** revlog, revlog_undos.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1470
- **Acceptance:**
  - [ ] Undone excluded.
  - [ ] Oldest first.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts historyStmt has both forms.
- **Arabic and RTL:** None.

### COL-1472 Target retention for a replay

- **Parent / sub-features:** parent COL-1470, children COL-1472.1 to COL-1472.2
- **What it does:** States which retention value the replay uses.
- **Rules and edge cases:**
  1. The deck's own desired retention is used when set.
  2. Otherwise the global setting from user_settings is used.
  3. When there is no user_settings row, the value is 0.9.
  4. The first user_settings row is read; there is only one by design.
  5. A deck with no value never gets a hidden default of its own.
  6. A test asserts 0.9 with no settings row.
- **Data:** desired_retention.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1470
- **Acceptance:**
  - [ ] Deck then global.
  - [ ] 0.9 last.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts uses deck, then global, then 0.9.
- **Arabic and RTL:** None.

### COL-1473 Weights for a replay

- **Parent / sub-features:** parent COL-1470, children COL-1473.1 to COL-1473.2
- **What it does:** States which scheduler weights the replay uses.
- **Rules and edge cases:**
  1. Deck weights are used when set and readable.
  2. Otherwise the global weights are used.
  3. A broken global value becomes none, which means the scheduler's own defaults.
  4. A broken deck value keeps the global weights.
  5. Weights are read through parseFsrsWeights, which checks the shape.
  6. A test asserts that a broken deck value falls back to global.
- **Data:** fsrs_weights text.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1470
- **Acceptance:**
  - [ ] Deck then global.
  - [ ] Broken ignored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts wraps both parses in try and catch.
- **Arabic and RTL:** None.

### COL-1474 Replay runs after the merge

- **Parent / sub-features:** parent COL-1470, children COL-1474.1 to COL-1474.2
- **What it does:** States the order of steps.
- **Rules and edge cases:**
  1. Rows are merged inside one database transaction first.
  2. The replay runs after that, outside the transaction, since it is asynchronous.
  3. The new schedule values are then written in one second transaction.
  4. A replay that gives no result for a card leaves that card unchanged.
  5. A crash between the steps leaves merged rows with old schedules (the next merge repairs it, proposal).
  6. A test asserts that merged rows exist even if the replay is cut.
- **Data:** cards row.
- **API and events:** none.
- **UI:** a merging then updating schedules progress text.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1470
- **Acceptance:**
  - [ ] Three steps.
  - [ ] Cut safe.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts runs step 1, step 2 and step 3 in this order.
- **Arabic and RTL:** Progress text is translated.

### COL-1475 Fields a replay writes

- **Parent / sub-features:** parent COL-1470, children COL-1475.1 to COL-1475.2
- **What it does:** Lists what the replay changes on a card.
- **Rules and edge cases:**
  1. The fields are due, stability, difficulty, scheduled days, learning step, reps, lapses, state and last review.
  2. Nothing else on the card changes.
  3. The card's text and deck are not touched.
  4. rescheduledCards counts only rows that changed.
  5. A learner may see a due date move after a sync.
  6. A test asserts that the front text is unchanged.
- **Data:** nine card columns.
- **API and events:** rescheduledCards.
- **UI:** a note that due dates were recalculated.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** COL-1470
- **Acceptance:**
  - [ ] Nine fields.
  - [ ] Text kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts UPDATE sets exactly these columns.
- **Arabic and RTL:** Note is translated.
