# 12.62 History of member data requests and young mode

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` and HIS-430 to HIS-435. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded about COL-890 requests and COL-900 mode changes.

### HIS-680 Request record

- **Parent / sub-features:** parent HIS-000, children HIS-680.1 to HIS-680.2
- **What it does:** States the record of a data request.
- **Rules and edge cases:**
  1. A record holds member, workspace, time, status and file expiry, not file contents.
  2. The member sees their own records.
  3. Owners see counts only.
  4. Records are kept 1 year (proposal).
  5. The file itself is deleted at expiry and the record shows expired.
  6. A test asserts that contents are not in the record.
- **Data:** request history rows.
- **API and events:** none.
- **UI:** a list in the member's profile.
- **Repo placement:** `packages/core/src/history/my-data.ts` (new).
- **Dependencies:** COL-890
- **Acceptance:**
  - [ ] Metadata only.
  - [ ] File expires.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No request record exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-681 Making the file consistent

- **Parent / sub-features:** parent HIS-680, children HIS-681.1 to HIS-681.2
- **What it does:** States how the file is built against live edits.
- **Rules and edge cases:**
  1. The file is built from a snapshot taken at request time.
  2. Changes after that time are not in the file.
  3. The file states the snapshot time.
  4. A page deleted after the snapshot still appears in the file.
  5. Sync in progress does not change the snapshot.
  6. A test asserts the snapshot time is stated.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/mydata/snapshot.ts` (new).
- **Dependencies:** COL-890, HIS-050
- **Acceptance:**
  - [ ] Snapshot at request.
  - [ ] Time stated.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No request snapshot exists.
- **Arabic and RTL:** Times use Western digits.

### HIS-682 Removal record

- **Parent / sub-features:** parent HIS-680, children HIS-682.1 to HIS-682.2
- **What it does:** States what is kept of a removal.
- **Rules and edge cases:**
  1. A record keeps time, workspace and counts of items kept and deleted.
  2. No names or content are in the record.
  3. The record is kept 1 year (proposal).
  4. Owners see counts only.
  5. The record links to the account deletion record if one exists (HIS-430).
  6. A test asserts that no names are stored.
- **Data:** removal history rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/removal.ts` (new).
- **Dependencies:** COL-893, HIS-430
- **Acceptance:**
  - [ ] Counts only.
  - [ ] Linked to deletion.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No removal record exists.
- **Arabic and RTL:** None.

### HIS-683 Name policy in history

- **Parent / sub-features:** parent HIS-680, children HIS-683.1 to HIS-683.2
- **What it does:** States how anonymize applies to history.
- **Rules and edge cases:**
  1. Anonymize replaces the name in content and in history rows at the time the member leaves.
  2. Rows written before are rewritten once, with the neutral label.
  3. The rewrite is recorded as one event.
  4. Backups taken before keep the old name until they age out (HIS-050).
  5. The summary tells owners about old backups.
  6. A test asserts the one-time rewrite.
- **Data:** none.
- **API and events:** none.
- **UI:** a summary note.
- **Repo placement:** `packages/core/src/history/anonymize.ts` (new).
- **Dependencies:** COL-894, HIS-050
- **Acceptance:**
  - [ ] One-time rewrite.
  - [ ] Old backups noted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No anonymize rule exists.
- **Arabic and RTL:** The label is Arabic-ready.

### HIS-684 Young mode history

- **Parent / sub-features:** parent HIS-680, children HIS-684.1 to HIS-684.2
- **What it does:** States the record of mode changes.
- **Rules and edge cases:**
  1. On, off and defaults changes are recorded with actor and time.
  2. Owners see the record.
  3. Members see the current state only.
  4. Kept 1 year (proposal).
  5. The record shows which defaults changed, as names.
  6. A test asserts that members see the current state only.
- **Data:** mode history rows.
- **API and events:** none.
- **UI:** a history list for owners.
- **Repo placement:** `packages/core/src/history/young-mode.ts` (new).
- **Dependencies:** COL-900, HIS-220
- **Acceptance:**
  - [ ] Events recorded.
  - [ ] Members see state.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No mode history exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-685 Sync of mode and requests

- **Parent / sub-features:** parent HIS-680, children HIS-685.1 to HIS-685.2
- **What it does:** States device behavior.
- **Rules and edge cases:**
  1. The mode syncs as a workspace setting with latest time winning.
  2. A device offline keeps the old defaults until sync and the server refuses what the mode forbids.
  3. A request made offline queues and sends on sync.
  4. A queued request for a workspace the member left is dropped and counted.
  5. Notices of file readiness arrive on all devices once.
  6. A test asserts that the server refuses forbidden actions.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/mode-and-requests.ts` (new).
- **Dependencies:** COL-900, HIS-034
- **Acceptance:**
  - [ ] Server enforces the mode.
  - [ ] Queued requests handled.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sync rule exists.
- **Arabic and RTL:** None.
