# 12.32 Versions of a replaced file

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against the file store: `workspace_files` (id, workspaceId, name, mime, bytes, hash, createdAt, deletedAt) and `workspace_file_blobs` (hash primary key, bytes, dataBase64, createdAt) in `packages/db/src/schema.ts` (:4403), and the repo functions in `packages/db/src/repos/vault.ts` (`storeWorkspaceFile` at :138, `readWorkspaceFile` at :163, `deleteWorkspaceFile` at :191, `renameWorkspaceFile` at :216, `listFileUsage` at :250, `exportStoredVault` at :425), COL-114 (replacing a file), COL-115 (deleting an attachment), HIS-240 (attachment metadata), HIS-241 (content hash identity), HIS-021 (view, compare and restore a version). Correction to the earlier header: `task_attachments` (`packages/db/src/schema.ts:2596`) is the SP task attachment table, files, URLs and shell commands on a task, and is not the file store this file is about. No `attachment_versions` table and no replacement record exist anywhere in `packages` or `apps`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Replacing a file today overwrites the pointer. The earlier file is gone with no record, so a member who replaced a syllabus by mistake has nothing to go back to. These entries keep replaced files as versions with a stated cost and a stated lifetime.

### HIS-380 A replacement keeps the earlier file

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-380.1 to HIS-380.3
- **What it does:** Makes replacing a file create a new version on the same attachment, keeping the earlier object reachable.
- **Rules and edge cases:**
  1. A replacement adds a version row with the new hash, size, name and the actor.
  2. The earlier object is kept and its refcount stays above zero while the version exists.
  3. The attachment row points at the newest version, and each version points at its object.
  4. A replacement with identical bytes writes no version and says the file is unchanged.
  5. A replacement keeps the attachment id, so links and references keep working.
  6. A test asserts one version row per real change and none for identical bytes.
