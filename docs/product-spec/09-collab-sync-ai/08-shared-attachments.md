# 09.08 Attachments on shared content

**Status:** reachable - `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/tasks-readonly-routes-safety.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`task_attachments`: `id`, `taskId`, `type` one of `file`, `url`, `command`, `value`, `title`, `createdAt`) and `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts` (`DELETE` only, `400` for an invalid id, `404` when the row is missing). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An attachment today is a row pointing at a value: a file path, a URL or a command, attached to a task. There is no upload path, no stored bytes, no size limit and no permission model, because nothing is shared yet. These entries state what an attachment means once it hangs off a page other people can open.

### COL-110 The attachment model

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-110.1 to COL-110.3
- **What it does:** Fixes what an attachment is on shared content: a reference with metadata, separate from the page body, so a page can be read without its files and a file can be permissioned on its own.
- **Rules and edge cases:**
  1. An attachment is a row with `id`, `ownerKind`, `ownerId`, `kind` (`file`, `url`), `title`, `byteSize`, `mimeType`, `contentHash`, `createdBy`, `createdAt`. The existing `task_attachments` shape is extended rather than duplicated, with `type: 'command'` kept for task use only.
  2. A page never stores file bytes inline. The body holds an attachment reference; the bytes live in the attachment store.
  3. `url` attachments store the URL and a fetch time. They are not fetched by the server on view, so opening a page never contacts a third party because of an attachment.
  4. `contentHash` is the identity of the bytes. Two uploads of identical bytes in the same account share one stored object and two attachment rows.
  5. An attachment belongs to exactly one owner (a page block, a comment, a task). Moving the block does not copy the attachment; moving it to another page checks the destination permission.
  6. An attachment row without stored bytes (a `url`, or a `file` whose bytes were removed) is a valid state and renders as a link or as "file missing", never as a broken image.
  7. The attachment list is ordered by `createdAt` and then `id`, so two clients agree.
  8. A page with more than 50 attachments (proposal) shows the first 50 with a count, and the rest behind an expand.
  9. Attachment metadata syncs like any row; bytes do not sync through the row channel and are fetched separately (COL-116).
  10. Nothing in the page body can reference an attachment id that does not exist in the account; a reference to an unknown id renders as "attachment removed".
- **Data:** `attachments` (extended `task_attachments` shape above) plus an object store keyed by `contentHash`.
- **API and events:** `POST /api/attachments` (create metadata), `GET /api/attachments/:id`, `DELETE /api/attachments/:id` (existing route pattern); events `attachment.created`, `attachment.removed`.
- **UI:** attachment block in the page body with a file icon, name, size and a download action.
- **Repo placement:** `packages/db/src/schema.ts` (extend `task_attachments`), `apps/web/src/server/handlers/attachments/` (new), object store adapter in `packages/core/src/` marked `new`.
- **Dependencies:** COL-111, COL-112, PGS-021, HIS-001 (trash).
- **Acceptance:**
  - [ ] Identical bytes uploaded twice produce one stored object and two rows.
  - [ ] A page renders with its attachment store unreachable and shows names, not errors.
  - [ ] A dangling reference renders as "attachment removed".
  - [ ] Two clients show the same order for the same list.
- **Test plan:** unit tests for hashing and dedupe; integration test with the store disabled; manual order check on two clients.
- **Sources:** none external.
- **Baseline:** [~] `task_attachments` exists with `type`, `value`, `title` for tasks, and a delete route. [ ] No `file` bytes, no hash, no owner kinds beyond tasks, no page or comment attachments.
- **Arabic and RTL:** File names follow `dir="auto"` and truncate at the logical end, keeping the extension visible. Sizes are localized with locale digits and the unit word order of the language.

### COL-111 Upload limits and validation

- **Parent / sub-features:** parent COL-110, children COL-111.1 to COL-111.3
- **What it does:** States the limits a shared upload hits and what the learner is told, so a refusal is one clear sentence instead of a failed progress bar.
- **Rules and edge cases:**
  1. One file is at most 25 MB (proposal). A larger file is refused before the upload starts, with the limit and the file's size in the message.
  2. At most 10 files per upload action and 200 MB per account of stored attachments (proposal). Exceeding the account cap refuses with the current usage and the cap.
  3. The accepted kinds are a stated list: images, PDF, plain text, markdown, office documents, audio. Anything else is refused with `unsupported-type` and the detected type, not the extension alone.
  4. Type is decided by content sniffing, not by the filename, and a file whose sniffed type disagrees with its extension is refused rather than trusted.
  5. An empty file (0 bytes) is refused with `empty-file`, because it is almost always a mistake.
  6. A filename longer than 200 characters is truncated for display and stored truncated with a hash suffix, so two long names do not collide.
  7. A filename is stored as given but sanitized for path characters, and the original name is kept in a `title` field for display and search.
  8. Upload progress is shown per file; a cancelled upload leaves no row and no object.
  9. A failed upload after the object is written but before the row is written leaves an unreferenced object, which a periodic sweep removes after 24 hours (proposal).
  10. The limits are constants, printed in the upload dialog, so a learner can see them before choosing a file.
- **Data:** no new table. Limits are constants beside the store adapter.
- **API and events:** upload endpoint with per-file result objects; errors `too-large`, `unsupported-type`, `empty-file`, `account-cap`.
- **UI:** upload dialog listing the limits; per-file progress with cancel; a single failure line per file.
- **Repo placement:** `apps/web/src/server/handlers/attachments/` (new), constants in `packages/core/src/` store adapter.
- **Dependencies:** COL-110, COL-116, HIS-093 (storage use display).
- **Acceptance:**
  - [ ] A 26 MB file is refused before any byte is uploaded.
  - [ ] A PDF renamed to `.txt` is refused with the sniffed type.
  - [ ] Cancelling leaves no row and no object.
  - [ ] The account cap refusal states usage and cap.
- **Test plan:** unit tests per refusal with fixture files; a cancel test asserting the store is empty.
- **Sources:** none external. All numbers are proposals.
- **Arabic and RTL:** Limits read with locale digits; the filename inside the message is wrapped in `dir="auto"` and its direction does not flip the sentence.
- **Baseline:** [ ] No upload path, no size limit, no type validation and no account cap exist. The task attachment route only deletes a row.

### COL-112 Who can open an attachment

- **Parent / sub-features:** parent COL-110, children COL-112.1 to COL-112.3
- **What it does:** States that an attachment inherits the permission of what it hangs off, and what that means for a direct link, a download and a removed member.
- **Rules and edge cases:**
  1. Access to an attachment is the access to its owner. There is no separate attachment permission in this entry.
  2. A download URL is short-lived and signed, valid for 5 minutes (proposal), and is issued only after the permission check, so a copied link dies quickly.
  3. A direct request for attachment bytes without a valid signed URL answers `403`, including for a member of the page, so the signed path is the only path.
  4. Removing a member revokes their attachment access at the same moment their page access ends, because the check is per request.
  5. An attachment on a block the member cannot read is not downloadable even if the member can read the page, following the block-level rule in COL-100.
  6. An attachment on a comment follows the comment's visibility, which may be narrower than the page.
  7. A public share link, when the page allows it, exposes attachments on visible blocks only, and the share page states that files are downloadable.
  8. The permission check is one function shared with page reads, so a change to page access rules cannot leave attachments on the old rule.
  9. Attachment requests are logged with the attachment id, the learner and the outcome, capped at 30 days, so an access question is answerable.
  10. A `url` attachment is not a permissioned object: it is a link the learner can already see, and the app states that following it leaves the app.
- **Data:** no new table. Access log local to the server; `attachments.createdBy` for attribution.
- **API and events:** signed URL issuance inside the download route; errors `403`, `attachment-gone`.
- **UI:** download button issues the URL on click; an expired link shows "link expired, try again" and retries once.
- **Repo placement:** `apps/web/src/server/handlers/attachments/` (new), permission call shared with page reads.
- **Dependencies:** COL-110, PGS-021, COL-032 (guest access), COL-025 (comment visibility).
- **Acceptance:**
  - [ ] A copied signed URL fails after 5 minutes.
  - [ ] A removed member's next download is refused.
  - [ ] An attachment on an unreadable block is refused for a page reader.
  - [ ] A `url` attachment never returns bytes from the app.
- **Test plan:** route tests with a fake clock for expiry; a two-member permission test.
- **Sources:** none external. The 5 minute lifetime is a proposal.
- **Baseline:** [ ] No permission model for attachments. The task delete route has no access check beyond the account.
- **Arabic and RTL:** The expired-link message is localized; the retry action sits at the inline-end.

### COL-113 Preview and text extraction

- **Parent / sub-features:** parent COL-110, children COL-113.1 to COL-113.3
- **What it does:** States what the app shows before a download and what text it extracts, so search can find a file and a preview does not become a second copy of the file.
- **Rules and edge cases:**
  1. Previews exist for images and PDF first pages only. Audio shows a player with duration. Other kinds show a type icon and a name, and that is stated, not implied.
  2. A preview is rendered locally on the device from the downloaded bytes and is never stored as a second object.
  3. Text extraction runs on upload for PDF, plain text and markdown, and the extracted text is stored in the attachment row for search.
  4. Extracted text is capped at 200 000 characters (proposal); beyond that the first part is stored and the row records that extraction was truncated.
  5. A scanned PDF with no text layer extracts nothing, and the row records `no-text-layer` so search does not silently miss it.
  6. Extraction failure does not fail the upload. The file is kept, the row records `extract-failed`, and the learner sees the file as usual.
  7. Extracted text follows the same permission as the attachment and is deleted with it.
  8. Search results that match extracted text name the file and the page, and the snippet comes from the extracted text.
  9. Preview of a password-protected PDF shows "protected file" and offers a download, because the app cannot open it.
  10. No OCR, no transcription of audio and no conversion of office documents in this entry. Those are separate features with their own costs.
- **Data:** `attachments.extractedText`, `extractStatus` (`ok`, `truncated`, `no-text-layer`, `extract-failed`), `extractChars`.
- **API and events:** extraction worker on upload; local event `attachment.extracted`.
- **UI:** preview area on the attachment block; a "searchable text" indicator where extraction succeeded.
- **Repo placement:** extraction in `packages/core/src/` marked `new`, upload path in `apps/web/src/server/handlers/attachments/`.
- **Dependencies:** COL-110, COL-111, COL-112, area 05 search.
- **Acceptance:**
  - [ ] A scanned PDF records `no-text-layer` and the upload still succeeds.
  - [ ] Extraction over the cap records `truncated` with the stored length.
  - [ ] Extracted text is deleted with the attachment.
  - [ ] A protected PDF shows the protected state, not an error.
- **Test plan:** unit tests with three fixture files (text PDF, scanned PDF, protected PDF); a deletion test for extracted text.
- **Sources:** none external. The 200 000 character cap is a proposal.
- **Baseline:** [ ] No preview and no extraction exist.
- **Arabic and RTL:** Extracted Arabic text is stored as extracted and snippets render with `dir="auto"`; the direction of a snippet never changes the surrounding result row.

### COL-114 Replacing a file

- **Parent / sub-features:** parent COL-110, children COL-114.1 to COL-114.3
- **What it does:** States what happens when a learner replaces a file that other people have already opened, so a silent swap is not possible.
- **Rules and edge cases:**
  1. Replacing a file creates a new attachment version under the same attachment id and keeps the previous version's object for 30 days (proposal).
  2. The attachment block shows "updated 2 days ago" and a version count when there is more than one version.
  3. A comment or a note that referenced the old version keeps its reference resolvable, because old versions stay fetchable within the retention window.
  4. Replacing does not change the attachment's permissions or its owner.
  5. A replacement that changes the kind (a PDF replaced by an image) is allowed and updates `mimeType` and the preview.
  6. A replacement whose upload fails leaves the previous version current; there is no state where the block points at nothing.
  7. Members who can read the page see the new version on next load. There is no in-page banner claiming the file changed while they were reading.
  8. Extracted text is regenerated for the new version and the old extracted text is dropped with the old version.
  9. Version history of an attachment is visible in the attachment details, with who replaced it and when.
  10. There is no merge for attachments. Two learners replacing the same file at once leaves the later upload current and both recorded in the details.
- **Data:** `attachment_versions` (attachment_id, version, contentHash, byteSize, createdBy, createdAt, extractStatus).
- **API and events:** `POST /api/attachments/:id/replace`; event `attachment.replaced`.
- **UI:** details panel listing versions with download per version.
- **Repo placement:** `packages/db/src/schema.ts` (new table), `apps/web/src/server/handlers/attachments/`.
- **Dependencies:** COL-110, COL-113, HIS-001 (trash for old versions).
- **Acceptance:**
  - [ ] Two concurrent replacements leave the later one current and both in details.
  - [ ] A failed replacement keeps the previous version current.
  - [ ] An old version is fetchable inside the window and gone after it.
  - [ ] Extracted text matches the current version only.
- **Test plan:** route tests for replace and failure; a clock test for the retention window.
- **Sources:** none external. The 30 day window is a proposal.
- **Baseline:** [ ] No versions and no replace path exist.
- **Arabic and RTL:** Version labels use locale digits; filenames in the details list follow `dir="auto"`.

### COL-115 Deleting an attachment

- **Parent / sub-features:** parent COL-110, children COL-115.1 to COL-115.3
- **What it does:** States what deletion does to the block that referenced the file, to other people's copies and to the stored bytes.
- **Rules and edge cases:**
  1. Deleting an attachment removes the block and moves the attachment to trash under the area 12 rules, so it is restorable within the retention window.
  2. Restoring an attachment restores the block at its original position, using the same position rule as HIS-013.
  3. The stored object is not deleted while the attachment is in trash; it is deleted when the trash entry is purged.
  4. A deleted attachment referenced from a comment shows "attachment removed" in the comment rather than breaking the thread.
  5. Another member's client that still holds a signed URL can fetch until that URL expires, and no longer.
  6. Deleting an attachment does not delete the page, and deleting the page moves its attachments to trash with it.
  7. Only the uploader and anyone with edit permission on the owner can delete an attachment; a reader cannot.
  8. A deletion is recorded in the activity log with the attachment name and the actor.
  9. The stored object is swept when the last attachment row referencing its hash is purged, so shared bytes are not removed under another page.
  10. There is no undelete after purge, and the purge confirmation states that.
- **Data:** trash entries for attachments; object store reference counting by `contentHash`.
- **API and events:** existing `DELETE /api/attachments/:id` extended to move to trash; events `attachment.trashed`, `attachment.purged`.
- **UI:** delete action on the block with the trash notice; a comment placeholder for a removed attachment.
- **Repo placement:** `apps/web/src/server/handlers/attachments/`, `packages/core/src/tasks/trash.ts` (existing pattern), object store adapter.
- **Dependencies:** COL-110, HIS-001, HIS-005, HIS-013.
- **Acceptance:**
  - [ ] Delete moves to trash and restore puts the block back in place.
  - [ ] Purge removes the object only when no other row references its hash.
  - [ ] A reader cannot delete.
  - [ ] A comment shows the removed placeholder.
- **Test plan:** integration tests for trash and restore; a ref-count test with two rows sharing one hash.
- **Sources:** none external.
- **Baseline:** [~] The task attachment delete route removes a row directly. [ ] No trash, no restore, no ref counting, no permission check.
- **Arabic and RTL:** The trash notice and the placeholder are localized; the attachment name inside them follows `dir="auto"`.

### COL-116 Attachments offline and on another device

- **Parent / sub-features:** parent COL-110, children COL-116.1 to COL-116.3
- **What it does:** States when bytes are on the device, when they are not, and what a learner sees on a second device, since bytes are the part of shared content that does not fit in a sync payload.
- **Rules and edge cases:**
  1. Attachment bytes are never included in a sync payload. The row syncs; the bytes are fetched on demand.
  2. A learner can mark an attachment "available offline" and the app downloads it, showing progress and the size before it starts.
  3. An attachment is available offline only after a completed download; a partial download is discarded on failure, not resumed into a corrupt file.
  4. On a device without the bytes, the block shows the name and a download action, and an offline tap says "not downloaded" rather than failing silently.
  5. An image under 2 MB (proposal) is downloaded automatically when its page is opened online, so a shared page with screenshots is readable offline after one visit.
  6. Downloads respect the metered connection rule: on a metered connection only explicit downloads run.
  7. Cached bytes count toward the storage use figure and can be cleared from settings, which removes bytes but keeps the attachment rows.
  8. A replaced file invalidates the cached bytes of the previous version on next access, and the cache entry is removed rather than kept stale.
  9. Bytes are stored per device, so two devices of the same learner download twice; the app states this where the offline action appears.
  10. A second device never receives bytes through sync, only through its own download.
- **Data:** local cache table `attachment_cache` (attachment_id, version, path, byteSize, downloadedAt), capped by the storage settings in area 12.
- **API and events:** download manager in `apps/web/src/`, cache clearing in settings; local events `attachment.downloaded`, `attachment.cache-cleared`.
- **UI:** offline toggle per attachment, a downloaded marker, and a cache size line in settings.
- **Repo placement:** download manager in `apps/web/src/`, `packages/db/src/schema.ts` (cache table local only).
- **Dependencies:** COL-110, COL-112, HIS-039 (metered), HIS-106 (storage).
- **Acceptance:**
  - [ ] A sync payload contains no bytes, asserted on payload size and content.
  - [ ] A failed download leaves no partial file.
  - [ ] Clearing the cache keeps rows and removes bytes.
  - [ ] A replaced file does not serve stale cached bytes.
- **Test plan:** unit tests for the cache key including version; integration test for clearing; manual offline read of a page with an image.
- **Sources:** none external. The 2 MB auto-download threshold is a proposal.
- **Baseline:** [ ] No byte cache, no offline marker, no download manager.
- **Arabic and RTL:** Sizes and progress use locale digits; the offline toggle sits at the inline-end of the attachment row.

### COL-117 Attachments in export and in a shared link

- **Parent / sub-features:** parent COL-110, children COL-117.1 to COL-117.3
- **What it does:** States whether a file travels with an export or a public share, so a learner is not surprised by a file leaving the app or by one that does not arrive.
- **Rules and edge cases:**
  1. A markdown export writes a link per attachment and, when the learner chooses, a `files/` folder beside the markdown with the bytes.
  2. The default for export is links only, stated in the export dialog, because a 200 MB attachment set in a zip is not what most learners want.
  3. A JSON export carries attachment rows with their metadata and `contentHash`, and never embeds bytes.
  4. A PDF export of a page renders the attachment as a labelled placeholder with the file name, because a PDF cannot carry a working link to a private object.
  5. A public share page exposes attachments on visible blocks through signed URLs that are valid while the share link is valid and reissued per page load.
  6. A public share page never exposes an attachment on a block hidden from the share, even if the block is visible to a signed-in member.
  7. Turning off a public share invalidates its attachment URLs at the next load, and any URL already issued dies within its 5 minute lifetime.
  8. A `url` attachment in a public share renders as a plain link with a note that it leaves the app.
  9. Export of a page whose attachment bytes are missing (a `url` or a purged file) writes the metadata and a `missing` marker rather than failing the export.
  10. The export never includes an attachment from another account, even if a page body contains a stale reference to one.
- **Data:** no new table. Export manifest lists attachment ids and hashes.
- **API and events:** export path in `packages/core/src/` (extend), share page handler, `attachment.exported` event.
- **Repo placement:** export module in `packages/core/src/`, share page in `apps/web/src/`, export dialog in `apps/web/src/`.
- **Dependencies:** COL-110, COL-112, COL-032 (guest access), COL-051 (export formats).
- **Acceptance:**
  - [ ] Markdown export with files writes a `files/` folder and links that resolve locally.
  - [ ] A hidden block's attachment never appears in a public share payload.
  - [ ] Disabling a share invalidates newly requested URLs.
  - [ ] A missing file exports with the marker and the export completes.
- **Test plan:** export tests per format with a fixture page; a share test asserting no hidden attachment id appears.
- **Sources:** none external.
- **Baseline:** [ ] No export includes attachments and no share page exposes files.
- **Arabic and RTL:** Exported markdown keeps Arabic text as is; the share page's download labels are localized and file names use `dir="auto"`.
- **UI:** export dialog with a links-only default and an optional files folder; the share page shows a download action per attachment.
