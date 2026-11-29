# 12.56 History of access requests and the directory

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States what is recorded and how COL-770 requests and COL-780 directory settings sync.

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
- **Baseline:** [ ] No request record exists.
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
- **Baseline:** [ ] No request sync exists.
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
- **Baseline:** [ ] No approval link exists.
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
- **Baseline:** [ ] No directory history exists.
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
- **Baseline:** [ ] No request backup rule exists.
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
- **Baseline:** [ ] No cleanup exists.
- **Arabic and RTL:** None.
