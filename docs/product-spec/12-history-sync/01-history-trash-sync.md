# 12. History, trash, undo, sync and conflicts

Baseline checked against `packages/core/src/tasks/trash.ts`, `tasks/undo.ts`, `packages/db/src/sync.ts`, `cloud-sync.ts`, `backup.ts` and `crypto-sync.ts` at commit 37105ab. `[x]` exists, `[~]` partial, `[ ]` not built, `[unverified]` not backed by research.

## 12.0 What the repo has today

- Tasks have a 30 day trash (`TRASH_TTL_DAYS = 30`). Deletions are device-local and not synced, because the snapshot merge would bring deleted rows back on another device.
- `tasks/undo.ts` holds a task undo model.
- `sync.ts` merges whole backups (`mergeBackup`) using natural keys (`computeRecordNaturalKey`) and keeps pending tombstones (`pendingTombstone`).
- `cloud-sync.ts` runs `executeCloudSync` against providers with a `FetchLike` pull and push.
- `backup.ts` has `backupAll` and `restoreAll`, `BACKUP_VERSION = 1`, a topological table order and a list of device-local tables.
- There is no page version history, no per-block edit log and no field-level conflict resolution. Pages and notes do not have trash.

## 12.1 Trash

- **HIS-001** Every deletable object type has a trash entry: page, database, row, card, deck, note, attachment.
  - [~] Tasks only.
  - [ ] Extend the entry shape with `objectType`, `parentId` and `restorePath`.
- **HIS-002** Trash is synced across devices.
  - [ ] Deletion is a tombstone with a timestamp, not a local-only list.
  - [ ] The merge treats a tombstone newer than the live row as a delete, and an edit newer than the tombstone as a restore.
  - [ ] Add a three-device test: delete on A, edit on B, sync all, expected result is restore with B's edit.
- **HIS-003** Restoring a child whose parent is also in trash restores the chain or asks for a destination.
- **HIS-004** Trash retention is 30 days and is shown in the trash UI.
  - [x] 30 days for tasks.
  - [ ] Same constant for all types, one place.
- **HIS-005** Emptying trash needs a typed confirmation count, and cannot be undone.
- **HIS-006** Permanent deletion removes attachments from storage too, and reports reclaimed bytes.

## 12.2 Undo and redo

- **HIS-010** Undo is per document and survives a reload for the current session.
  - [ ] Undo stack is stored in memory plus a short sessionStorage snapshot.
  - [ ] Undo never crosses a sync boundary silently: if a remote change touched the same block, undo asks.
- **HIS-011** Bulk operations are one undo step.
- **HIS-012** Destructive operations show an undo toast for at least 8 seconds.
  - [~] Task rows have undo. Extend to pages and rows.
- **HIS-013** Undo of a delete restores position, not just content.

## 12.3 Page history

- **HIS-020** Pages keep version snapshots.
  - [ ] A snapshot is created after 10 minutes of editing, on close, and before a bulk operation.
  - [ ] Snapshots store a block-level diff against the previous snapshot, not full copies.
- **HIS-021** Users can view, compare and restore a version.
  - [ ] Compare shows added, removed and changed blocks.
  - [ ] Restore creates a new version, it never deletes later ones.
- **HIS-022** Retention is a plan setting.
  - [ ] Default 30 days for free, longer for paid. `[unverified]` what to offer. Do not copy any competitor number without research.
- **HIS-023** Version authors are shown when the page has more than one editor.

## 12.4 Sync model

- **HIS-030** State today is snapshot merge, not an operation log.
  - [x] Natural keys let two devices agree on identity without server ids.
  - [~] Merge is last-write-wins by row. Document this plainly in settings: "if two devices edit the same row, the later edit wins".
- **HIS-031** Decide and write down the target model before building collaboration.
  - [ ] Options: keep row-level last-write-wins for cards and settings, and use a text CRDT or operation log for page bodies only.
  - [ ] Decision record in `docs/` with the tradeoffs, written before any implementation.
  - [ ] Research inputs: `research/anytype-inventory-04-sync-encryption-api.md` (ideas only) and the AppFlowy and Obsidian sync inventories. None of them is a verified spec for our design.
- **HIS-032** Sync is end-to-end encrypted when the provider is not the user's own storage.
  - [x] `crypto-sync.ts` and `sync-crypto.ts` exist. Check what they cover before promising anything.
  - [ ] A test lists which tables are encrypted.
- **HIS-033** Sync status is visible: last sync time, pending changes count, last error.
- **HIS-034** Offline edits queue and replay in order. A queue that grows past a limit warns the user.
- **HIS-035** Clock skew: never trust a device clock for ordering across devices without a bound.
  - [ ] Use a hybrid logical clock or a server-assigned order for shared pages. `[unverified]` which one fits.

## 12.5 Conflicts

- **HIS-040** Conflicts that cannot be merged are shown, never dropped.
  - [ ] A conflict copy keeps both versions with a visible banner.
  - [ ] The user picks one or merges by hand.
- **HIS-041** Cards and review history merge by union, because a review is an event.
  - [~] Verify in `sync.ts` that review logs merge by union and are not overwritten. Add a test.
- **HIS-042** Settings merge per key.
- **HIS-043** A deleted row edited elsewhere is a conflict only if the edit is newer than the delete, see HIS-002.

## 12.6 Backup and restore

