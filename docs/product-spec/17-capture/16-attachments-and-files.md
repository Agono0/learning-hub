# 17.16 Attachments and files on captured items

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover files that arrive with a capture or attach to it later: what types are allowed, how they are stored, how they are previewed, downloaded and deleted. Image handling inside a page is 17.9 (CNV-003) and the capture size policy is 17.6 (CAP-012). Verified anchor: `attachments` is an existing table with filename, mime type, byte size and extracted text, used by the observation store and by capture, so storage exists and the policy around it does not. Research: `research/gap5-templates-clipping-capture-v2.md` (verified), `research/evernote-inventory-01-notes.md` (verified).

### CAA-001 Which file types an item can carry

- **Parent / sub-features:** CAA-000 attachments. Children CAA-002 storage, CAA-003 preview, CAA-004 extracted text, CAA-005 download, CAA-006 deletion, CAA-007 limits, CAA-008 safety.
- **What it does:** An item can carry documents, images, audio and plain text, and an unsupported type is refused with the reason instead of being stored and never openable.
- **Rules and edge cases:**
  1. Allowed types are PDF, EPUB, PNG, JPEG, WebP, HEIC, MP3, M4A, WAV and plain text.
  2. A type outside the list is refused at capture time with one line, and the item is still saved without it.
  3. The decision uses the sniffed type, not the extension.
  4. An archive file is refused, because we cannot inspect it safely.
  5. A file whose type is allowed but whose content is damaged is refused as damaged, and the sniffed type is named.
  6. A type can be allowed later; items captured before that keep their refused record.
  7. The list is one table in code, and the refusal message is generated from it.
- **Data:** reads the attachments table; `attachments.refused_reason` for refused rows, migration `060` (placeholder).
- **API and events:** the capture route checks the list; event `capture.attachment_refused`.
- **UI:** a per file row on the item with its outcome and reason.
- **Repo placement:** `packages/core/src/capture/attachment-policy.ts` (new), tests `packages/core/tests/attachment-policy.test.ts` (new).
- **Dependencies:** CAP-012, INX-004.
- **Acceptance:**
  - [ ] Ten types are allowed and the rest refused with a reason.
  - [ ] The sniffed type decides, not the extension.
  - [ ] An archive is refused.
  - [ ] An item still saves when its attachment is refused.
- **Test plan:** unit on the policy table, handler test with a mismatched extension, manual capture with an archive.
- **Sources:** `attachments` table shape (verified), `research/evernote-inventory-01-notes.md` (verified).
- **Baseline:** `[~]` attachments are stored; there is no type policy.
- **Arabic and RTL:** filenames in Arabic are shown as given; the refusal line follows interface direction.

### CAA-002 Storage, naming and integrity

- **Parent / sub-features:** CAA-001.
- **What it does:** An attachment is stored once with a content hash, its original filename kept for display, and its integrity checked on read.
- **Rules and edge cases:**
  1. The stored name is the content hash plus the extension; the original filename is metadata.
  2. Two items attaching identical bytes share one stored file.
  3. A read verifies the hash and reports a mismatch rather than showing corrupt content.
  4. The stored file is never served by its original name, so two files cannot collide.
  5. An attachment keeps its mime type as sniffed and the original extension separately.
  6. Storage location follows the existing attachment storage path, no new scheme.
  7. Deleting the last reference to a stored file deletes the bytes.
- **Data:** `attachments.blob_hash`, `attachments.original_filename`, `attachments.stored_ext`, migration `060` (placeholder).
- **API and events:** upload and read through the existing attachment route; event `attachment.integrity_failed`.
- **UI:** the original filename shown on the item, with the size.
- **Repo placement:** `packages/core/src/capture/attachment-store.ts` (new), tests `packages/core/tests/attachment-store.test.ts` (new).
- **Dependencies:** CAA-001, CAA-006.
- **Acceptance:**
  - [ ] Identical bytes are stored once.
  - [ ] A hash mismatch is reported, not shown.
  - [ ] Files are never served by their original name.
  - [ ] Removing the last reference removes the bytes.
- **Test plan:** unit on deduplication and the mismatch case, manual attach the same file twice.
- **Sources:** `attachments` table shape (verified).
- **Baseline:** `[~]` attachments are stored with a hash column available.
- **Arabic and RTL:** original Arabic filenames are preserved exactly, including spaces and direction marks.

### CAA-003 Preview inside the item

