# 12.56 History of access requests and the directory

**Status:** reachable - `packages/core/src/collab-merge/session.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `accessRequests` (`packages/db/src/schema.ts:4562`) and its repo (`packages/db/src/repos/access-requests.ts`: `createAccessRequest` :35, `decideAccessRequest` :84, `expireAccessRequests` :103), the absence of any directory table in `schema.ts`, the sync lists (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`) and `backupAll` (`packages/db/src/backup.ts:213`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded and how COL-770 requests and COL-780 directory settings sync.

### HIS-620 Request record

- **Parent / sub-features:** parent HIS-000, children HIS-620.1 to HIS-620.2
- **What it does:** One record per access request.
- **Rules and edge cases:**
  1. A record holds requester, target, time, note, decision and decider.
  2. The note is visible to owners only.
  3. Records are kept 1 year (proposal).
  4. A requester sees their own request state.
  5. A removed owner's name stays as text (HIS-431).
  6. A test asserts note visibility.
- **Data:** request history rows.
- **API and events:** none.
- **UI:** a requests list for owners.
- **Repo placement:** `packages/core/src/history/access-requests.ts` (new).
- **Dependencies:** COL-770, HIS-431
- **Acceptance:**
  - [ ] Fields recorded.
  - [ ] Notes owner-only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The request record exists and holds every field rule 1 asks for. `accessRequests` (`packages/db/src/schema.ts:4562`) keeps `pageId`, `userId`, `level`, `note`, `state` (`open`, `approved`, `denied`, `expired`), `createdAt`, `decidedBy` and `decidedAt`; `createAccessRequest` (`packages/db/src/repos/access-requests.ts:35`) writes it and `decideAccessRequest` (`:84`) sets the decision only on a row that is still `open`. Missing: a visibility rule for `note` (it is a plain column, readable by anything that reads the row), a 1-year retention, and a name kept as text when an owner is removed - `decidedBy` is an id with no companion string.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-621 Syncing a request

- **Parent / sub-features:** parent HIS-620, children HIS-621.1 to HIS-621.2
- **What it does:** States merge.
- **Rules and edge cases:**
  1. A request is created online only; offline asks queue and send on sync.
  2. A queued ask checks caps at send.
  3. A decision wins over any later duplicate request.
  4. Two owners deciding at once: the earlier server time wins, the later sees the result.
  5. Decisions sync as events (HIS-171).
  6. A test asserts earlier server decision wins.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a queued mark.
- **Repo placement:** `packages/core/src/sync/access-requests.ts` (new).
- **Dependencies:** COL-770, HIS-171
- **Acceptance:**
  - [ ] Earlier decision wins.
  - [ ] Caps checked at send.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] There is no request sync path and no offline queue. `access_requests` appears in neither the append-only list nor the skip list (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`), so it merges as an ordinary mutable row by timestamp rather than as a decision event, and nothing persists an ask made offline: the only `outbox` in `packages/core` is the in-memory collaboration buffer (`packages/core/src/collab-merge/session.ts:34`). Rule 4's earlier-server-time rule therefore has no server clock to compare, because decisions are applied locally by `decideAccessRequest`.
- **Arabic and RTL:** None.

### HIS-622 Role change on approval

- **Parent / sub-features:** parent HIS-620, children HIS-622.1 to HIS-622.2
- **What it does:** States the link to membership history.
- **Rules and edge cases:**
  1. Approval writes a membership event with the request id (HIS-152).
  2. The role is the one chosen, not the requester's old role.
  3. Later role changes are separate events.
  4. Removing the member does not remove the request record.
  5. Export shows both records linked by request id.
  6. A test asserts the link by request id.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/approval-link.ts` (new).
- **Dependencies:** HIS-620, HIS-152
- **Acceptance:**
  - [ ] Event linked.
  - [ ] Record survives removal.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Approval changes the request row and nothing else. `decideAccessRequest` (`packages/db/src/repos/access-requests.ts:84`) sets `state`, `decidedBy` and `decidedAt` on that row; it writes no membership event, no role change and no link from a membership to the request id, so rules 1, 3 and 5 have no record to read and rule 4's "removing the member keeps the request" is trivially true only because nothing connects the two.
- **Arabic and RTL:** None.

### HIS-623 Hidden and visible history

- **Parent / sub-features:** parent HIS-620, children HIS-623.1 to HIS-623.2
- **What it does:** States directory setting history.
- **Rules and edge cases:**
  1. Hide and unhide are recorded with actor and time.
  2. Sort and filter choices are device-local and not recorded.
  3. Owners see the hide record in the settings record (HIS-220).
  4. A hide made offline applies on sync with last write wins.
  5. Restore of settings restores hidden flags (HIS-450).
  6. A test asserts that filter choices are not synced.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/directory.ts` (new).
- **Dependencies:** COL-782, HIS-220, HIS-450
- **Acceptance:**
  - [ ] Hide recorded.
  - [ ] Filters stay local.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] There is no directory and no hide record. `directory` appears nowhere in `packages/db/src/schema.ts`, so there is no table of directory settings and no column for a hidden flag belonging to one; the only `hidden` columns are `presenceBeats.hidden` (`:6336`, presence) and one unrelated row at `:922`. Hide and unhide therefore leave no actor and no time, and rule 5's restore of hidden flags has nothing to restore.
- **Arabic and RTL:** None.

### HIS-624 Backup and export

- **Parent / sub-features:** parent HIS-620, children HIS-624.1 to HIS-624.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A workspace backup carries request records without notes.
  2. A member export carries that member's own requests.
  3. Blocks are in the settings record only for owners.
  4. Exports state what was left out.
  5. Restore never recreates open requests; they are marked expired.
  6. A test asserts that open requests restore as expired.
- **Data:** none.
- **API and events:** restore path.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/restore/access-requests.ts` (new).
- **Dependencies:** HIS-620, HIS-050
- **Acceptance:**
  - [ ] No notes in backups.
  - [ ] Open requests restore as expired.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] A backup carries the request rows and their notes. `backupAll` (`packages/db/src/backup.ts:213`) exports every present table except the device-local set, so `access_requests` rows travel with `note` intact - the opposite of rule 1, which asks for records without notes - and nothing marks open requests as expired on restore, because `restoreAll` reinserts the rows as they were. The behaviour is recorded here as it is and not changed.
- **Restore default:** instance 3 in `appendix-restore-default.md`.
- **Arabic and RTL:** The note is Arabic-ready.

### HIS-625 Aging

- **Parent / sub-features:** parent HIS-620, children HIS-625.1 to HIS-625.2
- **What it does:** States cleanup.
- **Rules and edge cases:**
  1. Expired requests leave the open list at once and keep their record.
  2. Records past 1 year are removed on sync.
  3. Blocks never expire by age, only by owner action.
  4. Cleanup counts appear in the sync summary (HIS-535).
  5. Cleanup never changes memberships.
  6. A test asserts that memberships are untouched.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/request-cleanup.ts` (new).
- **Dependencies:** HIS-620, HIS-535
- **Acceptance:**
  - [ ] Records age out.
  - [ ] Memberships safe.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Expiry exists; age-based removal does not. `expireAccessRequests` (`packages/db/src/repos/access-requests.ts:103`) moves open requests past their TTL to `expired` and returns the ids to notify, so rule 1 holds and the record survives. Nothing deletes an old request row, so rule 2's 1-year removal has no code, and no cleanup count reaches the sync surface (`syncStatus`, `packages/db/src/schema.ts:4983`).
- **Arabic and RTL:** None.
