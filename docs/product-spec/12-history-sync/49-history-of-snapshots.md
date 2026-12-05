# 12.49 History of deck snapshots

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against the deck share (`sharedDecks`, `sharedDeckCopies`, `sharedDeckLog` at `packages/db/src/schema.ts:5807`, `:5829`, `:5844`, with `packages/db/src/repos/shared-decks.ts`), the page snapshot family (`pageSnapshots` `:3599`, `historyPurges` `:3638`, `packages/db/src/repos/page-history.ts`, `packages/core/src/history/retention.ts`), the share engine constants (`packages/core/src/share-channels/engine.ts:35`-`:38`), the sync lists (`packages/db/src/sync.ts:81`-`:82` and `:99`-`:127`), the backup (`packages/db/src/backup.ts:89`) and the service worker (`apps/web/public/sw.js`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-630 snapshots sync, restore and age.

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
- **Baseline:** [~] A deck snapshot has no checksum and is not a row of its own. The share stores it as a JSON column, `sharedDecks.snapshot` (`packages/db/src/schema.ts:5818`: id, front and back per item), next to an integer `version` (`:5817`) and a `removedAt` timestamp (`:5823`), and `shared_decks` appears in neither the append-only list nor the skip list (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`), so it takes the default mutable-row path and two devices reconcile the whole row rather than the version. Checksums do exist one family over: `pageSnapshots` (`:3599`) carries `contentHash` and `checksum` (`:3612`-`:3613`) per version, and that table is deliberately local: it is on the skip list (`sync.ts:127`) with the reason written in the code, "per device, like the page bodies it snapshots", so its absence from merge is a design choice and not a missing feature; for page snapshots to sync, that entry would have to leave the skip list and the rows would need a per-device-independent key.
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
- **Baseline:** [~] The constants exist and they bound channel items, not deck snapshots. `MAX_CONTENT_DEPTH`, `MAX_CONTENT_NODES` and `MAX_ITEMS_PER_VERSION` are imported at `packages/core/src/share-channels/engine.ts:35`-`:38` and applied at `:69`-`:70` and `:87` to the share-channel payload. Nothing bounds `sharedDecks.snapshot`: `packages/db/src/repos/shared-decks.ts` checks only the number of shares (`MAX_SHARED_DECKS` at `:9`, returned at `:108`) and reads `s.snapshot.length` for a count (`:255`), with no depth, node or item limit (control: the same file's `MAX_` and `limit` grep finds only `MAX_SHARED_DECKS`).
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
- **Baseline:** [~] Deck shares do keep an action log. `sharedDeckLog` (`packages/db/src/schema.ts:5844`) records `actor`, `action`, `added`, `changed`, `removed` and `at`, written for `share` (`packages/db/src/repos/shared-decks.ts:99`-`:104`), `unshare` (`:124`-`:125`) and `update` (`:207`-`:212`), with counts and no card text. What is missing: there is no `create`, `restore` or `delete` action, the log keeps no name of its own beyond the share it points at, and nothing trims it (no retention constant for `shared_deck_log` anywhere in `packages`). One family over, a page snapshot records `authorId` and `reason` per version (`schema.ts:3615`-`:3616`), which is a version history rather than an action log.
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
- **Baseline:** [ ] There is no trash for a deck snapshot and no purge to end one. `sharedDecks.removedAt` (`packages/db/src/schema.ts:5823`) marks a share removed; the row stays, nothing restores it, and no code deletes it after 30 days. The page family has retention but still no trash: `sweepPageHistory` (`packages/db/src/repos/page-history.ts:266`) with `planStoredPageRetention` (`:807`) and `applyStoredPageRetention` (`:829`) deletes versions past `MAX_VERSIONS = 200` or `MAX_AGE_DAYS = 90` (`packages/core/src/history/retention.ts:4`-`:5`, `:20`-`:23`), and the deletion is recorded as a purge row (`historyPurges`, `schema.ts:3638`) with `removedCount` and `bytesFreed` written at `page-history.ts:234`-`:245`. So a deleted snapshot cannot be restored from a trash in either family, and a purge is counted rather than undoable.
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
- **Baseline:** [~] A backup carries snapshot rows and does not check them one by one. `backupAll` exports every present table except `DEVICE_LOCAL_TABLES` (`packages/db/src/backup.ts:89`), so `shared_decks` and `page_snapshots` rows travel in the file, and `restoreAll` (`:313`) puts them back by truncating and reinserting. Integrity is per table: `assertBackupChecksum` (`:71`) verifies the file's sha256 table digests, while the per-snapshot `checksum` column (`packages/db/src/schema.ts:3613`) is never re-verified on restore, and there is no skipped-row counter, because replace mode does not skip rows at all.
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
- **Baseline:** [~] The service worker does more than cache assets. Its header states the strategy (`apps/web/public/sw.js:4`-`:10`): navigations network-first with the cached shell as fallback, static assets cache-first, same-origin API GETs network-first with a cache fallback for read-only offline, and non-GET calls never cached. So an API response read once can be served offline. What does not exist is anything snapshot-specific: no cache entry keyed by a snapshot or its checksum, and no eviction when a share is removed or a link revoked, since the cache is keyed by request URL and invalidated only by the worker version (`VERSION = 'lh-sw-v1'`, `:12`).
- **Arabic and RTL:** None.
