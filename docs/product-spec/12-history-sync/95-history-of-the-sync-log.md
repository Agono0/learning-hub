# 12.95 History of the sync log

**Status:** reachable - `packages/db/src/repos/share-channels.ts` exists and the import graph reaches it; `packages/db/tests/share-channels-repo.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading appendSyncRecord, listSyncRecords and latestSyncOutcomePerChannel in packages/db/src/repos/share-channels.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1010 Sync log rows

- **Parent / sub-features:** parent HIS-123, children HIS-1010.1 to HIS-1010.2
- **What it does:** Lists what the log keeps per sync.
- **Rules and edge cases:**
  1. The table is share_channel_sync_records, append only.
  2. A row holds channel id, time, from and to version and the outcome.
  3. It also holds the merge counts, the applied versions and an error code and text.
  4. Merge and versions are JSON text.
  5. Every sync path adds a row.
  6. A test asserts that a failed sync adds a row.
- **Data:** share_channel_sync_records.
- **API and events:** appendSyncRecord.
- **UI:** a sync history list.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] Append only.
  - [ ] Every path.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts appendSyncRecord inserts these columns.
- **Arabic and RTL:** Times follow the locale.

### HIS-1011 Reading the history of one channel

- **Parent / sub-features:** parent HIS-1010, children HIS-1011.1 to HIS-1011.2
- **What it does:** States how records are listed.
- **Rules and edge cases:**
  1. listSyncRecords returns the newest first, by time then by id.
  2. The default limit is 20.
  3. A caller may pass another limit.
  4. Merge and versions are parsed back from JSON; a broken value becomes empty.
  5. The error code is read as a plain string.
  6. A test asserts newest first and the limit.
- **Data:** none.
- **API and events:** listSyncRecords.
- **UI:** a last 20 syncs list.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** HIS-1010
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Limit 20.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts listSyncRecords does this.
- **Arabic and RTL:** Times follow the locale.

### HIS-1012 Latest outcome per channel

- **Parent / sub-features:** parent HIS-1010, children HIS-1012.1 to HIS-1012.2
- **What it does:** States the health glance.
- **Rules and edge cases:**
  1. latestSyncOutcomePerChannel returns the time and outcome of the newest row per channel.
  2. Newest means the highest row id, not the latest time.
  3. A channel with no rows is absent.
  4. The result is a map by channel id.
  5. Only the outcome text is returned, not the error.
  6. A test asserts the highest id wins.
- **Data:** none.
- **API and events:** latestSyncOutcomePerChannel.
- **UI:** a status dot per channel.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** HIS-1010
- **Acceptance:**
  - [ ] Max id.
  - [ ] No error text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts uses MAX(id) per channel.
- **Arabic and RTL:** Dots have a text label.

### HIS-1013 The log is never pruned

- **Parent / sub-features:** parent HIS-1010, children HIS-1013.1 to HIS-1013.2
- **What it does:** States the growth rule.
- **Rules and edge cases:**
  1. No code deletes sync records.
  2. Each sync adds one row, so the table grows with use.
  3. The list read limits the view to 20, but not the storage.
  4. A retention rule is proposed.
  5. Deleting a subscription's rows is not in this file.
  6. A test documents that no delete exists.
- **Data:** records table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** HIS-1010
- **Acceptance:**
  - [ ] Grows.
  - [ ] Retention proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts has no delete for records.
- **Arabic and RTL:** None.

### HIS-1014 Log keeps conflict ids

- **Parent / sub-features:** parent HIS-1010, children HIS-1014.1 to HIS-1014.2
- **What it does:** States where conflicts are written.
- **Rules and edge cases:**
  1. The merge field holds the conflict count and the list of conflicting item ids.
  2. A conflict is therefore visible only through the record that reported it.
  3. The next sync reports it again only if the channel revision is newer.
  4. Pruning the log would lose the list (proposal: a conflict table).
  5. The items themselves carry the new base so nothing is re reported.
  6. A test asserts that merge JSON holds conflicts.
- **Data:** merge JSON.
- **API and events:** none.
- **UI:** a conflict list from the log.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** HIS-1010
- **Acceptance:**
  - [ ] In merge field.
  - [ ] Not re reported.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] repos/share-channels.ts stores the whole merge result.
- **Arabic and RTL:** Item ids are Latin.

### HIS-1015 Records and the sync backup

- **Parent / sub-features:** parent HIS-1010, children HIS-1015.1 to HIS-1015.2
- **What it does:** States that the log is local data.
- **Rules and edge cases:**
  1. The log is an ordinary local table.
  2. Whether a device backup carries it follows the backup's table list, which was not read here.
  3. A restored device may show no history for old syncs.
  4. The subscription row is needed to read a log by channel.
  5. A deleted subscription leaves its log rows unreachable from the dashboard.
  6. A test documents the unreachable rows.
- **Data:** local tables.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/share-channels.ts`
- **Dependencies:** HIS-1010
- **Acceptance:**
  - [ ] Local.
  - [ ] Backup not read.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the tables exist; backup handling was not read.
- **Arabic and RTL:** None.
