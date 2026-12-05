# 12.91 History of domain state merges

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading the mutable table branches of mergeBackup and rowTimestamp in packages/db/src/sync.ts. Folder 26 owns the merge engine; this file states what a member sees. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-970 Dream cue counters keep the higher number

- **Parent / sub-features:** parent HIS-123, children HIS-970.1 to HIS-970.2
- **What it does:** States how cue counts merge.
- **Rules and edge cases:**
  1. For a matched tmr_cues row, times_cued_awake takes the higher of the two values.
  2. times_cued_sleep also takes the higher value.
  3. last_sleep_cue_at takes the later time.
  4. overnight_gain_score takes the backup's value when it has one.
  5. The row is updated in place by its card id.
  6. A test asserts that counts never go down after a merge.
- **Data:** tmr_cues.
- **API and events:** updated count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] Max counts.
  - [ ] Later time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts merges these four fields as described.
- **Arabic and RTL:** Numbers follow the locale.

### HIS-971 Palace scene newer wins

- **Parent / sub-features:** parent HIS-970, children HIS-971.1 to HIS-971.2
- **What it does:** States how a 3D palace scene merges.
- **Rules and edge cases:**
  1. A matched palace_3d_scenes row is replaced only when the backup's updated time is later.
  2. An equal or earlier time changes nothing.
  3. The row is replaced as a whole, not field by field.
  4. The palace id stays the local one.
  5. A replaced row adds 1 to updated.
  6. A test asserts that an older backup keeps the local scene.
- **Data:** palace_3d_scenes.
- **API and events:** updated count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-970
- **Acceptance:**
  - [ ] Whole row.
  - [ ] Newer only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts compares updated_at as text.
- **Arabic and RTL:** None.

### HIS-972 Fact state newer wins

- **Parent / sub-features:** parent HIS-970, children HIS-972.1 to HIS-972.2
- **What it does:** States how fact review state merges.
- **Rules and edge cases:**
  1. There is one ei_fact_states row per fact.
  2. The backup's row replaces the local one when its updated time is later.
  3. The fact id stays the local one.
  4. An equal time changes nothing.
  5. A replaced row adds 1 to updated.
  6. A test asserts that the later row wins.
- **Data:** ei_fact_states.
- **API and events:** updated count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-970
- **Acceptance:**
  - [ ] One per fact.
  - [ ] Later wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts has this branch.
- **Arabic and RTL:** None.

### HIS-973 Achievements unlock once

- **Parent / sub-features:** parent HIS-970, children HIS-973.1 to HIS-973.2
- **What it does:** States how an achievement merges.
- **Rules and edge cases:**
  1. A local achievement that is not unlocked takes the backup's unlock time when the backup has one.
  2. An already unlocked local achievement is never changed.
  3. An achievement is never locked again by a merge.
  4. The first unlock time on this device is kept even if the backup's is earlier.
  5. A changed row adds 1 to updated.
  6. A test asserts that a merge cannot lock an achievement.
- **Data:** achievements.unlocked_at.
- **API and events:** updated count.
- **UI:** a new unlock toast (proposal).
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-970
- **Acceptance:**
  - [ ] Never relocks.
  - [ ] Local time kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts only sets unlocked_at when local is empty.
- **Arabic and RTL:** Toast is translated.

### HIS-974 Mastery keeps the higher attempts

- **Parent / sub-features:** parent HIS-970, children HIS-974.1 to HIS-974.2
- **What it does:** States how mastery rows merge.
- **Rules and edge cases:**
  1. The backup row wins when it has more attempts.
  2. With equal attempts the later updated time wins.
  3. The saved attempts and correct counts are the higher of the two.
  4. So neither number goes down.
  5. The row id stays the local one.
  6. A test asserts that correct never decreases.
- **Data:** mastery.
- **API and events:** updated count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-970
- **Acceptance:**
  - [ ] Higher counts.
  - [ ] Tie by time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts has this branch.
- **Arabic and RTL:** Numbers follow the locale.

### HIS-975 Other rows follow the newest time

- **Parent / sub-features:** parent HIS-970, children HIS-975.1 to HIS-975.2
- **What it does:** States the general rule.
- **Rules and edge cases:**
  1. The time is the first one found of updated, completed, unlocked, issued, reviewed or created time.
  2. A backup row replaces the local row only when its time is later.
  3. A row with no time never replaces anything.
  4. The local id stays.
  5. The time compare is on text, so formats must match.
  6. A test asserts that a row with no time is not applied.
- **Data:** mutable rows.
- **API and events:** updated count.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-970
- **Acceptance:**
  - [ ] Newest wins.
  - [ ] No time no change.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] sync.ts rowTimestamp and the compare exist.
- **Arabic and RTL:** None.