- **Parent / sub-features:** CAA-001.
- **What it does:** A PDF, image or text attachment previews inside the item, and an audio attachment gets a player, without downloading first.
- **Rules and edge cases:**
  1. An image previews inline at a size that fits the item width.
  2. A PDF previews its first page with an open action into the reader.
  3. A text file previews up to 2000 lines with a download for the rest.
  4. An audio file gets a player with a duration and a playback speed control.
  5. A preview that fails shows the filename, size and a download action instead of a blank box.
  6. A preview never starts a full download on a metered connection; it waits for a tap and says so.
  7. The preview respects the item's privacy mark and never caches a private attachment on disk.
- **Data:** none beyond the attachment row.
- **API and events:** a ranged read for previews; event `attachment.preview_failed`.
- **UI:** inline previews per type with a download action always visible.
- **Repo placement:** `apps/web/src/components/capture/AttachmentPreview.tsx` (new), tests `apps/web/tests/attachment-preview.test.ts` (new).
- **Dependencies:** CAA-001, CAA-005, ODN-006.
- **Acceptance:**
  - [ ] Each of the four kinds previews as stated.
  - [ ] A failed preview shows a download action.
  - [ ] A metered connection waits for a tap.
  - [ ] A private attachment is not cached.
- **Test plan:** UI test with four kinds, manual metered connection, private item check.
- **Sources:** our design.
- **Baseline:** `[ ]` no attachment preview exists.
- **Arabic and RTL:** a text preview keeps the file's own direction; Arabic filenames display as given.

### CAA-004 Text inside attachments is searchable

- **Parent / sub-features:** CAA-001.
- **What it does:** Text extracted from an attachment is searchable and labeled as coming from the attachment, not from the item body.
- **Rules and edge cases:**
  1. Extraction covers plain text, PDF text layers and EPUB text; images and audio are not extracted here.
  2. Extracted text is stored with the attachment and indexed for library search (LSR-001).
  3. A search hit in an attachment names the file and jumps to the item with the attachment open.
  4. A PDF with no text layer is marked as a scan and offers recognition through the reading path (TLR-002) when it becomes a document.
  5. Extracted text is deleted with its attachment.
  6. Extraction failure leaves the attachment usable and marks it as not extracted.
  7. The extracted text is never shown as the item's own body.
- **Data:** `attachments.extracted_text`, `attachments.extracted_at`, migration `060` (placeholder).
- **API and events:** extraction on upload; event `attachment.extracted`.
- **UI:** a search hit naming the file, and an extraction state on the attachment row.
- **Repo placement:** `packages/core/src/capture/attachment-text.ts` (new), tests `packages/core/tests/attachment-text.test.ts` (new).
- **Dependencies:** CAA-001, LSR-001, TLR-001.
- **Acceptance:**
  - [ ] Text and PDF and EPUB attachments are extracted and searchable.
  - [ ] A hit names the file and opens it.
  - [ ] A scan is marked and offers recognition.
  - [ ] Extraction text is never shown as the body.
- **Test plan:** unit on the three kinds and the failure path, manual search for a phrase inside a PDF attachment.
- **Sources:** `packages/core/src/ingest.ts` (verified extraction helpers), our design.
- **Baseline:** `[~]` the attachments table has an extracted text column.
- **Arabic and RTL:** extracted Arabic text is stored as given and matched through the shared fold.

### CAA-005 Download and open elsewhere

- **Parent / sub-features:** CAA-001.
- **What it does:** An attachment can be downloaded to the device or opened in another app, and the file keeps its original name.
- **Rules and edge cases:**
  1. Download uses the original filename with characters the platform forbids replaced.
  2. Open in another app hands the file to the system with its sniffed type.
  3. A download over 100 MB asks once and shows progress with cancel.
  4. A downloaded file is not stored in our cache afterwards.
  5. A private marked attachment warns once that it will leave the app.
  6. A failed download names the reason and offers retry.
  7. The download action is available from the item and from search results.
- **Data:** none.
- **API and events:** download through the existing file route; event `attachment.downloaded`.
- **UI:** download and open actions on the attachment row.
- **Repo placement:** `apps/web/src/platform/download.ts` (new), tests `apps/web/tests/attachment-download.test.ts` (new).
- **Dependencies:** CAA-003, NFH-002, CAA-007.
- **Acceptance:**
  - [ ] The downloaded file keeps its original name where allowed.
  - [ ] A large download asks once and can be cancelled.
  - [ ] A private attachment warns before leaving the app.
  - [ ] A failure names the reason.
- **Test plan:** manual download of four kinds, large file check, private warning check.
- **Sources:** our design.
- **Baseline:** `[ ]` no download action exists.
- **Arabic and RTL:** Arabic filenames download as given on platforms that allow them.

### CAA-006 Deleting an attachment

