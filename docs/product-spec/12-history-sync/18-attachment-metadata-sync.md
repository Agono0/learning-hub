# 12.18 Attachment metadata across devices

**Status:** reachable - `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/tasks-readonly-routes-safety.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`task_attachments` with `type` of `'file' | 'url' | 'command'`, `value`, `title`, `created_at`; no size, no hash, no fetch state), `packages/db/src/sync.ts` (`sha:` prefix used as a blob identity), `packages/core/src/share-channels/engine.ts` (per-version `checksum`, `MAX_ITEM_CONTENT_BYTES`), `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts`, COL-110 to COL-117 and HIS-030 (sync and conflicts). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An attachment is a row with a value and a title. Two devices that hold the same file have no way to tell, a file that never arrived looks the same as one that did, and a backup restores a pointer without knowing whether the bytes exist. These entries give attachment metadata a synced shape and a state the learner can read.

### HIS-240 Attachment metadata is part of the synced record

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-240.1 to HIS-240.4
- **What it does:** Records, per attachment, what it is, how big it is, what it hashes to and where its bytes live, so any device can decide what it can show.
- **Rules and edge cases:**
  1. Every attachment row carries kind (`file`, `url`, `command`), byte size (0 for a URL), content hash for files, mime type, a display name and a created time.
  2. The hash is computed over the stored bytes, not over the file name, so a renamed file keeps its identity.
  3. A row is written before its bytes finish uploading, in state `pending`, so a crash leaves a visible pending attachment rather than a missing one.
  4. Metadata syncs on its own; bytes are fetched later per device (HIS-242).
  5. A URL attachment carries no hash and no size, and its state is always `linked`.
  6. A command attachment is text and is stored inline, with its length as its size.
  7. Metadata merges by row id with the last writer winning, and a state field never moves backwards from `ready` to `pending` on a merge.
  8. A row whose parent note or task is gone is not synced; it is cleaned up locally and recorded as removed (HIS-245).
  9. A test asserts a renamed file keeps its hash and that a state never regresses on merge.
- **Data:** `task_attachments` gains `byteSize`, `sha256`, `mimeType`, `state` (`pending`, `ready`, `missing`), `storageKey`; migration: `task_attachments` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** attachment create and update routes carry the new fields; events `attachment.added`, `attachment.ready`.
- **UI:** attachment chip shows the file name and a state; no size shown for a URL.
- **Repo placement:** `packages/db/src/schema.ts`, `packages/db/src/migrations/` (new), `packages/core/src/attachments/index.ts` (new), `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts`.
- **Dependencies:** COL-110, COL-117, HIS-030, HIS-241.
- **Acceptance:**
  - [ ] A new file attachment is written as `pending` before upload.
  - [ ] A renamed file keeps its hash.
  - [ ] A merge never moves `ready` back to `pending`.
  - [ ] A URL attachment has no hash.
- **Test plan:** unit tests over the create path; a merge test with a stale `pending` row; a schema test for the new columns.
- **Sources:** none external.
- **Baseline:** [~] `task_attachments` stores `type`, `value`, `title`, `created_at`; no size, hash, mime type, state or storage key.
- **Arabic and RTL:** Display names follow the file's own direction and are wrapped in an isolating span; sizes use Western digits and a localized unit.

### HIS-241 The same file on two devices is one attachment

- **Parent / sub-features:** parent HIS-240, children HIS-241.1 to HIS-241.3
- **What it does:** Uses the content hash to recognise a file already stored, so a re-upload costs nothing and the same file in two notes points at one stored copy.
- **Rules and edge cases:**
  1. Two attachments with the same hash share one stored object; each keeps its own row, name and parent.
  2. An upload whose hash already exists resolves to the stored object with no second transfer.
  3. The hash is checked after the transfer starts, so a client that cannot hash still uploads and the server assigns the hash.
  4. A hash collision with different sizes is treated as a failed upload and reported, never merged.
  5. Deleting one attachment of a shared object deletes the bytes only when no other live row points at the hash.
  6. A file changed on disk keeps the old row until a new upload replaces it, so history shows the earlier bytes as a version, not a loss (HIS-021).
  7. A hash is never shown to the learner; it is an internal identity.
  8. A test asserts two uploads of the same bytes produce one stored object and two rows.
- **Data:** `attachment_objects` (sha256 primary key, byteSize, mimeType, storageKey, createdAt, refCount) plus `task_attachments.sha256`; migration: `attachment_objects` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** upload route returns an existing object when the hash matches; event `attachment.deduped` for the log only.
- **UI:** none; the effect is a faster upload and a smaller quota read.
- **Repo placement:** `packages/core/src/attachments/hash.ts` (new), `packages/db/src/repos/attachments.ts` (new), upload handler under `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-240, COL-117, HIS-242, HIS-202.
- **Acceptance:**
  - [ ] Same bytes produce one stored object and two rows.
  - [ ] Deleting one row keeps the bytes while another row points at them.
  - [ ] A size mismatch on a matching hash fails the upload.
