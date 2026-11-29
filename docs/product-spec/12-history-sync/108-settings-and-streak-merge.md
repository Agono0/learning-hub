# 12.108 Settings and streak merge

Repo facts checked at commit 37105ab by reading the user_settings and streaks blocks of mergeBackup and aiSettingsOverlay.

### HIS-1140 Settings from another device

- **Parent / sub-features:** parent HIS-1000, children HIS-1140.1 to HIS-1140.2
- **What it does:** States how a merged settings row is chosen.
- **Rules and edge cases:**
  1. User settings is one row; the incoming row wins only when its updated time is later than the local one.
  2. An older or equal incoming row changes nothing.
  3. When no local row exists the incoming row is inserted.
  4. The row id falls back to default when the incoming row has none.
  5. The winner is whole row, not field by field.
  6. The merge counts a win as one updated row.
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the later time rule is in the block.', '[x] ties keep the local row.']
- **Arabic and RTL:** [x] user_settings block read.

### HIS-1141 AI settings never come from another device

- **Parent / sub-features:** parent HIS-1000, children HIS-1141.1 to HIS-1141.2
- **What it does:** States the AI overlay on settings.
- **Rules and edge cases:**
  1. On every settings merge the provider, model, base url, key and headers are written from the local row.
  2. A local key therefore stays pinned to its own endpoint.
  3. A device with no local row gets the defaults: provider none, everything else empty.
  4. An incoming key or header is never stored.
  5. The file header lists the key and headers as never leaving the device.
  6. A member sets AI up once per device.
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] aiSettingsOverlay is applied on both paths.', '[x] defaults are provider none.']
- **Arabic and RTL:** [x] backup.ts overlay read.

### HIS-1142 Best streak after a merge

- **Parent / sub-features:** parent HIS-1000, children HIS-1142.1 to HIS-1142.2
- **What it does:** States the best streak rule.
- **Rules and edge cases:**
  1. The best streak is the larger of the local and incoming values.
  2. It never goes down through a merge.
  3. A higher incoming best updates the row even when the incoming current streak is older.
  4. A device that was offline for a long time cannot lower the best.
  5. The best is stored together with the winner values for the other fields.
  6. Missing values count as zero.
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] Math.max is used for best.', '[x] the update runs on a higher best.']
- **Arabic and RTL:** [x] streaks block read.

### HIS-1143 Current streak after a merge

- **Parent / sub-features:** parent HIS-1000, children HIS-1143.1 to HIS-1143.2
- **What it does:** States which side supplies the current streak.
- **Rules and edge cases:**
  1. The side with the later last active date wins current, freezes and last active date.
  2. On equal dates the later updated time wins.
  3. With no date on one side, the comparison treats it as the earliest.
  4. Freezes follow the winner; a missing value counts as 2.
  5. The updated time of the winner is kept, or the merge time when it is empty.
  6. Current streak of the loser is dropped even when it was longer than the winner.
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the incNewer rule is read.', '[x] freezes default to 2.']
- **Arabic and RTL:** [x] streaks block read.

### HIS-1144 When a streak row is left alone

- **Parent / sub-features:** parent HIS-1000, children HIS-1144.1 to HIS-1144.2
- **What it does:** States the no change case.
- **Rules and edge cases:**
  1. When the local side is newer and the best is not higher, no update runs.
  2. The merge result then counts no updated row for the streak.
  3. There is one streak row per member; the update is by the local row id.
  4. A streak row missing locally is inserted without the id column.
  5. The insert counts as one inserted row.
  6. An empty incoming streaks table changes nothing.
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the guard is the or condition.', '[x] the empty case continues.']
- **Arabic and RTL:** [x] streaks block read.

### HIS-1145 Streak and settings across the merge report

- **Parent / sub-features:** parent HIS-1000, children HIS-1145.1 to HIS-1145.2
- **What it does:** States how singleton merges show in counts.
- **Rules and edge cases:**
  1. A settings or streak change adds to updated; a first insert adds to inserted.
  2. Both tables count in tablesProcessed, because the count runs before the singleton blocks.
  3. A tombstone never deletes either row.
  4. A streak or settings row is never remapped.
  5. Neither table has a natural key case.
  6. The report cannot tell a member which side won (proposal: a line per singleton).
- **Data:** user_settings and streaks rows.
- **API and events:** merge of a backup file.
- **UI:** settings screen and streak display.
- **Repo placement:** `packages/db/src/sync.ts, packages/db/src/backup.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rules match the two singleton blocks.
  - [ ] AI fields stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the counters are read.', '[x] no tombstone path is in the blocks.']
- **Arabic and RTL:** [x] blocks read; the count line sits before them.
