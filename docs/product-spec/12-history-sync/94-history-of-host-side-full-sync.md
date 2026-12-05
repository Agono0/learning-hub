# 12.94 History of host side full sync

Repo facts checked at commit 37105ab by reading syncAllSubscriptions in packages/db/src/share-channel-sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-1000 Sync all runs one channel at a time

- **Parent / sub-features:** parent HIS-123, children HIS-1000.1 to HIS-1000.2
- **What it does:** States the order of the host side full pass.
- **Rules and edge cases:**
  1. syncAllSubscriptions loops through the rows in order.
  2. Each channel waits for the one before it.
  3. This differs from the core coordinator, which runs 3 at a time.
  4. A slow host delays the channels after it.
  5. The summary is built from the records at the end.
  6. A test asserts the order of the records.
- **Data:** SyncRecord list.
- **API and events:** syncAllSubscriptions.
- **UI:** a progress count.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] In order.
  - [ ] One at a time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts loops with await.
- **Arabic and RTL:** Counts follow the locale.

### HIS-1001 Local only channels in a full pass

- **Parent / sub-features:** parent HIS-1000, children HIS-1001.1 to HIS-1001.2
- **What it does:** States how channels with no host appear.
- **Rules and edge cases:**
  1. A row with no host address makes a failed record.
  2. The comment calls it a skipped failure, but the outcome is failed.
  3. It is counted in failed.
  4. The member sees a failure for a channel that is local by design.
  5. A skipped outcome is proposed.
  6. A test asserts the count.
- **Data:** SyncRecord.
- **API and events:** summary failed count.
- **UI:** a local only label instead of an error.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Counted failed.
  - [ ] Skipped proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] share-channel-sync.ts records failed; no skipped outcome exists.
- **Arabic and RTL:** Label is translated.

### HIS-1002 Summary counts

- **Parent / sub-features:** parent HIS-1000, children HIS-1002.1 to HIS-1002.2
- **What it does:** States how the summary adds up.
- **Rules and edge cases:**
  1. checked is the number of records.
  2. updated, alreadyCurrent and failed count the three outcomes.
  3. The three add up to checked.
  4. at is the time the pass ended.
  5. The summary holds every record.
  6. A test asserts the sum.
- **Data:** summary object.
- **API and events:** none.
- **UI:** a summary line.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Sums match.
  - [ ] At end time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts builds the summary this way.
- **Arabic and RTL:** Counts follow the locale.

### HIS-1003 Time of a record

- **Parent / sub-features:** parent HIS-1000, children HIS-1003.1 to HIS-1003.2
- **What it does:** States which clock stamps a record.
- **Rules and edge cases:**
  1. Each channel's record is stamped when its sync starts.
  2. The summary is stamped after the last channel.
  3. The helper uses the system clock with no override.
  4. The failure record uses the same stamp as its channel.
  5. Stamps are ISO text.
  6. A test asserts that the summary time is not earlier than any record.
- **Data:** at fields.
- **API and events:** none.
- **UI:** a last synced time.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Start stamp.
  - [ ] No override.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts uses new Date().toISOString().
- **Arabic and RTL:** Times follow the locale.

### HIS-1004 Failure keeps the local version

- **Parent / sub-features:** parent HIS-1000, children HIS-1004.1 to HIS-1004.2
- **What it does:** States what a failure record holds.
- **Rules and edge cases:**
  1. The record's two versions both equal the local version, or 0 when there is no subscription.
  2. The code and text come from the error.
  3. No local items change.
  4. The store keeps the record in the sync log.
  5. The log is the only trace a member can read.
  6. A test asserts that versions stay.
- **Data:** sync log.
- **API and events:** none.
- **UI:** a failure row in the log.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Versions equal.
  - [ ] Logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts failureRecord does this.
- **Arabic and RTL:** Rows keep their own direction.

### HIS-1005 Already current in the helper

- **Parent / sub-features:** parent HIS-1000, children HIS-1005.1 to HIS-1005.2
- **What it does:** States the no change path.
- **Rules and edge cases:**
  1. A null manifest gives an already-current record.
  2. The helper does not move lastSyncAt in this path (the coordinator does in its own).
  3. The helper's null comes from a 304, which the helper does not request.
  4. So this path is rare today.
  5. A conditional request is proposed to save bandwidth.
  6. A test documents that the helper sends no if-none-match.
- **Data:** SyncRecord.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/share-channel-sync.ts`
- **Dependencies:** HIS-1000
- **Acceptance:**
  - [ ] Rare path.
  - [ ] Conditional proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] share-channel-sync.ts handles null; fetchManifest is called with no options.
- **Arabic and RTL:** None.
