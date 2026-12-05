# 12.08 History on shared content

**Status:** reachable - `packages/db/src/schema.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`notes` with `updatedAt` and no version table, `noteBullets` with `position`, `noteLinks`), `packages/db/src/sync.ts` (whole-snapshot `mergeBackup`) and `packages/core/src/collaborative/` (a CSCL turn engine with `TransactiveAct`, `CollaborativeRole` and question stems, not an editor transport). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

History today is a local matter: a note row has `updatedAt`, snapshots are described in HIS-020 to HIS-028, and sync merges whole snapshots. Once two people edit one page, every history question gains a second person: whose edit is this, what may I see of it, and what happens when I restore a version they have moved past. These entries answer those, and they assume the merge model from COL-001 is decided.

### HIS-140 A remote edit enters history with an author

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-140.1 to HIS-140.3
- **What it does:** States that an edit made by another member becomes an ordinary history entry on the local copy, with an author, so a page's history reads the same on every device.
- **Rules and edge cases:**
  1. Every applied remote operation produces one history entry with the operation id, the author handle, the time and the affected block or field.
  2. The entry's author is the member's display name as shown on the page at the time of the edit, stored with the entry so a later name change does not rewrite history.
  3. A batch of operations from one member within 5 seconds (proposal) becomes one entry, so a paste does not produce 40 rows.
  4. A remote entry is visually distinct from a local one, but only by the author label. There is no separate list, because one page has one history.
  5. A remote operation that arrives out of order still gets its own entry keyed by operation id, and the entry list is ordered by the server sequence, not arrival time.
  6. An operation that cannot be applied (permission changed, block gone) is recorded as a rejected entry with a reason, so the record explains a missing change rather than hiding it.
  7. History entries are never attributed to the local learner for a remote edit, even when the merge was applied on their device.
  8. The entry stores no author device id, IP or key fingerprint.
  9. A member who later loses access keeps their past entries visible to those who can still read the page, because history is part of the page.
  10. An entry from a member whose account was deleted shows the stored display name and no profile link.
- **Data:** `page_history` (id, page_id, seq, op_id, author_handle, author_display, at, kind, block_id, before_hash, after_hash, rejected_reason).
- **API and events:** applied inside the operation apply path in `packages/core/src/collaborative/` (new transport module) and `packages/db/src/sync.ts` for snapshot merges.
- **UI:** history list with author chips; rejected entries shown with a muted style and a reason.
- **Repo placement:** `packages/db/src/schema.ts` (new table), `packages/core/src/collaborative/` (new module marked `new`), history view in `apps/web/src/`.
- **Dependencies:** COL-001, COL-005, HIS-020, HIS-023.
- **Acceptance:**
  - [ ] A remote edit appears with the remote author on both devices.
  - [ ] A 40 operation paste becomes one entry.
  - [ ] A rejected operation produces a rejected entry with a reason.
  - [ ] A deleted member's entries keep their stored display name.
- **Test plan:** integration test with two local databases and a relay; unit test for the batch window.
- **Sources:** none external.
- **Baseline:** [~] `notes.updatedAt` and `noteBullets.position` exist, so a change time is known but not who or what. [ ] No history table, no author, no operation ids.
- **Arabic and RTL:** Author names follow `dir="auto"` inside the chip; entry times are localized relative strings and the list order is chronological, not visual.

### HIS-141 Ordering remote operations against local ones

- **Parent / sub-features:** parent HIS-140, children HIS-141.1 to HIS-141.3
- **What it does:** Fixes what "before" means when two members edit at once, so the history order is one order everywhere rather than each device's arrival order.
- **Rules and edge cases:**
  1. The page has a single server sequence. Every operation gets a sequence number from the page's owner node, and history orders by it.
  2. A local operation shows immediately with a pending marker and receives its sequence when acknowledged; the marker clears on ack and the entry may move in the list.
  3. A pending entry that is later rejected keeps its place in time but is marked rejected, so the learner's own view does not silently reorder their own action out of existence.
  4. Two operations with the same sequence cannot happen; a duplicate sequence is refused as `seq-collision` and logged, because it means two owners.
  5. Clock time is display only. A device with a wrong clock cannot reorder history.
  6. Offline operations keep their local creation time for display and receive sequence numbers on reconnect in the order they were made on that device.
  7. Ordering across devices is the sequence, so a device that was offline for a day shows its operations after the ones made while it was away, and the entry states the original local time.
  8. A snapshot merge from `mergeBackup` has no sequence; it is recorded as one entry at the sequence current when it applied, with kind `snapshot-merge`.
  9. The history list is stable while a learner reads it: new entries appear at the top with a "new edits" pill rather than shifting the list under a scroll.
  10. Compaction (HIS-142) never renumbers surviving entries.
- **Data:** `page_history.seq`, `pending` and `rejected` states; page sequence counter.
- **API and events:** ack carries the assigned sequence; errors `seq-collision`.
- **UI:** pending marker on the learner's own newest entries; a "new edits" pill at the top of an open history list.
- **Repo placement:** `packages/core/src/collaborative/` (new sequencing module), `packages/db/src/schema.ts`.
- **Dependencies:** HIS-140, COL-005, HIS-035 (clock skew).
- **Acceptance:**
  - [ ] Two devices show the same order for the same set of operations.
  - [ ] A wrong device clock does not change order.
  - [ ] A duplicate sequence is refused and logged.
  - [ ] The list does not shift under an open reader.
- **Test plan:** two-device integration test with interleaved edits; a fake-clock test; a scroll-stability UI test.
- **Sources:** none external.
- **Baseline:** [ ] No sequence and no operation ordering exist. Sync merges snapshots.
- **Arabic and RTL:** The pending marker is an icon plus a localized word; sequence numbers are never shown to learners, so they cannot appear in a mirrored layout.

### HIS-142 Compaction of the operation history

- **Parent / sub-features:** parent HIS-140, children HIS-142.1 to HIS-142.3
- **What it does:** States how a long history stays readable and bounded without losing the ability to restore an older version.
- **Rules and edge cases:**
  1. Operations older than 90 days (proposal) are compacted into daily summary entries: one entry per page per day per author with the count and the blocks touched.
  2. Snapshots are independent of the operation log: a version snapshot per HIS-020 keeps restore possible after compaction, so compaction never removes the ability to restore.
  3. A compacted day shows the summary entry and, on expand, the individual entries that still exist; the summary states how many were folded.
  4. Compaction never touches the newest 7 days (proposal), so a recent dispute is answerable in detail.
  5. Compaction runs on the local database, per device, and does not require the network.
  6. A compacted entry keeps the author and the date, so "who edited this page on the 3rd" still has an answer.
  7. History rows are capped at 20 000 per page (proposal); beyond that the oldest days compact first, then the oldest entries are dropped with a count kept in a page-level field.
  8. A snapshot restore entry is never compacted away, because it explains a large change.
  9. Compaction is idempotent: running it twice on the same day produces one summary.
  10. The page's own history retention setting may shorten the window; it may not extend it beyond the cap.
- **Data:** `page_history` summary rows with `kind: 'day-summary'` and `folded_count`; `pages.history_dropped_count`.
- **API and events:** local compaction job; event `history.compacted`.
- **UI:** summary rows with an expand control; the dropped count appears in the history footer.
- **Repo placement:** compaction in `packages/core/src/` (new), `packages/db/src/schema.ts` (columns).
- **Dependencies:** HIS-140, HIS-141, HIS-020, HIS-022.
- **Acceptance:**
  - [ ] A 100 day old page compacts to one summary per author per day.
  - [ ] Snapshot restore still works after compaction.
  - [ ] Double compaction of a day yields one summary.
  - [ ] The cap prunes oldest days first and records the count.
- **Test plan:** unit tests with a fixture of 30 000 rows and a fake clock; a restore-after-compaction integration test.
- **Sources:** none external. The 90 day, 7 day and 20 000 row numbers are proposals.
- **Baseline:** [ ] No operation history exists, so nothing compacts.
- **Arabic and RTL:** Summary lines use locale digits and localized date formats; the expand control sits at the inline-end.

### HIS-143 What a member may see of another member's history

- **Parent / sub-features:** parent HIS-140, children HIS-143.1 to HIS-143.3
- **What it does:** States the visibility rule for history on a shared page, because a history that shows a draft or a private note would leak what the page itself hides.
- **Rules and edge cases:**
  1. A member sees history entries for content they can read. An entry for a block they cannot read is shown as "an edit to a hidden block" with author and time, not with a diff.
  2. A private note is never in page history, because it is not page content. Its edits appear only to its owner.
  3. A comment's edit history follows the comment's visibility, which may be narrower than the page.
  4. A guest sees history entries only for the blocks in the shared scope, with the same hidden-block rule.
  5. Restoring a version is a page-level action that requires edit permission on the page, not merely read.
  6. A member cannot delete another member's history entry. Only the page owner can request history deletion, which is a page-level action recorded as an entry itself.
  7. A diff for a hidden block is never sent to a client that cannot read the block, because the client would hold the content anyway.
  8. A member's own rejected operations are visible to them and to nobody else.
  9. Author display names are shown, but nothing else about the member: no role history, no device, no email.
  10. When a member is removed, their entries stay and their profile link stops resolving to a live profile.
- **Data:** no new table. The permission check filters entries at read time.
- **API and events:** history read route with a permission filter; a hidden-block marker in the response.
- **UI:** hidden-block entries rendered as a single line without a diff expand.
- **Repo placement:** history route in `apps/web/src/server/handlers/`, filter in the permissions module.
- **Dependencies:** HIS-140, COL-025, COL-032, PGS-021.
- **Acceptance:**
  - [ ] A diff for an unreadable block is absent from the response body, not merely hidden in the UI.
  - [ ] A private note never appears in a shared history read.
  - [ ] A guest sees only shared-scope entries.
  - [ ] A rejected operation is visible only to its author.
- **Test plan:** route tests per role with a fixture page containing a hidden block and a private note; a body assertion for absence.
- **Sources:** none external.
- **Baseline:** [ ] No shared history read exists.
- **Arabic and RTL:** The hidden-block line is localized and uses no placeholder that could look like a name; author names follow `dir="auto"`.

### HIS-144 Restoring a version of a shared page

- **Parent / sub-features:** parent HIS-140, children HIS-144.1 to HIS-144.3
- **What it does:** States what restore means when others have edited since the version being restored, and how their work is treated.
- **Rules and edge cases:**
  1. Restore never rewrites history. It applies a new operation that sets content to the chosen version, and that operation appears as the newest entry with the restoring member as author.
  2. A restore requires edit permission and a confirmation that names what will be reverted: the count of entries since that version and the number of members who edited.
  3. Another member's changes since the chosen version are not deleted from history and are recoverable by restoring forward to their entries.
  4. A member editing right now sees the restore applied as a normal remote change, with a notice that the page was restored to a version and by whom.
  5. A restore that would overwrite an unacknowledged local edit is refused until that edit is acknowledged or discarded, so nobody loses an in-flight keystroke.
  6. Restoring a version older than the compaction window is allowed when a snapshot exists, and the confirmation states that individual entries for that day were folded.
  7. A restore of a page whose merge model requires a server sequence takes a new sequence like any operation.
  8. Restore of a single block is the same mechanism applied to that block's content, recorded as a block-level entry.
  9. A restore can itself be undone by the ordinary undo of an operation, and undo of a restore restores the state before it.
  10. A restore never touches permissions, comments, tasks or attachments, only the content the version held.
- **Data:** `page_history` entry with `kind: 'restore'` and `restored_from_version`; version snapshots from HIS-020.
- **API and events:** `POST /api/pages/:id/restore`; events `page.restored`, `block.restored`.
- **UI:** restore action in the version compare view with the confirmation naming the counts; a notice banner for other members.
- **Repo placement:** restore in `packages/core/src/` history module, route in `apps/web/src/server/handlers/`, compare view in `apps/web/src/`.
- **Dependencies:** HIS-021, HIS-026, HIS-140, COL-001.
- **Acceptance:**
  - [ ] Restore adds an entry rather than deleting entries.
  - [ ] Restore with an unacknowledged local edit is refused with a clear message.
  - [ ] Restoring forward recovers a member's overwritten work.
  - [ ] Restore does not change comments or permissions.
- **Test plan:** integration test with two members and one restore; a refusal test with a pending edit; a forward-restore test.
- **Sources:** none external.
- **Baseline:** [~] Local restore semantics are described in HIS-026. [ ] No shared restore, no refusal on pending edits, no notice to other members.
- **Arabic and RTL:** The confirmation sentence names counts with locale digits and member names with `dir="auto"`; the notice banner is one localized line.

### HIS-145 Offline edits from two members arriving later

- **Parent / sub-features:** parent HIS-140, children HIS-145.1 to HIS-145.3
- **What it does:** States what history shows when two members edit the same page offline and both arrive, so the record explains the result rather than just presenting it.
- **Rules and edge cases:**
  1. Each offline operation carries the device's local time and its local order; on arrival it takes the page sequence and history keeps both times.
  2. History shows the arrival order (sequence) and, on expand, the original local time with a "made offline" marker.
  3. A conflict between two offline edits to the same block is recorded as a conflict entry per HIS-047, linked from both history entries.
  4. The merge result is attributed to no one. The history shows both source edits and a `merged` entry naming the rule applied.
  5. A conflict resolved by a member's choice records which side was kept and by whom.
  6. An offline operation older than 7 days (proposal) is still applied and marked "old offline edit", because silently dropping it would lose work the learner believes exists.
  7. An offline operation from a member whose access was revoked meanwhile is rejected with a reason and visible to them only.
  8. History never shows an operation that was not applied as if it were applied; rejected operations are marked.
  9. Two offline sessions on the same device produce entries in local order, so a learner can follow their own sequence.
  10. The conflict log and the history entry point at each other by id, so either view can reach the other.
- **Data:** `page_history.origin` (`online`, `offline`), `local_at`; conflict link id.
- **API and events:** apply path in the sync module; event `history.conflict-linked`.
- **UI:** "made offline" marker with the local time on expand; conflict entries linking to the conflict log.
- **Repo placement:** `packages/core/src/collaborative/` (apply path), `packages/db/src/sync.ts`, conflict log in area 12 HIS-047.
- **Dependencies:** HIS-034, HIS-040, HIS-047, HIS-141.
- **Acceptance:**
  - [ ] Both offline edits appear with sequence order and their local times.
  - [ ] The merged entry names the rule and no author.
  - [ ] A revoked member's offline operation is rejected and visible only to them.
  - [ ] An 8 day old offline edit is applied and marked.
- **Test plan:** integration test with two devices offline then reconnecting; a fake-clock test for the 7 day marker.
- **Sources:** none external. The 7 day threshold is a proposal.
- **Baseline:** [~] An offline queue is described in HIS-034 and conflicts in HIS-040. [ ] No history entries for offline origins, no merged entry, no conflict link.
- **Arabic and RTL:** The marker and the expanded local time are localized; local times use the device's format at the time of the edit, kept as a stored string.

### HIS-146 One log or two: content, comments, membership

- **Parent / sub-features:** parent HIS-140, children HIS-146.1 to HIS-146.3
- **What it does:** States which changes appear in page history and which live only in the activity log, so a reader knows where to look and no change is recorded twice.
- **Rules and edge cases:**
  1. Page history holds content changes: blocks, text, structure, attachments and restores.
  2. The activity log (HIS-029) holds comments, resolutions, membership, roles, shares, settings and permission changes.
  3. A content change never appears in the activity log, and a membership change never appears in page history, so each list has one meaning.
  4. A change that spans both (deleting a page with its comments) appears once in the activity log as the page deletion and not as one row per comment.
  5. Attachment changes appear in page history when they affect page content and in the activity log when they are an access change.
  6. Both lists are filterable by author and date and both use the same author display rule.
  7. A learner looking at a page sees a history tab; a learner looking at a workspace sees the activity log. There is no merged view in this entry.
  8. The two logs share the sequence of the page where relevant so an entry in one can link to the other by id.
  9. Deleting a page keeps its activity log entries (as a workspace record) and moves history into the page's trash.
  10. Neither log records reads. There is no view log in this entry.
- **Data:** no new table. `activity_log` (HIS-029) and `page_history` (HIS-140) with a cross-reference id where needed.
- **API and events:** read routes for both; link fields.
- **UI:** history tab on the page; activity log in the workspace with filters.
- **Repo placement:** `apps/web/src/server/handlers/` (both read routes), schema as above.
- **Dependencies:** HIS-029, HIS-140, COL-021.
- **Acceptance:**
  - [ ] A content edit appears in history and not in the activity log.
  - [ ] A role change appears in the activity log and not in history.
  - [ ] Deleting a page produces one activity entry, not one per comment.
  - [ ] No read is recorded anywhere.
- **Test plan:** route tests asserting presence and absence per change type.
- **Sources:** none external.
- **Baseline:** [~] An activity log is described in HIS-029. [ ] No split rule, no cross-reference, no history tab.
- **Arabic and RTL:** Both lists use the same localized date and author formatting so switching tabs does not change the reading order of names.

### HIS-147 Pruning shared history and what stays

- **Parent / sub-features:** parent HIS-140, children HIS-147.1 to HIS-147.3
- **What it does:** States who can shorten a shared page's history and what every member keeps when they do.
- **Rules and edge cases:**
  1. Only the page owner can shorten history retention, and the change applies from that moment forward, not retroactively to entries already folded.
  2. Shortening to 7 days removes detailed entries older than that on every device at the next sync, leaving day summaries.
  3. Each member's own local history of their own edits is kept for their own view even when the page shortens, because it is their record of their work; it is not visible to others.
  4. A shortened page states the retention in the history footer, so a member knows why older detail is gone.
  5. Pruning never removes a snapshot that a restore path depends on within the snapshot retention window.
  6. Pruning is announced in the activity log once, with the new window, so a member who lost detail can see when it happened.
  7. A member who was offline during a pruning syncs the shortened set on reconnect; there is no merge that reintroduces removed entries.
  8. Deleting a page removes its history with it through trash, and restore brings back whatever survived pruning.
  9. History deletion cannot be undone after the trash retention window, and the confirmation says so.
  10. No member can shorten another member's personal history view.
- **Data:** `pages.history_retention_days`; activity log entry for the change.
- **API and events:** page settings write; event `page.history-shortened`.
- **UI:** retention setting in page settings with the consequence line; the history footer shows the window.
- **Repo placement:** page settings route in `apps/web/src/server/handlers/`, history footer in `apps/web/src/`.
- **Dependencies:** HIS-142, HIS-143, HIS-029, HIS-001.
- **Acceptance:**
  - [ ] Shortening to 7 days folds older entries on both devices at next sync.
  - [ ] The activity log records the change once.
  - [ ] A member's personal view keeps their own entries.
  - [ ] An offline device does not reintroduce removed entries.
- **Test plan:** two-device integration test with a retention change; a pruning idempotency test.
- **Sources:** none external.
- **Baseline:** [ ] No shared retention setting exists.
- **Arabic and RTL:** The retention setting and the footer line use locale digits; the confirmation names the window as a localized phrase rather than a bare number.