- **Parent / sub-features:** CAA-001.
- **What it does:** Removing an attachment states what else depends on it, and the deletion is recoverable for 30 days.
- **Rules and edge cases:**
  1. The confirmation names the filename and whether it is the last reference to those bytes.
  2. Deleting an attachment removes its extracted text and any search index rows.
  3. A document created from that attachment is not deleted, and the confirmation says so.
  4. An attachment deleted with its item follows the item's recovery window.
  5. Restoring an attachment restores its extracted text or re-extracts it.
  6. Deleting the last reference deletes the bytes after the recovery window, not immediately.
  7. A shared item's attachment cannot be deleted by someone who does not own the item.
- **Data:** `attachments.deleted_at`, migration `060` (placeholder).
- **API and events:** `DELETE /api/capture/attachments/:id`; events `attachment.deleted`, `attachment.restored`.
- **UI:** a delete action with the stated confirmation and an undo toast.
- **Repo placement:** `packages/core/src/capture/attachment-delete.ts` (new), tests `packages/core/tests/attachment-delete.test.ts` (new).
- **Dependencies:** CAA-002, CAA-004, INX-008.
- **Acceptance:**
  - [ ] The confirmation names the file and the last reference case.
  - [ ] Search rows are removed.
  - [ ] A derived document is kept and named.
  - [ ] Bytes are deleted only after the window.
- **Test plan:** unit on the reference counting, manual delete and restore, search row check.
- **Sources:** our design; retention wording per RDX-002.
- **Baseline:** `[ ]` no attachment deletion exists.
- **Arabic and RTL:** the confirmation follows interface direction.

### CAA-007 Size and count limits per item

- **Parent / sub-features:** CAA-001.
- **What it does:** An item can carry a bounded number and total size of attachments, and a refusal states the limit that was hit.
- **Rules and edge cases:**
  1. An item carries at most 20 attachments (proposal) and at most 200 MB in total (proposal).
  2. A single attachment over 100 MB is refused with the limit named.
  3. The limits are per item and per account, with the account limit shown in storage settings.
  4. A refusal states which limit was hit and the current usage.
  5. A capture that would exceed the limit saves the item and refuses only the extra files.
  6. Storage usage per account is shown with the largest items listed.
  7. The limits are code constants with tests, not scattered numbers.
- **Data:** reads attachment sizes; `accounts.storage_used` computed.
- **API and events:** the capture route enforces the limits; event `capture.attachment_limit`.
- **UI:** a storage section in settings and a refusal line on the item.
- **Repo placement:** `packages/core/src/capture/attachment-limits.ts` (new), tests `packages/core/tests/attachment-limits.test.ts` (new).
- **Dependencies:** CAA-001, CAP-012.
- **Acceptance:**
  - [ ] The count and total limits are enforced.
  - [ ] A refusal names the limit and the usage.
  - [ ] Extra files are refused while the item saves.
  - [ ] The limits live in one place with tests.
- **Test plan:** unit on the three limits, manual capture with many files, storage section check.
- **Sources:** our design; numbers are proposals.
- **Baseline:** `[ ]` no limits exist.
- **Arabic and RTL:** the storage section follows interface direction and sizes format per locale.

### CAA-008 Attachment safety without a scanner

- **Parent / sub-features:** CAA-001.
- **What it does:** We do not pretend to scan files; we restrict types, never execute anything, and tell the user what that means.
- **Rules and edge cases:**
  1. No attachment is ever executed, rendered as HTML or opened in an embedded browser.
  2. An SVG attachment is treated as text and never rendered as an image, because it can carry script.
  3. A PDF is rendered by our own reader, not by a plugin with script enabled.
  4. The interface does not claim virus scanning; a help line states that files come from the user's own sources.
  5. A file from an unknown sender through email-in is marked as from an external sender (WFD-008).
  6. Downloading an attachment shows its type and size before the action.
  7. A file that fails to render twice is reported, not retried silently.
- **Data:** `attachments.external_sender` boolean.
- **API and events:** the renderer refuses script bearing types; event `attachment.blocked_render`.
- **UI:** a type and size line on the download action and an external sender mark.
- **Repo placement:** `packages/core/src/capture/attachment-safety.ts` (new), tests `packages/core/tests/attachment-safety.test.ts` (new).
- **Dependencies:** CAA-001, CAA-003, WFD-008.
- **Acceptance:**
  - [ ] SVG is treated as text and never rendered.
  - [ ] No embedded browser is used for any attachment.
  - [ ] The interface makes no scanning claim.
  - [ ] An external sender mark appears on email-in attachments.
- **Test plan:** unit on the refusal list, manual SVG attach, check of the email-in mark.
- **Sources:** our design.
- **Baseline:** `[ ]` no safety rules exist.
- **Arabic and RTL:** the safety line follows interface language.
