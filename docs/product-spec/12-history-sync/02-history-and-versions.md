# 12.02 Page history, versions and the activity log

Baseline at commit 37105ab: `notes` and `noteBullets` carry `updated_at` and nothing older, `packages/db/src/schema.ts` has no version or snapshot table, and `shareChannelSubscriptions.localVersion` is a channel version counter, not page history. That was true at 37105ab and is no longer true at 2a364163: page version history now exists end to end, in `page_snapshots` (`packages/db/src/schema.ts`), the history repo (`packages/db/src/repos/page-history.ts`), the pure core modules (`packages/core/src/history/`), and the routes under `apps/web/src/server/handlers/pages/[id]/history/`. Per-block edit log and field-level history are still absent. Each entry below states which of the two it is.

### HIS-020 Page version snapshots

- **Parent / sub-features:** parent HIS-000, children HIS-020.1 to HIS-020.3
- **What it does:** Records the state of a page often enough that an accidental deletion or a bad edit can be undone hours later, without storing a full copy on every keystroke.
- **Rules and edge cases:**
  1. A snapshot is taken after 10 minutes of continuous editing, on page close, before any bulk operation, before an import into the page, and before a restore.
  2. A snapshot stores a block-level delta against the previous snapshot: changed blocks in full, deleted block ids, and inserted blocks in full. Unchanged blocks are referenced by id.
  3. Snapshot scope is the page body and its properties. Comments, drafts, pending suggestions and presence are excluded and the UI says so.
  4. Two snapshots taken within 60 seconds of each other are collapsed into the later one, so a burst of saves does not fill the list.
  5. The first snapshot of a page is a full snapshot; every 50th snapshot is also full (proposal), so a chain never has to be replayed more than 50 steps.
  6. A snapshot whose checksum does not verify on read is marked corrupt and the view falls back to the nearest earlier verifiable snapshot with a notice.
  7. A page with no edits since the last snapshot produces no new snapshot.
  8. Snapshots are written in the same transaction as the edit that triggered them, so a crash cannot leave a snapshot that describes a state that never existed.
- **Data:** `page_snapshots(id, page_id, version, parent_version, kind ('full' | 'delta'), blocks_json, deleted_block_ids_json, props_json, checksum, bytes, author_id, created_at, reason)`, migration 041. Index on `(page_id, created_at)`.
- **API and events:** `GET /api/pages/:id/history`, `POST /api/pages/:id/history/snapshot` (internal); events `history.snapshot.created`.
- **UI:** history list with time, author, reason and size; "history" entry in the page menu.
- **Repo placement:** core `packages/core/src/history/snapshots.ts`, repo `packages/db/src/repos/page-history.ts`, handler `apps/web/src/server/handlers/pages/[id]/history/route.ts` (the path is `pages/[id]/history/`, not `pages/history/`).
- **Dependencies:** HIS-021, HIS-022, BLK-030, COL-010.
- **Acceptance:**
  - [ ] Ten minutes of editing produces at most one snapshot plus the close snapshot.
  - [ ] A delta snapshot plus its parents reconstructs byte-identical page JSON.
  - [ ] Every 50th snapshot is full, checked by a fixture of 120 snapshots.
  - [ ] A corrupt snapshot falls back with a notice instead of failing the view.
