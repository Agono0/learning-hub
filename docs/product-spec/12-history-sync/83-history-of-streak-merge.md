# 12.83 History of streak merge

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/sync.ts (the streaks branch of mergeBackup). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Best only goes up; freezes follow the winner.

### HIS-890 Streak merge rule

- **Parent / sub-features:** parent HIS-001, children HIS-890.1 to HIS-890.2
- **What it does:** Specifies how two devices' streak records merge.
- **Rules and edge cases:**
  1. The streaks table is a singleton merged by a special rule, not by row keys.
  2. best is the larger of the two bests.
  3. The record with the later last_active_date wins current, freezes and last_active_date.
  4. When the dates are equal the later updated_at wins.
  5. With no local record the incoming one is inserted.
  6. A test asserts that best never goes down.
- **Data:** none; existing streaks table.
- **API and events:** none; part of `mergeBackup`.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Best monotonic.
  - [ ] Winner by date.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts implements this rule; no history view of it.
- **Arabic and RTL:** Dates use the locale calendar.

### HIS-891 Streak update condition

- **Parent / sub-features:** parent HIS-890, children HIS-891.1 to HIS-891.2
- **What it does:** Says when a merge writes a streak.
- **Rules and edge cases:**
  1. A write happens only when the incoming record is newer or the incoming best is higher.
  2. Otherwise nothing is written and updated is not counted.
  3. A write counts as one updated row.
  4. The written best is the larger best even when the local record wins.
  5. A local record with no best is read as 0.
  6. A test asserts that an older incoming record with a lower best writes nothing.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-890
- **Acceptance:**
  - [ ] No needless write.
  - [ ] Counted once.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts writes only in these cases.
- **Arabic and RTL:** None.

### HIS-892 Freezes on merge

- **Parent / sub-features:** parent HIS-890, children HIS-892.1 to HIS-892.2
- **What it does:** States how streak freezes merge.
- **Rules and edge cases:**
  1. freezes comes from the winning record, not the larger value.
  2. A winner with no freezes value gets 2.
  3. Freezes are therefore last writer wins, unlike best.
  4. A device that spent a freeze later than another keeps its lower count.
  5. The streak history view must say this so no one expects a sum.
  6. A test asserts that the default of 2 applies.
- **Data:** none.
- **API and events:** none.
- **UI:** a note in the streak history.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-890
- **Acceptance:**
  - [ ] Winner's freezes.
  - [ ] Default 2.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts reads freezes from the winner with default 2; no note exists.
- **Arabic and RTL:** Note text is translated.

### HIS-893 Streak history display

- **Parent / sub-features:** parent HIS-890, children HIS-893.1 to HIS-893.2
- **What it does:** Shows a member how their streak was merged.
- **Rules and edge cases:**
  1. After a merge that wrote the streak, the merge report says the streak was updated.
  2. It shows the winning date and the best value, with no other data.
  3. It does not show the other device's name (proposal).
  4. Nothing shows when no write happened.
  5. The line is part of the merge report, not a separate screen.
  6. A test asserts that no line shows without a write.
- **Data:** none.
- **API and events:** none.
- **UI:** a report line.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-890, HIS-880
- **Acceptance:**
  - [ ] Line only on write.
  - [ ] No device name.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No streak line exists in any report.
- **Arabic and RTL:** Dates use the locale calendar.

### HIS-894 Streak merge and time zones

- **Parent / sub-features:** parent HIS-890, children HIS-894.1 to HIS-894.2
- **What it does:** Notes what the dates mean.
- **Rules and edge cases:**
  1. last_active_date is compared as text, so it must be an ISO date.
  2. A device in another time zone can write a different date for the same real day.
  3. The merge does not correct for zones.
  4. A one day gap from this can cost a streak, so the history view lists last_active_date as stored.
  5. A proposal: store the zone beside the date at the next migration.
  6. A test asserts that dates compare as text.
- **Data:** proposed zone column; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-890, HIS-770
- **Acceptance:**
  - [ ] Text compare.
  - [ ] Risk listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts compares dates as text; no zone is stored.
- **Arabic and RTL:** Dates use the locale calendar.

### HIS-895 Streak merge atomicity

- **Parent / sub-features:** parent HIS-890, children HIS-895.1 to HIS-895.2
- **What it does:** States the transaction scope.
- **Rules and edge cases:**
  1. The streak write is inside the same single transaction as every other table.
  2. A failure later in the merge rolls the streak write back.
  3. Foreign key checks are deferred to the end of the transaction.
  4. A refused file changes nothing, including the streak.
  5. A merge applies fully or not at all.
  6. A test asserts that a failed merge leaves the streak as it was.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-890
- **Acceptance:**
  - [ ] Atomic.
  - [ ] Rollback works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] mergeBackup runs the relational merge in one transaction with deferred foreign keys.
- **Arabic and RTL:** None.