- **Test plan:** unit test for dedupe; a refcount test across two deletes; a collision test with a stubbed hash.
- **Sources:** none external.
- **Baseline:** [~] `packages/db/src/sync.ts` already derives a `sha:` identity for blobs; attachments themselves carry no hash.
- **Arabic and RTL:** No direction-specific behavior; no hash or internal key is displayed.

### HIS-242 Attachment bytes are fetched when needed and resume

- **Parent / sub-features:** parent HIS-240, children HIS-242.1 to HIS-242.3
- **What it does:** Fetches attachment bytes only when a learner opens the file, in resumable chunks, and keeps a fetched file across restarts.
- **Rules and edge cases:**
  1. A note list shows attachment chips from metadata alone; no bytes are fetched to render the list.
  2. Opening a file starts a fetch in chunks and shows progress; a cancel stops it and keeps the partial file for a later resume.
  3. A resumed fetch asks for the range it already holds and never restarts from zero when the object has not changed.
  4. A fetch that fails three times marks the attachment `missing` locally and offers a retry, without changing the synced row.
  5. A fetched file is verified against its hash before it is shown as ready; a mismatch discards the bytes and refetches once.
  6. A conditional request is used where the object supports it, so an unchanged object returns without a body.
  7. Offline, an already fetched file opens and an unfetched one shows the offline state with its size.
  8. A test asserts a cancelled fetch resumes from the held range and that a hash mismatch refetches exactly once.
- **Data:** local fetch state per attachment (bytesHeld, lastError, attempts); no server columns.
- **API and events:** range requests on the object route; `GET /api/attachments/:id/meta` for the hash and size.
- **UI:** chip states: pending, fetching with progress, ready, missing with retry, offline.
- **Repo placement:** `packages/core/src/attachments/fetch.ts` (new); web handler under `apps/web/src/server/handlers/`; client hook in `apps/web/src/components/`.
- **Dependencies:** HIS-240, HIS-241, COL-113 (preview and text extraction), HIS-034 (offline queue and replay).
- **Acceptance:**
  - [ ] Listing a note fetches no bytes.
  - [ ] A cancelled fetch resumes.
  - [ ] A hash mismatch refetches once and then reports.
  - [ ] An unfetched file shows the offline state.
- **Test plan:** unit tests for range resume and verification; a handler test for the meta route; a manual script for cancel and resume.
- **Sources:** `../research/http-conditional-caching-22.md` (raw credit only, not independently tested, reuse conditions unresolved) for conditional requests over unchanged objects.
- **Baseline:** [ ] No lazy fetch, no range resume and no local verification exist; attachment values are read as stored strings.
- **Arabic and RTL:** Progress and size strings are Arabic-ready with Western digits; a file name in a chip keeps its own direction.

### HIS-243 A missing attachment is a state, not an error

- **Parent / sub-features:** parent HIS-240, children HIS-243.1 to HIS-243.2
- **What it does:** Separates "the bytes are not on this device" from "the bytes are gone everywhere", so a learner can tell a slow sync from a lost file.
- **Rules and edge cases:**
  1. `pending` means the upload never finished; it shows the original uploader and the time it stalled.
  2. `missing` means the object is not stored and not on this device; it offers a request to the uploader and a remove action.
  3. A device that is offline shows the offline state for any unfetched file, never `missing`.
  4. A file reported missing on one device does not change the synced row; only the object store's answer does.
  5. The owner of a `pending` attachment sees a finish-upload action; another member sees only the state.
  6. A note with a missing attachment still opens, and the rest of the note is editable.
  7. A missing attachment is counted on the note and in the workspace over-limit list (COL-242), so it is not silently forgotten.
  8. A test asserts offline never renders `missing` and that a missing attachment does not block the note.
- **Data:** local state plus the synced `state` column (HIS-240); no new table.
- **API and events:** `POST /api/attachments/:id/report-missing` records a report; event `attachment.missing`.
- **UI:** chip with a plain sentence per state and one action; note header shows a count of missing attachments.
- **Repo placement:** state mapping in `packages/core/src/attachments/state.ts` (new); components in `apps/web/src/components/`.
- **Dependencies:** HIS-240, HIS-242, HIS-033, HIS-034, COL-242.
- **Acceptance:**
  - [ ] Offline never shows `missing`.
  - [ ] A note with a missing attachment stays editable.
  - [ ] Only the uploader sees the finish-upload action.