- **Test plan:** unit tests for delta encoding and reconstruction; fake-clock cadence test; corruption injection test; reconstruction fixture test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (device-local snapshots and recovery described, untested), `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (snapshot and restore scope).
- **Baseline:** [x] Built. `page_snapshots` in `packages/db/src/schema.ts` holds the rows; `recordPageBodySnapshot` and `sweepPageHistory` in `packages/db/src/repos/page-history.ts` write them on the cadence; `packages/core/src/history/snapshots.ts` holds the pure cadence and delta rules; the list route is `apps/web/src/server/handlers/pages/[id]/history/route.ts`.
- **Arabic and RTL:** Snapshots store text as UTF-8 JSON with no direction data beyond the block's own attributes, so restore is direction-neutral. Titles in the list use `dir="auto"`.

### HIS-021 View, compare and restore a version

- **Parent / sub-features:** parent HIS-020, children HIS-021.1 to HIS-021.3
- **What it does:** Shows a page as it was, compares two versions block by block, and restores one without destroying anything newer.
- **Rules and edge cases:**
  1. The list shows version time, author, reason and a size, newest first, with a preview of the first 3 changed blocks.
  2. Preview is read-only and marked "viewing an old version" with a clear exit.
  3. Compare shows added, removed, moved and changed blocks with counts, and a word-level diff inside changed text blocks.
  4. A formatting-only change is labelled "formatting" and can be hidden from the diff.
  5. Restore always creates a new version; it never deletes or rewrites later versions, and the history list shows the restore as its own entry.
  6. Restore offers whole page or selected blocks, and a selected-block restore is one operation and one undo step (HIS-011).
  7. Restoring while other people are editing the page asks the owner to wait or to notify them, and the restore then applies as a normal operation through the merge model (COL-010).
  8. A restore of a page with an open review (COL-038) invalidates approvals, as any edit does.
  9. Restoring a version older than the retention window is impossible because the snapshot is gone; the list says which versions are restorable before the click.
- **Data:** reads HIS-020; `history_restores(id, page_id, from_version, to_version, scope_json, actor_id, created_at)`, migration 041.
- **API and events:** `GET /api/pages/:id/history/:version`, `POST /api/pages/:id/history/:version/restore`; events `history.restored`.
- **UI:** version list, preview, compare view with filters, restore dialog with scope choice.
- **Repo placement:** `packages/core/src/history/diff.ts` (new), UI `apps/web/src/components/history/VersionList.tsx` and `CompareView.tsx` (new).
- **Dependencies:** HIS-020, HIS-025, HIS-026, COL-010.
- **Acceptance:**
  - [ ] Compare reports correct counts for added, removed, moved and changed blocks on a fixture.
  - [ ] Restore creates a new version and leaves the old ones intact.
  - [ ] A block-scoped restore is one undo step.
  - [ ] Restoring while others edit goes through the merge model and notifies them.
- **Test plan:** diff fixture tests; restore integration test with history assertions; two-client restore test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (version compare and restore described, dated).
- **Baseline:** [x] Built. UI `apps/web/src/components/history/VersionList.tsx` and `CompareView.tsx`; diff and block restore in `packages/core/src/history/diff.ts` (`diffVersions`, `wordDiff`) and `block-restore.ts` (`restoreSelectedBlocks`); read, diff and restore in `packages/db/src/repos/page-history.ts` (`listStoredPageHistory`, `getStoredPageVersion`, `diffStoredPageVersions`, `recordPageRestore`); routes `pages/[id]/history/route.ts`, `.../history/[version]/route.ts`, `.../history/[version]/restore/route.ts`, `.../history/[version]/pin/route.ts` and `.../history/diff/route.ts`.
- **Arabic and RTL:** Word-level diff must not split Arabic grapheme clusters; the compare view shows each block in its own direction and mirrors the two panes under RTL.

### HIS-022 History retention

- **Parent / sub-features:** parent HIS-020, children HIS-022.1
- **What it does:** Bounds how long versions are kept and how much space they may take, with a number the user can see.
- **Rules and edge cases:**
  1. Default retention is 90 days (proposal) or the last 200 versions per page (proposal), whichever is reached first.
  2. A local setting offers 30, 90, 365 days and forever, and states the storage cost of each in the settings row.
  3. Retention never removes a pinned version (HIS-027) and never removes the first snapshot of a page.
  4. Purging history runs in the same sweep as trash purge and reports the count and bytes freed.
  5. Lowering the retention window warns with the number of versions that will be deleted and requires confirmation.
  6. A page restored from a version older than the new window keeps that version as pinned automatically, so the restore is not immediately purged.
  7. Storage use per page is shown in the history panel, and a workspace total is shown in settings.
- **Data:** `history_settings(retention_days, max_versions_per_page)` in `user_settings` JSON; purge query over `page_snapshots`.
- **API and events:** `GET/PUT /api/settings/history`; event `history.purged` with counts and bytes.
- **UI:** retention setting with cost, storage use in the panel, lowering confirmation.
- **Dependencies:** HIS-020, HIS-005.
- **Acceptance:**
  - [ ] Purge respects pinned versions and the first snapshot.
  - [ ] Lowering retention warns with a count and needs confirmation.
  - [ ] Storage use matches the sum of snapshot bytes.
- **Test plan:** fake-clock purge test; setting change test; byte accounting test.
- **Sources:** none external. Competitor retention numbers are not adopted.
- **Arabic and RTL:** Storage sizes and day counts use locale formatting.
- **Baseline:** [x] Built. `packages/core/src/history/retention.ts` holds the policy rules; `getHistoryPolicy`, `planStoredPageRetention` and `applyStoredPageRetention` in `packages/db/src/repos/page-history.ts` read and enforce it; the routes are `apps/web/src/server/handlers/pages/[id]/history/retention/route.ts` and `apps/web/src/server/handlers/settings/history/route.ts`. The settings route exists but no settings view on main renders it yet, so the window can be read and changed over the API only.

### HIS-023 Version authors and attribution

- **Parent / sub-features:** parent HIS-020, children HIS-023.1
- **What it does:** Says who made each version, including edits by collaborators and by the assistant, so the history is an honest record.
- **Rules and edge cases:**
  1. A snapshot records the actor from the operation that triggered it, or a list of actors when several people edited within the window.
  2. When several actors contributed, the entry shows "Nour and 2 others" with a tooltip listing all of them.
  3. An assistant-applied edit (COL-047) is attributed to "assistant" with the human who accepted it named beside it.
  4. An imported page is attributed to the importing user with reason "import".
  5. A device-local snapshot taken while offline attributes the local user and is marked "made offline" until the device syncs.
  6. An unknown actor (an older payload without an author field) renders as "unknown" and is never guessed from the device name.
- **Data:** `author_id` and `actors_json` on `page_snapshots`.
- **API and events:** none beyond HIS-020.
- **UI:** author line and tooltip in the version list.
- **Dependencies:** HIS-020, COL-017.
- **Acceptance:**
  - [ ] Multi-actor windows list every actor.
  - [ ] Assistant edits show both the assistant and the accepting user.
  - [ ] Missing authors render as unknown, never guessed.
- **Test plan:** unit tests over synthetic snapshot metadata; UI check of the tooltip.
- **Sources:** none external.
- **Arabic and RTL:** Names use `dir="auto"`. The "and N others" string uses locale plural rules.
- **Baseline:** [~] Half built. `page_snapshots.authorId` exists in `packages/db/src/schema.ts` and defaults to `'local'`, and `packages/core/src/history/list-view.ts` has `authorDisplay` and `authorLabel`, but `apps/web/src/components/history/VersionList.tsx` renders time, reason and size and no author, and no caller passes a real actor id yet, so every row currently reads as local.

### HIS-024 Snapshot storage format and repair

- **Parent / sub-features:** parent HIS-020, children HIS-024.1
- **What it does:** Defines the on-disk shape of a snapshot well enough to rebuild a page years later, and how to repair a broken chain.
- **Rules and edge cases:**
  1. A full snapshot stores blocks in the documented block JSON with stable ids, order and properties, plus a schema version.
  2. A delta stores changed blocks, inserted blocks, deleted block ids and the parent version, with the same schema version.
  3. Each snapshot stores a SHA-256 checksum over its canonical JSON and its byte size.
  4. Reading a chain verifies each checksum; the first failure marks the chain broken from that point and the reader falls back to the last good snapshot.
  5. A repair pass can rebuild a broken chain by taking the nearest earlier full snapshot and replaying deltas until the break, then rewriting the remaining deltas against a fresh full snapshot.
  6. A schema version older than the current one is migrated on read through the existing migration chain, not by refusing to open history.
  7. A snapshot larger than 8 MB (proposal) is split by block groups with a manifest, so one huge page does not break the write path.
- **Data:** `page_snapshots` columns from HIS-020 plus `schema_version`.
- **API and events:** `POST /api/pages/:id/history/repair` (internal); event `history.repaired`.
- **UI:** a "history needs repair" notice with a repair action, shown only when a read failed.
- **Dependencies:** HIS-020, HIS-021.
- **Acceptance:**
  - [ ] Checksum verification catches a mutated byte.
  - [ ] Repair rebuilds a chain broken at version 30 of 60 and later reads succeed.
  - [ ] An older schema version opens through the migration chain.
  - [ ] A snapshot over 8 MB is split and reads back whole.
- **Test plan:** corruption and repair tests; migration fixture test; large page test.
- **Sources:** none external.
- **Arabic and RTL:** Canonical JSON keeps text as stored; no normalization changes Arabic characters or diacritics, so a round trip is lossless.
- **Baseline:** [~] Half built. The format exists: `page_snapshots` carries `schemaVersion`, `contentHash`, `checksum` and `bytes` (`packages/db/src/schema.ts`), and `packages/db/src/repos/page-history.ts` writes and reads it. The repair and verify path is not on main: nothing checks a stored checksum against the row, so a damaged snapshot is only detected when a decode fails. `backup.ts` keeps `BACKUP_VERSION = 1` and its table-order merge, which is a different format.

### HIS-025 Diff rules

- **Parent / sub-features:** parent HIS-021, children HIS-025.1 to HIS-025.2
- **What it does:** Makes "what changed" precise and cheap: block identity first, word diff inside changed text, moves detected, formatting separated.
- **Rules and edge cases:**
  1. Blocks are matched by block id across versions. A block present in both with different content is "changed"; present only in the newer is "added"; only in the older is "removed".
  2. A removed block and an added block with identical content and a different id is reported as a move when the count of such pairs is small (proposal up to 50 pairs); above that it reports removals and additions, because guessing moves at scale is wrong more often than right.
  3. Text diff inside a changed block is word-level for Latin scripts and character-level for scripts without spaces, chosen per block by script detection.
  4. Whitespace-only and formatting-only changes are grouped and hidden behind a "show formatting" toggle.
  5. Database rows are diffed per field and reported in a separate section, never mixed with block counts.
  6. The diff is computed on demand and cached per version pair for 10 minutes (proposal).
  7. A diff over 5,000 changed blocks (proposal) returns a summary with counts and offers a download instead of rendering.
  8. The diff never mutates either version and never writes to the page.
- **Data:** `diff_cache(key, result_json, created_at)` local, purgeable; or in-memory only, decided at implementation.
- **API and events:** `GET /api/pages/:id/history/diff?from=&to=`.
- **UI:** diff view with sections and toggles, summary for huge diffs.
- **Dependencies:** HIS-021.
- **Acceptance:**
  - [ ] Move detection reports a re-identified block as a move under 50 pairs.
  - [ ] Arabic text diffs at character level and does not split a grapheme.
  - [ ] Formatting-only changes hide behind the toggle.
  - [ ] A huge diff returns a summary and a download.
- **Test plan:** diff fixture tests per rule; performance test at 5,000 blocks; Arabic fixture.
- **Sources:** none external.
- **Arabic and RTL:** The character-level rule for scripts without spaces exists for Arabic; the fixture includes diacritics and tatweel.
- **Baseline:** [x] Built. `packages/core/src/history/diff.ts` (`diffVersions`, `wordDiff`), with the view rules in `list-view.ts` (`changeMarks`, `hiddenUnchanged`, `isNoChange`, `propertyChanges`) and the formatting-only label and grapheme handling added since.

### HIS-026 Restore semantics

- **Parent / sub-features:** parent HIS-021, children HIS-026.1
- **What it does:** Nails down what restore means in every case, so "restore" never quietly deletes work or half-applies.
- **Rules and edge cases:**
  1. Restore is additive: it writes a new version equal to the chosen one, and every version after it stays in history.
  2. Whole-page restore replaces the page body and properties; it does not touch comments, suggestions, permissions or sharing.
  3. Block-scoped restore replaces only the selected blocks and their descendants, and leaves the rest of the page as it is now.
  4. Restoring a page that is currently in the trash restores the page from the trash first, then applies the version (HIS-003).
  5. Restore is refused when the user lacks write access, and the refusal names the missing capability (COL-031).
  6. A restore of a version whose blocks reference deleted attachments restores the block with a "missing attachment" placeholder and lists the missing assets in the result.
  7. The restore result reports blocks added, replaced and removed, and the new version number.
  8. Restore is one undo step for the whole page case and one per block selection for the partial case.
- **Data:** `history_restores` from HIS-021 plus result counts.
- **API and events:** restore route from HIS-021.
- **UI:** restore dialog with scope, result summary, missing attachment list.
- **Dependencies:** HIS-021, HIS-006, COL-031.
- **Acceptance:**
  - [ ] Whole-page restore leaves later versions intact.
  - [ ] Block-scoped restore touches only the selection and its descendants.
  - [ ] A restore with missing attachments lists them and inserts placeholders.
  - [ ] A refused restore names the missing capability.
- **Test plan:** integration tests per rule; attachment fixture; permission test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (restore scope described).
- **Baseline:** [x] Built. `recordPageRestore` in `packages/db/src/repos/page-history.ts` writes the restore as a new version, `restoreSelectedBlocks` in `packages/core/src/history/block-restore.ts` handles the block scope, and `apps/web/src/server/handlers/pages/[id]/history/[version]/restore/route.ts` is the route. Restoring a page that is in the trash still does not restore it from the trash first.
- **Arabic and RTL:** Restored blocks keep their stored direction attributes; the result summary is translated.

### HIS-027 Named and pinned versions

- **Parent / sub-features:** parent HIS-021, children HIS-027.1
- **What it does:** Lets a user mark a version as important, name it, and keep it past the retention window.
- **Rules and edge cases:**
  1. Any user with write access can name a version (60 characters, proposal) and pin it.
  2. A pinned version is exempt from purge and from the version count cap.
  3. A page can have at most 20 pinned versions (proposal); over that the oldest pin must be released first.
  4. Names are editable and the rename is recorded in the activity log, while the version content never changes.
  5. A pinned version can be exported as JSON or Markdown without restoring it.
  6. Unpinning returns the version to normal retention rules and the UI states when it will be purged.
  7. Deleting a page deletes its pins with the page, and restoring the page restores them.
- **Data:** `version_pins(id, page_id, version, name, pinned_by, created_at)` or `pinned` and `name` columns on `page_snapshots`, migration 041.
- **API and events:** `POST /api/pages/:id/history/:version/pin`, `DELETE .../pin`.
- **UI:** pin action, name field, pinned section at the top of the list.
- **Dependencies:** HIS-020, HIS-022, COL-051.
- **Acceptance:**
  - [ ] A pinned version survives a purge that removes everything else.
  - [ ] The 21st pin is refused with a stated reason.
  - [ ] Export of a pinned version needs no restore.
- **Test plan:** purge test with pins; cap test; export test.
- **Sources:** none external.
- **Baseline:** [x] Built for pinning and naming. `pinStoredPageVersion` and `unpinStoredPageVersion` in `packages/db/src/repos/page-history.ts`, the `pinned` and `name` columns on `page_snapshots`, the routes `pages/[id]/history/[version]/pin/route.ts`, and the pin controls in `apps/web/src/components/history/VersionList.tsx`. Retention never removes a pinned version: `packages/core/src/history/retention.ts`.
- **Arabic and RTL:** Version names use `dir="auto"`.

### HIS-028 Database and row history

- **Parent / sub-features:** parent HIS-020, children HIS-028.1 to HIS-028.2
- **What it does:** Gives database rows the same recovery as pages: what a cell held, who changed it, and how to put it back.
- **Rules and edge cases:**
  1. Every cell change writes a row history entry with field, old value, new value, actor and time, in one row per changed field.
  2. A row history view lists changes newest first with a filter per field.
  3. Restoring a cell value is one operation and one undo step, and writes a new history entry rather than deleting the old one.
  4. Bulk edits write one history entry per row with a shared operation id, and the view groups them as one change.
  5. Property schema changes (add, rename, retype, delete) are recorded separately and are recovered through the schema trash (HIS-009, HIS-080), not through row history.
  6. View changes (filter, sort, group) are recorded with the view definition diff and restored by the same route.
  7. Row history retention follows HIS-022 and is capped at 100 entries per row (proposal), keeping the oldest entry always.
  8. A cell value that is itself large (a long text block) is stored by reference to the page snapshot when it exceeds 4 KB (proposal).
- **Data:** `row_history(id, table_id, row_key, field, old_json, new_json, op_id, actor_id, created_at)`, migration 042; index on `(row_key, created_at)`.
- **API and events:** `GET /api/databases/:id/rows/:key/history`, `POST .../restore-cell`; events `row.history.recorded`.
- **UI:** row history panel, field filter, restore cell action.
- **Dependencies:** HIS-020, HIS-022, DBS-001.
- **Acceptance:**
  - [ ] Each cell change writes one entry per changed field.
  - [ ] Restoring a cell writes a new entry and is one undo step.
  - [ ] A bulk edit groups as one change with a shared op id.
  - [ ] The oldest entry per row is never purged.
- **Test plan:** unit tests for recording and grouping; restore test; retention test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (type-specific conflicts and restore described).
- **Baseline:** [ ] No row history.
- **Arabic and RTL:** Values render with `dir="auto"` per field. Dates use the interface locale.

### HIS-029 Activity log

- **Parent / sub-features:** parent HIS-020, children HIS-029.1 to HIS-029.2
- **What it does:** One append-only record of who did what, where and when, used by trash, sharing, roles, reviews and sync, with no content bodies.
- **Rules and edge cases:**
  1. An entry has `{actorId, actionCode, targetType, targetId, pageId?, summary, metaJson, createdAt}` and never stores full text content.
  2. `actionCode` is a closed enum (for example `page.delete`, `member.invite`, `role.change`, `review.approved`, `key.rotated`, `history.restored`, `trash.purged`). A new action must add a code, a label and a translation key in the same change.
  3. The log is append-only. No entry is edited or deleted, and retention is 90 days (proposal) with a purge that drops whole days.
  4. Views: workspace, page, member and my activity. Each filter is a query, not a separate store.
  5. Only users with the matching capability see workspace and member views (owner and admin), while a member sees their own actions and page activity for pages they can read.
  6. Summaries are generated from the code and metadata at render time, in the interface locale, so a log entry reads correctly in Arabic and English.
  7. The log is exportable as CSV with ids and timestamps for an admin, and never includes comment bodies, page text or file contents.
  8. The log is local-first: entries write locally and sync as append-only rows, merging by union like other event tables.
- **Data:** `activity_log(id, actor_id, action_code, target_type, target_id, page_id, meta_json, created_at)`, migration 043; append-only, in the union-merge set of `packages/db/src/sync.ts`.
- **API and events:** `GET /api/activity?scope=&cursor=`, `GET /api/activity/export.csv`.
- **UI:** activity page with filters, page activity tab, member activity in admin.
- **Repo placement:** core `packages/core/src/activity/index.ts` (new) with the code enum and label map, repo `packages/db/src/repos/activity.ts` (new).
- **Dependencies:** HIS-020, COL-031, COL-021.
- **Acceptance:**
  - [ ] Every action code has a label and a translation key, checked by a test.
  - [ ] No entry contains page text or comment bodies, checked by a writer test.
  - [ ] A member cannot read the workspace view, checked by a handler test.
  - [ ] Entries merge by union across devices with no duplicates.
- **Test plan:** code coverage test; writer content test; permission tests; three-device union test.
- **Sources:** none external.
- **Baseline:** [~] `notification-center` keeps an append-only notification log, and `xp_events` and similar tables are append-only. No general activity log.
- **Arabic and RTL:** Summaries are composed from translated fragments with names in `dir="auto"` spans, so an Arabic sentence with a Latin name keeps order. CSV exports UTF-8 with a byte order mark so Excel reads Arabic correctly.
