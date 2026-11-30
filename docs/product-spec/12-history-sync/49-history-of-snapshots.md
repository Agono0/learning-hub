# 12.49 History of deck snapshots

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` and `packages/core/src/share-channels/engine.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-630 snapshots sync, restore and age.

### HIS-550 Syncing a snapshot

- **Parent / sub-features:** parent HIS-000, children HIS-550.1 to HIS-550.2
- **What it does:** A snapshot syncs as an immutable object.
- **Rules and edge cases:**
  1. A snapshot is identified by a checksum of its content (as manifest versions are).
  2. Two devices with the same checksum merge to one.
  3. Deleting a snapshot syncs as a tombstone.
  4. A tombstone wins over an older copy.
  5. A snapshot is never merged card by card.
  6. A test asserts the checksum identity.
- **Data:** snapshot rows with checksum.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/snapshots.ts` (new).
- **Dependencies:** COL-630, HIS-034
- **Acceptance:**
  - [ ] I
  - [ ] d
  - [ ] e
  - [ ] n
  - [ ] t
  - [ ] i
  - [ ] t
  - [ ] y
  - [ ]
  - [ ] b
  - [ ] y
  - [ ]
  - [ ] c
  - [ ] h
  - [ ] e
  - [ ] c
  - [ ] k
  - [ ] s
  - [ ] u
  - [ ] m
  - [ ] ;
  - [ ]
  - [ ] t
  - [ ] o
  - [ ] m
  - [ ] b
  - [ ] s
  - [ ] t
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] w
  - [ ] i
  - [ ] n
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Per-version checksums exist in the share engine; snapshots do not.
- **Arabic and RTL:** None.

### HIS-551 Snapshot size limits

- **Parent / sub-features:** parent HIS-550, children HIS-551.1 to HIS-551.2
- **What it does:** States limits on size.
- **Rules and edge cases:**
  1. A snapshot respects `MAX_ITEMS_PER_VERSION` of 10,000 items.
  2. It respects `MAX_CONTENT_NODES` of 100,000 and `MAX_CONTENT_DEPTH` of 32.
  3. A deck over the limits cannot be snapshotted and the error names the limit.
  4. The limits match the share engine constants at the baseline.
  5. A change to the constants needs a spec update.
  6. A test asserts the three limits.
- **Data:** none.
- **API and events:** error `snapshot_too_large`.
- **UI:** an error message.
- **Repo placement:** `packages/core/src/sync/snapshot-limits.ts` (new).
- **Dependencies:** HIS-550
- **Acceptance:**
  - [ ] T
  - [ ] h
  - [ ] r
  - [ ] e
  - [ ] e
  - [ ]
  - [ ] l
  - [ ] i
  - [ ] m
  - [ ] i
  - [ ] t
  - [ ] s
  - [ ]
  - [ ] e
  - [ ] n
  - [ ] f
  - [ ] o
  - [ ] r
  - [ ] c
  - [ ] e
  - [ ] d
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] The constants exist in `packages/core/src/share-channels/engine.ts`; they are not applied to snapshots.
- **Arabic and RTL:** None.

### HIS-552 History of snapshot actions

- **Parent / sub-features:** parent HIS-550, children HIS-552.1 to HIS-552.2
- **What it does:** States the record.
- **Rules and edge cases:**
  1. Create, share, revoke, restore and delete are recorded.
  2. Owners and editors see the record.
  3. Each row keeps actor, time and snapshot name.
  4. The record is kept 1 year (proposal).
  5. A deleted snapshot keeps its name in the record.
  6. A test asserts five recorded actions.
- **Data:** snapshot history rows.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/history/snapshots.ts` (new).
- **Dependencies:** HIS-550
- **Acceptance:**
  - [ ] F
  - [ ] i
  - [ ] v
  - [ ] e
  - [ ]
  - [ ] a
  - [ ] c
  - [ ] t
  - [ ] i
  - [ ] o
  - [ ] n
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] n
  - [ ] a
  - [ ] m
  - [ ] e
  - [ ]
  - [ ] k
  - [ ] e
  - [ ] p
  - [ ] t
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot history exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-553 Restoring a deleted snapshot