- **Test plan:** component tests per state; a test that a missing report does not change the synced row; a manual offline script.
- **Sources:** none external.
- **Baseline:** [ ] No attachment state exists; a broken value renders as a dead link.
- **Arabic and RTL:** Each state is one translatable sentence with no embedded variable order; the action label sits after the sentence in both directions.

### HIS-244 Attachment metadata in backup and restore

- **Parent / sub-features:** parent HIS-240, children HIS-244.1 to HIS-244.2
- **What it does:** Makes a backup carry attachment metadata and record which bytes it included, so a restore can say what it brought back and what it left as a pointer.
- **Rules and edge cases:**
  1. A backup includes attachment rows with hash, size and state, whether or not it includes bytes.
  2. The backup manifest lists which objects were included, by hash and size, and the total.
  3. A restore of metadata only leaves each attachment `missing` with a note that the bytes were not in the backup.
  4. A restore verifies each included object against its hash and reports a mismatch instead of writing it.
  5. A restore never overwrites an existing object with a different size for the same hash.
  6. A backup of a workspace records the count of objects it skipped because of a size cap, so the gap is known.
  7. A test asserts a metadata-only restore yields `missing` states and that a mismatch is reported, not written.
- **Data:** backup manifest section `attachments` (hash, byteSize, included); `mergeBackup` in `packages/db/src/sync.ts` extended for the new columns.
- **API and events:** backup and restore routes carry the manifest section; event `backup.completed` with counts.
- **UI:** backup summary shows attachment count, bytes included and skipped objects.
- **Repo placement:** `packages/db/src/backup.ts`, `packages/db/src/sync.ts` (`mergeBackup`).
- **Dependencies:** HIS-050 (a backup contains everything needed to rebuild), HIS-241, HIS-243.
- **Acceptance:**
  - [ ] A metadata-only restore yields `missing`, not an error.
  - [ ] An object mismatch is reported and not written.
  - [ ] The summary states skipped objects.
- **Test plan:** unit tests over `mergeBackup` with and without objects; a mismatch test with a tampered file; a handler test for the summary shape.
- **Sources:** none external.
- **Baseline:** [~] `mergeBackup` exists and merges rows; it carries no attachment objects and no manifest section.
- **Arabic and RTL:** Summary labels and counts are Arabic-ready with Western digits; file names keep their own direction.

### HIS-245 Cleaning up attachment bytes without losing history

- **Parent / sub-features:** parent HIS-240, children HIS-245.1 to HIS-245.2
- **What it does:** Frees stored bytes when their attachment is deleted or its note goes to trash, while keeping the history entry that says a file existed.
- **Rules and edge cases:**
  1. Moving a note to trash keeps its attachment objects for the trash window (HIS-001, HIS-004).
  2. Emptying the trash deletes the rows and drops the object refcount; bytes go when the count reaches zero.
  3. A version history entry that references a deleted object keeps the name, size and hash, and states that the bytes are no longer stored.
  4. A purge runs as a bounded job with a per-run cap, so a large cleanup does not block writes.
  5. An object with a refcount that disagrees with the live rows is repaired by a recount, and the recount is logged.
  6. A deleted object is never restored by a stale client upload; the upload creates a new object with a new row.
  7. A test asserts an emptied trash drops the refcount to zero and deletes the bytes once.
- **Data:** `attachment_objects.refCount`; history rows keep name, size and hash; no new table.
- **API and events:** purge job in `apps/worker/src/` (new); event `attachment.purged` with counts.
- **UI:** history entry shows the file name with a note that the file is no longer stored.
- **Repo placement:** `apps/worker/src/attachment-purge.ts` (new), `packages/db/src/repos/attachments.ts` (new), history view in `apps/web/src/components/`.
- **Dependencies:** HIS-001, HIS-004, HIS-020, HIS-021, HIS-241, HIS-202.
- **Acceptance:**
  - [ ] Trash keeps bytes for the window.
  - [ ] Emptying trash deletes bytes once.
  - [ ] History keeps name, size and hash after the bytes go.
  - [ ] A recount repairs a wrong refcount and logs it.
- **Test plan:** unit test over refcount transitions; a purge test with two rows sharing one object; a worker test for the per-run cap.
- **Sources:** none external.
- **Baseline:** [ ] No object store, no refcount and no purge job exist.
- **Arabic and RTL:** The no-longer-stored sentence is one translatable string; file names keep their own direction and sizes use Western digits.
