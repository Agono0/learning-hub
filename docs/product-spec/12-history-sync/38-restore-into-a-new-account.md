# 12.38 Restoring a backup into a new account

**Status:** reachable - `apps/web/src/server/handlers/backup/route.ts` exists and the import graph reaches it; `packages/core/tests/comments-anchor-remap.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `BackupFile` (`packages/db/src/backup.ts:29`), `backupAll` (:213), `inspectBackup` (:260), `restoreAll` (:313), `WholeBackupManifest` (`packages/db/src/backup-manifest.ts:31`), `IDENTIFYING_KEYS` and `findIdentifiers` (`packages/db/src/backup-file.ts:45` and :56, with ENC-050 rule 3 in its header), `mergeBackup` (`packages/db/src/sync.ts:725`) and the device-local table list at :233-240, `mergeBackupLogged` and `MergeReport` (`packages/db/src/sync-report.ts:214` and :14), the restore route (`apps/web/src/server/handlers/backup/route.ts`), HIS-050 (a backup contains everything needed to rebuild), HIS-051 (backup file version and restore chain), HIS-053 (restore preview), HIS-075 (first sync or restore is a one-way choice). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member with a broken device and no signed-in account, or someone moving from a trial account, restores a backup file into a fresh account. Nothing states what a restore into a different account does to authorship, workspace membership or shared content. These entries state it.

### HIS-440 A backup knows which account made it

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-440.1 to HIS-440.3
- **What it does:** Records the account and device in the backup header and states what a restore does when they differ.
- **Rules and edge cases:**
  1. The header holds the account id, the device label, the app version and the backup time.
  2. A restore into the same account proceeds without a warning.
  3. A restore into a different account requires an explicit choice: restore as a new copy, or refuse.
  4. Restore as a new copy rewrites every author reference to the new account and keeps the original names as text.
  5. A backup whose header is missing is treated as a different account.
  6. A test asserts the header fields and the two paths.
- **Data:** header fields in the backup file; no new table.
- **API and events:** `POST /api/backups/restore` with a mode; event `backup.restored`.
- **UI:** a restore screen naming the account in the file and the current account.
- **Repo placement:** `packages/core/src/backup/header.ts` (new); `packages/db/src/backup.ts`.
- **Dependencies:** HIS-050, HIS-051, HIS-053.
- **Acceptance:**
  - [ ] The header holds four fields.
  - [ ] A same-account restore has no warning.
  - [ ] A different account requires a choice.
  - [ ] A missing header is treated as different.
- **Test plan:** unit tests per path; a header test; a missing-header test.
- **Sources:** none external.
- **Baseline:** [~] The envelope records a version, a time, the tables and a checksum, and nothing that identifies the account, deliberately. `BackupFile` (`packages/db/src/backup.ts:29`) has `version`, `exportedAt`, `tables` and an optional `checksum`; `WholeBackupManifest` (`packages/db/src/backup-manifest.ts:31`) adds `schemaVersion`, `createdAt` and `tableCounts`. ENC-050 rule 3, stated in the header of `packages/db/src/backup-file.ts`, says the document carries no device id, account id or host name, and `findIdentifiers` (:56) reports any top-level or manifest key that would identify the author, with `IDENTIFYING_KEYS` (:45) naming `deviceId`, `accountId`, `host`, `userId` and `email`. This entry's rule 1 asks for the account and the device in the header, which contradicts that rule. **Decision owed, not resolved here:** the conflict between this entry's rule 1 and ENC-050 rule 3 stands in both directions and is left to the lead.
- **Arabic and RTL:** Device labels keep their own direction; times follow the learner's calendar setting.

### HIS-441 Workspaces in a backup from another account

- **Parent / sub-features:** parent HIS-440, children HIS-441.1 to HIS-441.2
- **What it does:** States what happens to a backed-up workspace whose members are other people.
- **Rules and edge cases:**
  1. A workspace in the backup is restored as a new workspace owned by the restoring account.
  2. Member rows are not restored; the new workspace has one member.
  3. Content keeps the recorded author names as text, marked as former members.
  4. Channel subscriptions are restored as subscriptions, not as ownership (HIS-127).
  5. Shared links and guest access are not restored, because they point at the old workspace.
  6. A test asserts one member after the restore and the stored author names.
- **Data:** none.
- **API and events:** restore path; no new event.
- **UI:** the restore preview lists workspaces with their member counts from the file.
- **Repo placement:** `packages/core/src/backup/workspaces.ts` (new).
- **Dependencies:** HIS-440, HIS-127, HIS-294.
- **Acceptance:**
  - [ ] A workspace restores as a new one.
  - [ ] Only the restoring account is a member.
  - [ ] Author names are kept as text.
  - [ ] Guest access is not restored.
- **Test plan:** unit tests over the restore; a member-count test; a link test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists, and the two restore modes differ. `restoreAll` (`packages/db/src/backup.ts:313`) reinserts every row with its explicit id, so a file from another account brings its own `workspace_members` rows verbatim. Merge mode skips those tables: the device-local list in `packages/db/src/sync.ts:233-240` names `workspaces`, `workspace_members`, `workspace_roles` and `workspace_invites`, with the comment that mirroring membership from another device would double-seat a person or resurrect a revoked invite. Neither mode produces a one-member workspace. **Owed, not built:** the one-member-workspace rule in this entry has no implementation in either mode, and it is listed as owed rather than assumed.
- **Arabic and RTL:** Author names keep their own direction.

### HIS-442 Content that cannot move accounts

- **Parent / sub-features:** parent HIS-440, children HIS-442.1 to HIS-442.2
- **What it does:** States which records are dropped or rewritten on a cross-account restore, so nothing points at a member who is not there.
- **Rules and edge cases:**
  1. Dropped: notifications, sync conflict records, device rows, session tokens and delegations.
  2. Rewritten: author references, ownership of pages and decks, and preference rows.
  3. Kept as text: attribution names, review actors and version authors.
  4. Kept as records: versions, comments, activity entries and attachment metadata.
  5. A dropped record's count appears in the restore summary.
  6. A test asserts the four groups and the summary counts.
- **Data:** none.
- **API and events:** restore path; no new event.
- **UI:** the restore summary lists dropped and rewritten counts.
- **Repo placement:** `packages/core/src/backup/remap.ts` (new).
- **Dependencies:** HIS-440, HIS-441, HIS-442.
- **Acceptance:**
  - [ ] The four groups behave as stated.
  - [ ] Author references are rewritten.
  - [ ] Attribution names are kept as text.
  - [ ] Dropped counts appear in the summary.
- **Test plan:** unit tests per group; a summary test.
- **Sources:** none external.
- **Baseline:** [ ] No remapping rules exist, and no function in the tree rewrites an author reference. A grep for `function remap|reattribute|rewriteAuthor` over `packages` and `apps` returns `remapAnchor` and `remapAnchors` (`packages/core/src/comments/anchor-remap.ts:45`, :79), `remapFilter` (`packages/core/src/databases/json-transfer.ts:243`) and `remapShortcut` (`packages/core/src/platform-input/shortcuts.ts:55`), none of them about authors (control: the same kind of grep finds `MergeReport` twelve times in `packages/db/src/sync-report.ts`).
- **Arabic and RTL:** Attribution names keep their own direction; counts use Western digits.

### HIS-443 A cross-account restore is one-way

- **Parent / sub-features:** parent HIS-440, children HIS-443.1 to HIS-443.2
- **What it does:** States that a cross-account restore never merges with existing content in the target account and never deletes it.
- **Rules and edge cases:**
  1. The restore adds content and never deletes or overwrites existing content in the target account.
  2. A name collision adds a suffix and records the rename.
  3. The restore is refused if the target account already holds a workspace with the same id from the same file.
  4. The choice between restore and sync is presented once, and a restore disables sync for the session (HIS-075).
  5. The restore cannot be undone as a whole; it is reversed by deleting what it created, which is listed.
  6. A test asserts no overwrite and the one-time choice.
- **Data:** restore run id on created rows; no new table.
- **API and events:** restore path; event `backup.restored`.
- **UI:** a confirmation stating that nothing existing is changed.
- **Repo placement:** `packages/core/src/backup/one-way.ts` (new).
- **Dependencies:** HIS-440, HIS-075, HIS-053.
- **Acceptance:**
  - [ ] Nothing existing is overwritten.
  - [ ] A collision adds a suffix and is recorded.
  - [ ] A repeat of the same file is refused.
  - [ ] The sync-or-restore choice is shown once.
- **Test plan:** unit tests per rule; a collision test; a repeat test.
- **Sources:** none external.
- **Baseline:** [ ] No one-way rule exists, and the default restore is the opposite of rule 1. `restoreAll` (`packages/db/src/backup.ts:313`) truncates every schema table and reinserts the file's rows, and tables missing from the file are emptied, so the default `mode=replace` deletes and overwrites by design. The non-destructive path is separate and must be asked for: `?mode=merge` runs `mergeBackupLogged` (`packages/db/src/sync-report.ts:214`) over `mergeBackup` (`packages/db/src/sync.ts:725`). This entry's rule 1 describes merge mode, not restore mode, so the file has to say which one it means. **Behaviour stands as it is:** the destructive default is recorded, not changed, and the choice between a destructive restore and a non-destructive merge is the lead's.
- **Arabic and RTL:** The confirmation sentence is Arabic-ready.

### HIS-444 Telling the member what the restore produced

- **Parent / sub-features:** parent HIS-440, children HIS-444.1 to HIS-444.2
- **What it does:** Summarizes the restore in counts by kind, with the renamed and dropped items listed.
- **Rules and edge cases:**
  1. The summary holds counts for workspaces, pages, decks, comments, versions and attachments.
  2. Renamed items are listed with their old and new names.
  3. Dropped records are counted by kind.
  4. The summary is kept in the account's own history for 30 days (proposal).
  5. A partial restore states which kinds completed and which did not.
  6. A test asserts the counts and the partial state.
- **Data:** restore summary rows; no new table.
- **API and events:** restore path writes the summary.
- **UI:** a summary screen with counts and two lists.
- **Repo placement:** `packages/core/src/backup/summary.ts` (new).
- **Dependencies:** HIS-440, HIS-443, HIS-203.
- **Acceptance:**
  - [ ] Six kinds are counted.
  - [ ] Renames are listed with both names.
  - [ ] The summary lasts 30 days.
  - [ ] A partial restore says which kinds completed.
- **Test plan:** unit tests over the summary; a partial test; a retention test.
- **Sources:** none external; the 30-day window is our proposal.
- **Baseline:** [~] A summary exists for merges and not for restores. `MergeReport` (`packages/db/src/sync-report.ts:14`) holds `tablesProcessed`, `inserted`, `updated`, `tombstoned`, `rescheduledCards` and a per-table `details`, written by `recordMergeReport` (:78) and read by `listMergeReports` (:133), with `MERGE_REPORT_KEEP = 200` rows kept (:31). A restore returns `RestoreResult` (`packages/db/src/backup.ts:301`), which is only `{ tables, rows }`: no counts by kind, no renames, no dropped records, and no retention rule for a restore.
- **Arabic and RTL:** Counts use Western digits; names keep their own direction.

### HIS-445 Restoring into an account that already has content

- **Parent / sub-features:** parent HIS-440, children HIS-445.1 to HIS-445.2
- **What it does:** States the interaction between a restore and existing content, including links and search.
- **Rules and edge cases:**
  1. Links inside restored content point at restored pages by id, and a link whose target was dropped becomes broken (HIS-323).
  2. Search indexes restored content on the next index pass, and the summary states that indexing is pending.
  3. A restored page does not inherit a review date from the file if the file has none.
  4. Duplicate detection lists restored pages that match existing ones, without merging (COL-364).
  5. A restored attachment is fetched lazily like any other (HIS-242).
  6. A test asserts the broken-link case and the pending-index statement.
- **Data:** none.
- **API and events:** restore path; no new event.
- **UI:** the summary states pending indexing and lists duplicates.
- **Repo placement:** `packages/core/src/backup/existing.ts` (new).
- **Dependencies:** HIS-440, HIS-323, COL-364, HIS-242.
- **Acceptance:**
  - [ ] Restored links resolve by id.
  - [ ] A dropped target becomes a broken link.
  - [ ] Indexing is stated as pending.
  - [ ] Duplicates are listed and not merged.
- **Test plan:** unit tests per rule; a link test; an index statement test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for restoring into an account that already holds content. The tree has a preview, `inspectBackup` (`packages/db/src/backup.ts:260`), served by `?action=inspect` in `apps/web/src/server/handlers/backup/route.ts`, and the two modes. Neither compares restored content with existing content, and nothing states that indexing is pending.
- **Arabic and RTL:** The pending-index statement is Arabic-ready.