- **Parent / sub-features:** parent HIS-550, children HIS-553.1 to HIS-553.2
- **What it does:** States trash and recovery.
- **Rules and edge cases:**
  1. A deleted snapshot sits in trash for 30 days (proposal).
  2. Restore from trash brings back schedules (COL-632).
  3. After 30 days it is removed for good.
  4. Trash counts toward the 20-snapshot cap.
  5. Owners see trash items; editors do not.
  6. A test asserts the 30-day purge.
- **Data:** a deleted-at field.
- **API and events:** none.
- **UI:** a trash list.
- **Repo placement:** `packages/core/src/restore/snapshots.ts` (new).
- **Dependencies:** HIS-550, COL-632
- **Acceptance:**
  - [ ] T
  - [ ] r
  - [ ] a
  - [ ] s
  - [ ] h
  - [ ]
  - [ ] f
  - [ ] o
  - [ ] r
  - [ ]
  - [ ] 3
  - [ ] 0
  - [ ]
  - [ ] d
  - [ ] a
  - [ ] y
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] c
  - [ ] a
  - [ ] p
  - [ ]
  - [ ] c
  - [ ] o
  - [ ] u
  - [ ] n
  - [ ] t
  - [ ] s
  - [ ]
  - [ ] t
  - [ ] r
  - [ ] a
  - [ ] s
  - [ ] h
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot trash exists.
- **Arabic and RTL:** None.

### HIS-554 Snapshots in a backup

- **Parent / sub-features:** parent HIS-550, children HIS-554.1 to HIS-554.2
- **What it does:** States backup behavior.
- **Rules and edge cases:**
  1. A member backup carries the member's schedules on snapshots, not the snapshots.
  2. A workspace backup carries snapshots (HIS-050).
  3. Restoring schedules for a missing snapshot is skipped and counted.
  4. The summary states the skipped count.
  5. Checksums are verified on restore.
  6. A test asserts the skip count.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/snapshot-backup.ts` (new).
- **Dependencies:** HIS-550, HIS-050
- **Acceptance:**
  - [ ] S
  - [ ] k
  - [ ] i
  - [ ] p
  - [ ] s
  - [ ]
  - [ ] a
  - [ ] r
  - [ ] e
  - [ ]
  - [ ] c
  - [ ] o
  - [ ] u
  - [ ] n
  - [ ] t
  - [ ] e
  - [ ] d
  - [ ] ;
  - [ ]
  - [ ] c
  - [ ] h
  - [ ] e
  - [ ] c
  - [ ] k
  - [ ] s
  - [ ] u
  - [ ] m
  - [ ] s
  - [ ]
  - [ ] v
  - [ ] e
  - [ ] r
  - [ ] i
  - [ ] f
  - [ ] i
  - [ ] e
  - [ ] d
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot backup exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-555 Offline views of a snapshot

- **Parent / sub-features:** parent HIS-550, children HIS-555.1 to HIS-555.2
- **What it does:** States offline access.
- **Rules and edge cases:**
  1. A snapshot opened once is cached for offline study.
  2. A deleted snapshot disappears from cache on next sync.
  3. Offline reviews on it queue like others (HIS-034).
  4. A revoked link stops offline access after sync.
  5. Cache size counts toward storage limits.
  6. A test asserts the removal on sync.
- **Data:** none.
- **API and events:** sync path.
- **UI:** an offline mark.
- **Repo placement:** `packages/core/src/sync/snapshot-offline.ts` (new).
- **Dependencies:** HIS-550, HIS-034
- **Acceptance:**
  - [ ] C
  - [ ] a
  - [ ] c
  - [ ] h
  - [ ] e
  - [ ]
  - [ ] c
  - [ ] l
  - [ ] e
  - [ ] a
  - [ ] r
  - [ ] s
  - [ ]
  - [ ] o
  - [ ] n
  - [ ]
  - [ ] s
  - [ ] y
  - [ ] n
  - [ ] c
  - [ ]
  - [ ] a
  - [ ] f
  - [ ] t
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] d
  - [ ] e
  - [ ] l
  - [ ] e
  - [ ] t
  - [ ] e
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot cache exists; `apps/web/public/sw.js` caches app assets only.
- **Arabic and RTL:** None.