- **Data:** `attachment_versions` (id, attachment_id, sha256, byte_size, name, actor, at); migration: `attachment_versions` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `POST /api/attachments/:id/versions`; event `attachment.replaced`.
- **UI:** a replace action and a version count on the attachment chip.
- **Repo placement:** `packages/core/src/attachments/versions.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** HIS-240, HIS-241, COL-114.
- **Acceptance:**
  - [ ] A replacement writes one version row.
  - [ ] The earlier object stays stored.
  - [ ] Identical bytes write nothing.
  - [ ] The attachment id is unchanged.
- **Test plan:** unit tests over the write; an identical-bytes test; an id test.
- **Sources:** none external.
- **Baseline:** [ ] No replacement path exists. `storeWorkspaceFile` (`packages/db/src/repos/vault.ts:138`) inserts a file row, `deleteWorkspaceFile` (`:191`) marks it deleted, `renameWorkspaceFile` (`:216`) changes the name and the mime type only, and nothing anywhere updates `hash`, so replacing a file is a delete and a new upload. The earlier row is gone from the live list and no version row records what it pointed at.
- **Arabic and RTL:** File names keep their own direction; the version count uses Western digits.

### HIS-381 Which version a reader sees

- **Parent / sub-features:** parent HIS-380, children HIS-381.1 to HIS-381.2
- **What it does:** States that every reader sees the newest version and how a reader reaches an earlier one.
- **Rules and edge cases:**
  1. The attachment opens at the newest version for every member.
  2. The version list shows date, size and actor for each version, newest first.
  3. A member may open an earlier version read-only; opening it does not change what others see.
  4. A device that has an older version cached shows a line that a newer version exists.
  5. A version list is visible to anyone who can open the attachment (COL-112).
  6. A test asserts the default version and the read-only earlier view.
- **Data:** reads version rows; no new table.
- **API and events:** `GET /api/attachments/:id/versions`.
- **UI:** a version list inside the attachment panel.
- **Repo placement:** `packages/core/src/attachments/versions.ts`; components in `apps/web/src/components/`.
- **Dependencies:** HIS-380, COL-112, HIS-242.
- **Acceptance:**
  - [ ] The newest version is the default.
  - [ ] Earlier versions open read-only.
  - [ ] A stale cache shows one line.
  - [ ] The list follows open permission.
- **Test plan:** unit tests over the default; a read-only test; a cache test.
- **Sources:** none external.
- **Baseline:** [ ] A file has one hash and no versions: `readWorkspaceFile` (`packages/db/src/repos/vault.ts:163`) resolves the row's `hash` to its blob in `workspace_file_blobs`, so there is no version to list and no earlier version to open.
- **Arabic and RTL:** Dates follow the learner's calendar setting; names keep their own direction.

### HIS-382 Restoring an earlier file version

- **Parent / sub-features:** parent HIS-380, children HIS-382.1 to HIS-382.2
- **What it does:** Lets a member make an earlier version current again, as a new version rather than a rewrite of history.
- **Rules and edge cases:**
  1. Restoring an earlier version creates a new version pointing at the older object.
  2. The restore records the actor and the version it restored from.
  3. Restoring does not delete the version it replaced.
  4. A restore on a file with a missing object is refused, with the missing state named (HIS-243).
  5. Restoring an attachment used in a shared link does not change the link, which follows the newest version (HIS-384).
  6. A test asserts a new version row and that the replaced one remains.
- **Data:** none beyond version rows.
- **API and events:** `POST /api/attachments/:id/versions/:versionId/restore`; event `attachment.version_restored`.
- **UI:** a restore action per version with a confirmation.
- **Repo placement:** `packages/core/src/attachments/versions.ts`.
- **Dependencies:** HIS-380, HIS-381, HIS-243, HIS-384.
- **Acceptance:**
  - [ ] A restore creates a new version.
  - [ ] The replaced version remains.
  - [ ] A missing object refuses the restore.
  - [ ] A shared link follows the newest version.
- **Test plan:** unit tests over the restore; a missing-object test; a link test.
- **Sources:** none external.
- **Baseline:** [ ] No restore path exists for a file. The three mutations are `storeWorkspaceFile` (`packages/db/src/repos/vault.ts:138`), `deleteWorkspaceFile` (`:191`) and `renameWorkspaceFile` (`:216`), and none of them changes which blob a file points at.
- **Arabic and RTL:** The confirmation sentence is Arabic-ready.

### HIS-383 What kept versions cost

- **Parent / sub-features:** parent HIS-380, children HIS-383.1 to HIS-383.2
- **What it does:** States the storage cost of kept versions, the limit on how many are kept and how old ones are dropped.
- **Rules and edge cases:**
  1. Kept versions count against storage and appear in the growth view (HIS-271).
  2. At most 10 versions are kept per attachment; the 11th replacement drops the oldest (proposal).
  3. A dropped version's object is deleted when no other row points at its hash (HIS-245).
  4. A version referenced by a page version snapshot is kept even past the limit, until that snapshot expires.
  5. The attachment panel states how many versions are kept and the limit.
  6. A test asserts the 10-version limit and that a referenced version survives it.
- **Data:** none beyond version rows and refcounts.
- **API and events:** written by the replacement path; event `attachment.version_dropped`.
- **UI:** a line stating the kept count and the limit.
- **Repo placement:** `packages/core/src/attachments/versions.ts`; purge in `apps/worker/src/attachment-purge.ts`.
- **Dependencies:** HIS-380, HIS-245, HIS-271, HIS-020.
- **Acceptance:**
  - [ ] Versions count against storage.
  - [ ] The 11th replacement drops the oldest.
  - [ ] A referenced version survives the limit.
  - [ ] The limit is stated in the panel.
- **Test plan:** unit tests over the limit; a reference test; a storage test.
- **Sources:** none external; the 10-version limit is our proposal.
- **Baseline:** [ ] No kept versions exist, so nothing counts against storage for replacements, and no object is ever dropped either: blobs live in `workspace_file_blobs` (`packages/db/src/schema.ts:4403`) keyed by hash, and `deleteWorkspaceFile` (`packages/db/src/repos/vault.ts:191`) marks the file deleted without touching its blob. `listFileUsage` (`:250`) can find a file no page or canvas uses, and nothing deletes one.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms.

### HIS-384 Replacement and shared links

- **Parent / sub-features:** parent HIS-380, children HIS-384.1 to HIS-384.2
- **What it does:** States what a person holding a shared link sees after a file is replaced.
- **Rules and edge cases:**
  1. A shared link opens the newest version at the time of opening.
  2. A link cannot be pinned to an older version; a member shares a specific version by downloading it.
  3. A replacement does not change the link token and does not notify the recipient.
  4. A link whose attachment was deleted shows the missing state, not the last version (COL-223).
  5. A link with an expiry keeps its expiry through a replacement.
  6. A test asserts the newest version and the missing state after deletion.
- **Data:** none.
- **API and events:** link resolution reads the newest version.
- **UI:** none beyond the link page.
- **Repo placement:** `packages/core/src/attachments/links.ts` (new).
- **Dependencies:** HIS-380, COL-223, COL-117.
- **Acceptance:**
  - [ ] The newest version opens.
  - [ ] A link cannot pin an older version.
  - [ ] Deletion shows the missing state.
  - [ ] Expiry survives a replacement.
- **Test plan:** unit tests over resolution; a deletion test; an expiry test.
- **Sources:** none external.
- **Baseline:** [ ] Nothing resolves a shared link to a file version, because there are no versions: the only reader is `readWorkspaceFile` (`packages/db/src/repos/vault.ts:163`), which reads the row's current hash.
- **Arabic and RTL:** The link page inherits the file name's direction.

### HIS-385 Replacement history in export and backup

- **Parent / sub-features:** parent HIS-380, children HIS-385.1 to HIS-385.2
- **What it does:** Carries file versions in a backup and lists replacements in an export, so the record of what changed is portable.
- **Rules and edge cases:**
  1. A backup includes version rows and the objects they point at, subject to the backup size cap.
  2. An export lists each replacement with date, size and actor, and includes only the newest file.
  3. A backup that omits an older object states the count it omitted.
  4. A restore keeps version rows and verifies each object against its hash (HIS-244).
  5. A restore never makes an older version current.
  6. A test asserts the omitted count and that a restore does not change the current version.
- **Data:** backup manifest section `attachment_versions`.
- **API and events:** backup and export routes.
- **UI:** export options list the section with a count.
- **Repo placement:** `packages/db/src/backup.ts`; export module in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-380, HIS-244, HIS-050, HIS-051.
- **Acceptance:**
  - [ ] A backup carries version rows.
  - [ ] An export lists replacements and only the newest file.
  - [ ] Omitted objects are counted.
  - [ ] A restore changes no current version.
- **Test plan:** unit tests over backup and restore; an export test; a count test.
- **Sources:** none external.
- **Baseline:** [ ] Replacements leave no record, so backups and exports carry none: `exportStoredVault` (`packages/db/src/repos/vault.ts:425`) exports the vault as it stands, with one hash per file and no version rows to carry.
- **Arabic and RTL:** Section headings are Arabic-ready; names keep their own direction.
