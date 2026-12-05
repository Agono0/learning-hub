# 12.67 History batch rollback

**Status:** reachable - `packages/core/src/share-channels/engine.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts and packages/core/src/share-channels/engine.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. An owner can undo one bad sync batch.

### HIS-730 Roll back a sync batch

- **Parent / sub-features:** parent HIS-001, children HIS-730.1 to HIS-730.2
- **What it does:** An owner undoes one sync batch that wrote bad data.
- **Rules and edge cases:**
  1. A batch is identified by its id and its device.
  2. Rollback restores each touched item to its value before the batch.
  3. Items changed again after the batch are skipped and listed.
  4. Rollback is itself a new batch, so it can be rolled back.
  5. Only owners can roll back (proposal).
  6. A test asserts that later edits are skipped.
- **Data:** rollback batch rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `POST /api/history/batches/:id/rollback`.
- **UI:** a rollback button on a batch.
- **Repo placement:** `packages/core/src/history/rollback.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Restore works.
  - [ ] Skipped items listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rollback exists; mergeBackup in packages/db/src/sync.ts only merges.
- **Arabic and RTL:** Item titles keep their direction.

### HIS-731 Rollback preview

- **Parent / sub-features:** parent HIS-730, children HIS-731.1 to HIS-731.2
- **What it does:** Shows what a rollback would change before it runs.
- **Rules and edge cases:**
  1. Preview lists counts of items to restore, skip and delete.
  2. Preview opens the first 50 items with before and after values.
  3. Preview is read only and writes nothing.
  4. Preview expires after 10 minutes (proposal).
  5. If data changed since, the preview is rebuilt.
  6. A test asserts that no write happens.
- **Data:** none.
- **API and events:** `GET /api/history/batches/:id/rollback-preview`.
- **UI:** a preview dialog.
- **Repo placement:** `packages/core/src/history/rollback-preview.ts` (new)
- **Dependencies:** HIS-730
- **Acceptance:**
  - [ ] No writes.
  - [ ] Counts match the run.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No preview exists.
- **Arabic and RTL:** Before and after columns follow the page direction.

### HIS-732 Rollback limits

- **Parent / sub-features:** parent HIS-730, children HIS-732.1 to HIS-732.2
- **What it does:** Sets bounds for one rollback.
- **Rules and edge cases:**
  1. A rollback touches at most 10,000 items, the same as MAX_ITEMS_PER_VERSION in packages/core/src/share-channels/engine.ts.
  2. A larger batch rolls back in chunks of 10,000, each recorded.
  3. Only batches from the last 30 days can roll back (proposal).
  4. Older batches show an expired note.
  5. Two rollbacks of one batch cannot run at once.
  6. A test asserts the chunking.
- **Data:** chunk rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** error code `rollback_expired`.
- **UI:** an expired note.
- **Repo placement:** `packages/core/src/history/rollback-limits.ts` (new)
- **Dependencies:** HIS-730
- **Acceptance:**
  - [ ] Chunks recorded.
  - [ ] Expiry enforced.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] The 10,000 item constant exists in the engine; no rollback limit does.
- **Arabic and RTL:** None.

### HIS-733 Rollback and tombstones

- **Parent / sub-features:** parent HIS-730, children HIS-733.1 to HIS-733.2
- **What it does:** States how deletes behave under rollback.
- **Rules and edge cases:**
  1. Rolling back a create writes a tombstone for the item.
  2. Rolling back a delete removes the tombstone and restores the item.
  3. A restored item keeps its original id.
  4. Children restored with a parent keep their order.
  5. A tombstone older than its purge window cannot be undone and is listed.
  6. A test asserts that ids are kept.
- **Data:** none.
- **API and events:** none.
- **UI:** a result list.
- **Repo placement:** `packages/core/src/history/rollback-tombstones.ts` (new)
- **Dependencies:** HIS-730
- **Acceptance:**
  - [ ] Ids kept.
  - [ ] Purged items listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] Tombstones are not yet rolled back anywhere.
- **Arabic and RTL:** Order is logical, not visual.

### HIS-734 Rollback audit trail

- **Parent / sub-features:** parent HIS-730, children HIS-734.1 to HIS-734.2
- **What it does:** Records who rolled back what.
- **Rules and edge cases:**
  1. Each rollback logs actor, batch id, time, counts and skipped ids.
  2. The log cannot be edited.
  3. The log is visible to owners of the workspace.
  4. The log keeps entries 365 days (proposal).
  5. Members affected are told once in a summary.
  6. A test asserts that entries cannot be edited.
- **Data:** audit rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `GET /api/history/rollbacks`.
- **UI:** an audit list.
- **Repo placement:** `packages/core/src/history/rollback-audit.ts` (new)
- **Dependencies:** HIS-730
- **Acceptance:**
  - [ ] Entry written.
  - [ ] Read only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rollback log exists.
- **Arabic and RTL:** Dates use the locale calendar.

### HIS-735 Rollback and other devices

- **Parent / sub-features:** parent HIS-730, children HIS-735.1 to HIS-735.2
- **What it does:** States how a rollback reaches other devices.
- **Rules and edge cases:**
  1. The rollback batch syncs like any batch.
  2. A device that is offline applies it on reconnect.
  3. Local edits made offline on an item in the rollback are kept and flagged as a conflict.
  4. The conflict view shows both values.
  5. Devices older than the rollback format ignore it and show a notice.
  6. A test asserts the conflict flag.
- **Data:** none.
- **API and events:** rollback ops in the sync batch.
- **UI:** a conflict banner.
- **Repo placement:** `packages/core/src/history/rollback-sync.ts` (new)
- **Dependencies:** HIS-730
- **Acceptance:**
  - [ ] Offline edits kept.
  - [ ] Old devices notified.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rollback sync exists.
- **Arabic and RTL:** Banner text is translated.
