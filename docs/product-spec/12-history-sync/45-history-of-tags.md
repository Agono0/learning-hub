# 12.45 History of tags

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (no tag tables), COL-550 to COL-555 (shared tags), HIS-460 (rename as a recorded event), HIS-203 (retention). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Tags are shared vocabulary, and a merge or delete changes many items at once. These entries state the record that lets an owner see what happened and undo a merge.

### HIS-510 A tag change is recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-510.1 to HIS-510.3
- **What it does:** Records tag creation, rename, merge and delete.
- **Rules and edge cases:**
  1. Each row holds tag id, kind, old and new name, actor, time and affected item count.
  2. A merge row lists the ids of merged tags and the count of links moved.
  3. A delete row keeps the tag name as text.
  4. A rename that only changes case is not recorded.
  5. Attaching or removing a tag on one item is not in this record; it is in the item's history (HIS-460 pattern).
  6. A test asserts the merge row content and the case-only rule.
- **Data:** tag change rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** tag manager paths; events from COL-551.
- **UI:** a change list in the tag manager.
- **Repo placement:** `packages/core/src/history/tags.ts` (new).
- **Dependencies:** COL-551, HIS-460.
- **Acceptance:**
  - [ ] Four kinds are recorded.
  - [ ] Merge rows list tags and counts.
  - [ ] Delete keeps the name.
  - [ ] Case-only renames are skipped.
- **Test plan:** unit tests per kind.
- **Sources:** none external.
- **Baseline:** [ ] No tag record exists.
- **Arabic and RTL:** Tag names keep their own direction.

### HIS-511 Undoing a merge

- **Parent / sub-features:** parent HIS-510, children HIS-511.1 to HIS-511.2
- **What it does:** States how an owner reverses a merge.
- **Rules and edge cases:**
  1. A merge can be undone within 30 days (proposal).
  2. Undo re-creates the merged-away tag and re-links only items that were linked to it at merge time.
  3. An item deleted since the merge is skipped and counted.
  4. Links added to the kept tag after the merge stay with it.
  5. Undo writes a new row and keeps the merge row.
  6. A test asserts the re-link scope and the skipped count.
- **Data:** merge link snapshot kept with the merge row.
- **API and events:** `POST /api/tags/merges/:id/undo`; event `tag.merge_undone`.
- **UI:** an undo action on the merge row.
- **Repo placement:** `packages/core/src/history/tag-merge-undo.ts` (new).
- **Dependencies:** HIS-510, COL-551.
- **Acceptance:**
  - [ ] Undo works for 30 days.
  - [ ] Only old links are re-created.
  - [ ] Deleted items are counted.
  - [ ] A new row is written.
- **Test plan:** unit tests per rule; a late-link test.
- **Sources:** none external; the 30-day window is our proposal.
- **Baseline:** [ ] No merge undo exists.
- **Arabic and RTL:** The undo summary is Arabic-ready.

### HIS-512 Restoring a deleted tag

- **Parent / sub-features:** parent HIS-510, children HIS-512.1 to HIS-512.2
- **What it does:** States how a deleted tag returns.
- **Rules and edge cases:**
  1. A deleted tag can be restored within 30 days with its links (proposal).
  2. Links to items now in trash restore with the items.
  3. A name clash with a newer tag blocks the restore until one is renamed.
  4. Items deleted for good are skipped and counted.
  5. Restore writes a new row.
  6. A test asserts the clash block and the link scope.
- **Data:** none.
- **API and events:** `POST /api/tags/:id/restore`; event `tag.restored`.
- **UI:** a restore action on delete rows.
- **Repo placement:** `packages/core/src/history/tag-restore.ts` (new).
- **Dependencies:** HIS-510, HIS-252.
- **Acceptance:**
  - [ ] Restore works for 30 days.
  - [ ] Clashes block with a reason.
  - [ ] Final deletions are counted.
  - [ ] A new row is written.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the window is our proposal.
- **Baseline:** [ ] No tag restore exists.
- **Arabic and RTL:** The clash message is Arabic-ready.

### HIS-513 Tags on an item over time

- **Parent / sub-features:** parent HIS-510, children HIS-513.1 to HIS-513.2
- **What it does:** Shows when tags were attached or removed on one item.
- **Rules and edge cases:**
  1. The item timeline shows attach and remove rows with actor and time (HIS-300).
  2. A tag renamed since shows its current name with the old name in the row.
  3. A tag deleted since shows its name as text.
  4. Tag rows do not create content versions.
  5. Readers see the rows only for items they can read.
  6. A test asserts the renamed display and the no-version rule.
- **Data:** item tag rows; no new table.
- **API and events:** none.
- **UI:** tag rows in the timeline.
- **Repo placement:** `packages/core/src/history/item-tags.ts` (new).
- **Dependencies:** HIS-510, HIS-300.
- **Acceptance:**
  - [ ] Attach and remove appear.
  - [ ] Renames show both names.
  - [ ] Deleted tags show as text.
  - [ ] No version is created.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] Items keep no tag history.
- **Arabic and RTL:** Names keep their own direction.

### HIS-514 Tag history in sync and offline

- **Parent / sub-features:** parent HIS-510, children HIS-514.1 to HIS-514.2
- **What it does:** States how tag changes made offline merge.
- **Rules and edge cases:**
  1. A tag attached offline is queued and applies if the tag still exists.
  2. If the tag was merged meanwhile, the attach applies to the kept tag.
  3. If the tag was deleted meanwhile, the attach is dropped and counted (HIS-280).
  4. A tag created offline with a name that now exists maps to the existing tag.
  5. The member sees one summary of dropped changes.
  6. A test asserts the merge mapping and the dropped count.
- **Data:** none.
- **API and events:** queue drain; no new event.
- **UI:** a drain summary line.
- **Repo placement:** `packages/core/src/history/tag-sync.ts` (new).
- **Dependencies:** HIS-510, HIS-280, HIS-034.
- **Acceptance:**
  - [ ] Offline attaches apply when valid.
  - [ ] Merged tags map to the kept tag.
  - [ ] Deleted tags drop and count.
  - [ ] Same-name creates map.
- **Test plan:** unit tests per rule.
- **Sources:** none external.
- **Baseline:** [ ] Tags do not exist, so nothing queues them.
- **Arabic and RTL:** The summary line is Arabic-ready.

### HIS-515 Keeping and exporting tag history

- **Parent / sub-features:** parent HIS-510, children HIS-515.1 to HIS-515.2
- **What it does:** States retention and export for tag records.
- **Rules and edge cases:**
  1. Tag change rows are kept 2 years (proposal).
  2. They are in the workspace bundle sidecar (COL-440).
  3. They are not in an own-contributions export (HIS-290).
  4. They are deleted with the workspace and counted in the deletion summary (COL-184).
  5. Only owners can read the tag change list.
  6. A test asserts the owner-only read and the bundle inclusion.
- **Data:** none.
- **API and events:** export path; no new event.
- **UI:** none beyond the list.
- **Repo placement:** `packages/core/src/history/tag-export.ts` (new).
- **Dependencies:** HIS-510, COL-440, HIS-290, COL-184.
- **Acceptance:**
  - [ ] Rows last 2 years.
  - [ ] Bundles include them.
  - [ ] Contributions exports exclude them.
  - [ ] Only owners read them.
- **Test plan:** unit tests per rule.
- **Sources:** none external; the 2-year window is our proposal.
- **Baseline:** [ ] No tag record exists to keep.
- **Arabic and RTL:** Exported names keep their own direction.