- **HIS-050** A backup contains everything needed to rebuild the account on a clean device.
  - [x] `backupAll` covers known tables.
  - [ ] Assets (images, audio, attachments) are included or referenced by hash with a fetch path. A lossless export that omits media and settings is not disaster recovery. Source: `research/remnote-inventory-03-import-export.md`, which says its native export excludes media and settings.
  - [ ] Settings are included except device-local ones and secrets.
- **HIS-051** `BACKUP_VERSION` increments on any schema change and old versions restore through a migration chain.
  - [x] Version constant.
  - [ ] A test restores a fixture from each previous version.
- **HIS-052** Restore is atomic. A failed restore leaves the existing data untouched.
- **HIS-053** A restore preview shows counts per table before anything is written.
- **HIS-054** Scheduled local backups with rotation (keep last N).
  - [ ] Default N = 7. `[unverified]` whether users want more.
- **HIS-055** A backup is verified by a checksum and a test restore into a temporary database in CI.

## 12.7 Data limits

- **HIS-060** Every list query is bounded.
  - [x] `rowLimit` caps at `MAX_ROW_LIMIT = 10000`.
  - [ ] Document per-surface limits (page size, database rows rendered, attachment size).
- **HIS-061** Large databases paginate on the server. Rendering uses virtualization. `[unverified]` target row counts.

## Research input

`../research/gap2a-notion-airtable-recovery-conflict-offline.md` (dated, untested, partly overlaps the earlier Notion and Airtable inventories). Points to test against our design, not to copy: staged trash versus archive (HIS-001..006), snapshot and restore scope (HIS-050), type-specific conflicts and offline cache limits (HIS-040..043), role-tiered restore and writer attribution (HIS-023, PRM-040), per-tab undo (HIS-010). Restoring a database container is not full content recovery, so HIS-003 and HIS-050 must restore rows and attachments too. Retention tiers and cadence in the source are dated, and our numbers in HIS-022 stay `[unverified]`.

## 12.8 Local recovery snapshots and backup details

Research input: `../research/gap2b-obsidian-anki-recovery.md` (distinct parts only: device-local snapshots, a separate recent-activity list, Anki backup and deletion-log details). Acceptance criteria for us, not claims about those products.

- **HIS-070** Local snapshots protect against accidental deletion and corruption on one device, independent of sync.
  - [ ] Snapshots are taken on a timer while editing and kept for a set number of days.
  - [ ] Snapshots stay on the device and are excluded from sync and from backups sent to a provider.
  - [ ] A snapshot restore never overwrites silently. It opens a compare view first.
  - [ ] The UI says local snapshots are not a full backup.
- **HIS-071** Snapshot scope is stated. Decide whether it covers page bodies only or also database rows, and say which in the UI. A recovery feature limited to some file types must name them.
- **HIS-072** A recent-activity list shows the last synced changes (who, what, when) and links to the version history of each item. It is separate from per-page history (HIS-020). Adjudicated: the Obsidian Sync history sidebar is already in `obsidian-inventory-05-sync.md` section 7.1, so this entry gets no extra research credit.
- **HIS-073** Scheduled automatic backups rotate and keep a bounded count, and a deletion log records items deleted in the last N days so a user can find what was removed. `[unverified]` N.
- **HIS-074** Disk space: snapshot and backup storage has a cap with a visible usage number and a purge action.
- **HIS-075** A first sync or a restore that would replace local data shows a one-way choice (keep local, keep remote) with item counts and takes a backup first.

## 12.9 Destructive schema changes

Research input: `../research/gap2c-anytype-coda-capacities-craft-recovery.md` (mostly repeats, zero credit except as a caution).

- **HIS-080** Deleting a property, a type or a database column is not covered by row or page history and must be recoverable on its own.
  - [ ] Schema deletes go to a schema trash with the same 30 day window as HIS-004, and restore brings back the values, not an empty column.
  - [ ] Before a schema delete the UI shows how many rows hold a value and requires a typed confirmation.
  - [ ] A test deletes a property, restores it and asserts the row values return.
  - [ ] Page history never claims to protect against this unless the test passes.
- **HIS-081** Restoring a container (database) restores its rows and attachments. Restoring only the container is not full recovery (see the Notion and Airtable research note above).

## 12.10 Provisional candidates from the recovery comparison

Source: `../research/gap2-missing-only-comparison.md`. Documented, provisional. Not approved as unique mechanics, and written only as tests for our design.

- **HIS-090** A bin keeps removed objects until the user empties it or until a stated retention ends. Our default is the 30 days in HIS-004. Whether an indefinite bin is better is `[unverified]`.
- **HIS-091** The bin has a fixed, discoverable location in settings and in the sidebar, with search and sort by deletion date.
- **HIS-092** Restore returns the object with its links, settings and, for types and properties, their templates and values (ties to HIS-080).
- **HIS-093** Cleanup suggestions: objects whose only parent was removed, or that lost their last link, are offered for deletion or keeping. The user dismisses or deletes. Nothing is deleted automatically.
- **HIS-094** Permanent delete asks for confirmation every time.
- **HIS-095** Removing a block that embeds or links an object does not delete the object. The UI says "removes the link only".
- **HIS-096** A deletion log of removed items is exportable and importable, so a mistaken delete on one device can be undone from the log. (Anki-style `deleted.txt` is the idea, not a format to copy.)
- **HIS-097** Backup contents are stated plainly: card text and scheduling only, or with media. A backup that omits media says so before the user relies on it (HIS-050).
- **HIS-098** A one-way "force changes in one direction" recovery option exists for sync and is the documented route to undo a mistaken deletion, with a backup first (HIS-075).
