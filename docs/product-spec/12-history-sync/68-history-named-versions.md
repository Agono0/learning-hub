# 12.68 History named versions

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Members label states of a page so they can return to them.

### HIS-740 Named version

- **Parent / sub-features:** parent HIS-001, children HIS-740.1 to HIS-740.2
- **What it does:** A member gives the current state of a page a name to find later.
- **Rules and edge cases:**
  1. A name is 1 to 80 characters.
  2. Names need not be unique; the time disambiguates.
  3. A named version points to a snapshot and never copies content twice.
  4. At most 100 named versions per page (proposal).
  5. Naming works on read-only pages for owners only.
  6. A test asserts the 80 character cap.
- **Data:** named version rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `POST /api/pages/:id/versions`.
- **UI:** a name field in history.
- **Repo placement:** `packages/core/src/history/named.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Name saved.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No named version exists; packages/db/src/sync.ts keeps only sha: blobs.
- **Arabic and RTL:** Names keep their direction.

### HIS-741 Named versions survive pruning

- **Parent / sub-features:** parent HIS-740, children HIS-741.1 to HIS-741.2
- **What it does:** States retention for named versions.
- **Rules and edge cases:**
  1. Pruning never removes a snapshot a named version points to.
  2. Unnamed snapshots prune on the normal schedule.
  3. Deleting a name makes its snapshot prunable again.
  4. Storage used by named snapshots is shown to the owner.
  5. A page over its storage limit blocks new names, not edits.
  6. A test asserts that pruning skips named snapshots.
- **Data:** none.
- **API and events:** none.
- **UI:** a storage note.
- **Repo placement:** `packages/core/src/history/named-retention.ts` (new)
- **Dependencies:** HIS-740
- **Acceptance:**
  - [ ] Pruning skips.
  - [ ] Block message shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pruning rule for names exists.
- **Arabic and RTL:** Sizes use locale digits.

### HIS-742 Restore a named version

- **Parent / sub-features:** parent HIS-740, children HIS-742.1 to HIS-742.2
- **What it does:** Brings a page back to a named state.
- **Rules and edge cases:**
  1. Restore writes a new version; the old head is kept.
  2. The restored version keeps the name as a note.
  3. A page being edited live shows a warning before restore.
  4. Restore needs the editor role.
  5. Restore on a page with open stickies keeps them.
  6. A test asserts that the old head is kept.
- **Data:** none.
- **API and events:** `POST /api/versions/:id/restore`.
- **UI:** a restore action with warning.
- **Repo placement:** `packages/core/src/history/named-restore.ts` (new)
- **Dependencies:** HIS-740
- **Acceptance:**
  - [ ] Old head kept.
  - [ ] Warning shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No restore of named versions exists.
- **Arabic and RTL:** None.

### HIS-743 Compare a named version

- **Parent / sub-features:** parent HIS-740, children HIS-743.1 to HIS-743.2
- **What it does:** Shows the difference between a name and now.
- **Rules and edge cases:**
  1. Compare lists added, removed and changed blocks.
  2. It shows at most 500 changed blocks, then a count.
  3. Compare is read only.
  4. Text changes show word level marks.
  5. Compare works between two named versions too.
  6. A test asserts the 500 block cap.
- **Data:** none.
- **API and events:** `GET /api/versions/:id/compare`.
- **UI:** a side by side view.
- **Repo placement:** `packages/core/src/history/named-compare.ts` (new)
- **Dependencies:** HIS-740
- **Acceptance:**
  - [ ] Lists correct.
  - [ ] Cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No compare exists.
- **Arabic and RTL:** Side by side order flips in RTL.

### HIS-744 Named version sync

- **Parent / sub-features:** parent HIS-740, children HIS-744.1 to HIS-744.2
- **What it does:** States how names move between devices.
- **Rules and edge cases:**
  1. Names sync as small rows; snapshots sync on demand.
  2. A name whose snapshot is missing shows a download action.
  3. Two devices naming the same state keep both names.
  4. A rename merges last writer wins.
  5. Offline names queue and send on reconnect.
  6. A test asserts that both names are kept.
- **Data:** none.
- **API and events:** name ops in the sync batch.
- **UI:** a download action.
- **Repo placement:** `packages/core/src/history/named-sync.ts` (new)
- **Dependencies:** HIS-740
- **Acceptance:**
  - [ ] Both names kept.
  - [ ] On demand fetch works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No name sync exists.
- **Arabic and RTL:** None.

### HIS-745 Named version permissions and log

- **Parent / sub-features:** parent HIS-740, children HIS-745.1 to HIS-745.2
- **What it does:** Says who can name, rename and delete.
- **Rules and edge cases:**
  1. Editors can name; owners can delete names.
  2. A rename keeps the previous name in the log.
  3. Every name, rename and delete is logged with actor and time.
  4. The log is read only and kept 365 days (proposal).
  5. Young members cannot name versions.
  6. A test asserts that young members are refused.
- **Data:** log rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** error code `version_forbidden`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/history/named-policy.ts` (new)
- **Dependencies:** HIS-740
- **Acceptance:**
  - [ ] Roles enforced.
  - [ ] Log written.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No version permissions exist.
- **Arabic and RTL:** Dates use the locale calendar.
