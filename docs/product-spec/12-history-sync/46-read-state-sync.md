# 12.46 Sync of read and unread state

**Status:** reachable - `apps/web/src/server/handlers/notifications/log/route.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `notificationLog` (`packages/db/src/schema.ts:1713`: channel, title, body, actionUrl, decision, createdAt, and no read column), `groupReadPositions` (`:6321`: guildId, reader, lastReadMessageId, lastReadAt), the notification log route (`apps/web/src/server/handlers/notifications/log/route.ts`, which says in its header that the ledger is append-only with no update or delete path, and pages with `queryLimit(url.searchParams, 50, 200)`), `packages/db/src/sync.ts` (merge rules), COL-029 (comment inbox and filters), COL-093 (notification log retention and paging), HIS-451 (two devices change the same setting). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member reads a thread on a phone and expects the laptop to show it as read. Read state is small but touches the inbox, badges and catch-up. These entries state how it syncs.

### HIS-520 What read state is

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-520.1 to HIS-520.3
- **What it does:** Defines read state per member and per item.
- **Rules and edge cases:**
  1. Read state is a marker per member, per thread or notification, holding the latest read position and time.
  2. It is personal and never shown to other members.
  3. Opening an item marks it read up to its newest visible entry.
  4. New entries after that position mark the item unread again.
  5. Marking unread by hand sets the position to just before the newest entry.
  6. A test asserts the position rule and the unread-again rule.
- **Data:** read marker rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `PUT /api/read-state`; no new event.
- **UI:** unread dots and a mark-unread action.
- **Repo placement:** `packages/core/src/read-state/model.ts` (new).
- **Dependencies:** COL-029, COL-093.
- **Acceptance:**
  - [ ] Markers hold position and time.
  - [ ] Markers are private.
  - [ ] New entries reset to unread.
  - [ ] Mark-unread works.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [~] A notification log exists with paging and no read state, and one read position exists elsewhere. `notificationLog` (`packages/db/src/schema.ts:1713`) stores channel, title, body, actionUrl, decision and createdAt, and its route (`apps/web/src/server/handlers/notifications/log/route.ts`) states that the ledger is append-only with no update or delete path, so nothing in it can be marked read. A read position does exist for group chat: `groupReadPositions` (`:6321`) holds `guildId`, `reader`, `lastReadMessageId` and `lastReadAt`, which the schema comment describes as what the unread count comes from.
- **Arabic and RTL:** Unread dots sit on the start side.

### HIS-521 Two devices read the same thread

- **Parent / sub-features:** parent HIS-520, children HIS-521.1 to HIS-521.2
- **What it does:** States the merge of read positions.
- **Rules and edge cases:**
  1. The merged position is the later of the two positions, never earlier.
  2. A manual mark-unread wins over a read position older than it (HIS-451).
  3. A position pointing at an entry that was deleted snaps to the nearest earlier entry.
  4. Merging never changes the count of entries, only which are unread.
  5. Timestamps closer than 5 seconds use the later position.
  6. A test asserts the later-position rule and the unread override.
- **Data:** none.
- **API and events:** sync path; no new event.
- **UI:** none.
- **Repo placement:** `packages/db/src/read-state-merge.ts` (new).
- **Dependencies:** HIS-520, HIS-451.
- **Acceptance:**
  - [ ] The later position wins.
  - [ ] A newer manual unread wins.
  - [ ] Deleted entries snap earlier.
  - [ ] Counts are unchanged.
- **Test plan:** unit tests per rule; a two-device test.
- **Sources:** none external; the 5-second window is our proposal.
- **Baseline:** [ ] No merge rule exists for read state: `packages/db/src/sync.ts` never names `group_read_positions` (grep for `group_read_positions|groupReadPositions` in that file returns nothing, control: the same file names `user_settings` at :896), so a read position does not travel through `mergeBackup` at all.
- **Arabic and RTL:** None.

### HIS-522 Read state offline

- **Parent / sub-features:** parent HIS-520, children HIS-522.1 to HIS-522.2
- **What it does:** States how reads made offline reach the account.
- **Rules and edge cases:**
  1. Reads offline apply locally and queue as one entry per item (HIS-455 pattern).
  2. Read state drains after settings and before content, so badges settle fast.
  3. An item deleted while offline drops its marker and counts it.
  4. Badge counts show the local value until the drain finishes, and a note says it is pending.
  5. A signed-out device keeps read state locally and offers the HIS-452 choice.
  6. A test asserts one entry per item and the pending note.
- **Data:** none.
- **API and events:** queue drain; no new event.
- **UI:** a pending note on the badge.
- **Repo placement:** `packages/core/src/read-state/offline.ts` (new).
- **Dependencies:** HIS-520, HIS-455, HIS-452.
- **Acceptance:**
  - [ ] One entry per item.
  - [ ] Read state drains after settings.
  - [ ] Deleted items drop and count.
  - [ ] Pending badges say so.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] Read state is not queued, and there is nothing to queue it into: no outbox or queue module exists under `packages/db/src`, and the only read position in the tree (`groupReadPositions`, `packages/db/src/schema.ts:6321`) is written locally.
- **Arabic and RTL:** The pending note is Arabic-ready.

### HIS-523 Marking everything read

- **Parent / sub-features:** parent HIS-520, children HIS-523.1 to HIS-523.2
- **What it does:** States what a bulk mark-read does.
- **Rules and edge cases:**
  1. Mark all read sets positions to the newest entry as of the tap time.
  2. Entries that arrive after the tap stay unread.
  3. The action is scoped to the current filter and workspace, not the whole account, unless chosen.
  4. It can be undone for 10 seconds (proposal).
  5. It never deletes notifications.
  6. A test asserts the tap-time cutoff and the scope.
- **Data:** none.
- **API and events:** `POST /api/read-state/bulk`; no new event.
- **UI:** a mark-all action with an undo toast.
- **Repo placement:** `packages/core/src/read-state/bulk.ts` (new).
- **Dependencies:** HIS-520, COL-029.
- **Acceptance:**
  - [ ] Later entries stay unread.
  - [ ] Scope follows the filter.
  - [ ] Undo lasts 10 seconds.
  - [ ] Nothing is deleted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 10-second undo is our proposal.
- **Baseline:** [ ] No bulk read exists: a grep for `markAllRead|markAllAsRead|markRead|setReadPosition` function declarations over `packages/db/src` returns nothing (control: the same shape finds `listNotificationLog`), and the notification ledger's own rule forbids updating a row, so "mark everything read" has no path even in principle.
- **Arabic and RTL:** The toast is Arabic-ready.

### HIS-524 Read state after access changes

- **Parent / sub-features:** parent HIS-520, children HIS-524.1 to HIS-524.2
- **What it does:** States what happens to markers when access changes.
- **Rules and edge cases:**
  1. Losing access keeps the marker but hides the item and its unread count.
  2. Regaining access resumes from the kept position.
  3. Leaving a workspace removes its markers after 30 days (proposal).
  4. A removed marker means all entries show as read on rejoin, to avoid a flood.
  5. Account deletion deletes all markers (HIS-430).
  6. A test asserts the hidden count and the no-flood rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/read-state/access.ts` (new).
- **Dependencies:** HIS-520, HIS-430.
- **Acceptance:**
  - [ ] Lost access hides counts.
  - [ ] Regained access resumes.
  - [ ] Markers clear after 30 days.
  - [ ] Rejoining shows no flood.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 30-day clear is our proposal.
- **Baseline:** [ ] No marker lifecycle exists: `groupReadPositions` (`packages/db/src/schema.ts:6321`) has no expiry column and no cleanup function, and nothing deletes a position when a member leaves a group.
- **Arabic and RTL:** None.

### HIS-525 Read state in backup and export

- **Parent / sub-features:** parent HIS-520, children HIS-525.1 to HIS-525.2
- **What it does:** States where read state travels.
- **Rules and edge cases:**
  1. An account backup includes read markers (HIS-050).
  2. A cross-account restore drops them (HIS-442).
  3. A workspace bundle never includes them (COL-440).
  4. An own-contributions export never includes them (HIS-290).
  5. Restoring into the same account keeps them and clamps positions to entries that still exist.
  6. A test asserts the drop on cross-account restore and the clamp.
- **Data:** none.
- **API and events:** backup and restore paths; no new event.
- **UI:** none.
- **Repo placement:** `packages/core/src/read-state/portability.ts` (new).
- **Dependencies:** HIS-520, HIS-050, HIS-442, COL-440, HIS-290.
- **Acceptance:**
  - [ ] Backups include markers.
  - [ ] Cross-account restores drop them.
  - [ ] Bundles and contributions exports exclude them.
  - [ ] Same-account restores clamp positions.
- **Test plan:** unit tests per path.
- **Sources:** none external.
- **Baseline:** [~] Read state is stored for one surface and travels nowhere. `groupReadPositions` (`packages/db/src/schema.ts:6321`) keeps the position, and `packages/db/src/sync.ts` does not name the table, so neither a backup restore nor a merge carries it; the notification log (`:1713`) has no read state to carry in the first place.
- **Arabic and RTL:** None.
