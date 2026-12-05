# 18.27 Document intake and versions

**Status:** reachable - `apps/web/src/lib/api.ts` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover import checks, thumbnails, large files, duplicates, versions, deletion and licence notes. Core reading is 18.4.

### DCT-001 Document import checks

- **Parent / sub-features:** DCT-000 document intake. Children DCT-002 to DCT-008.
- **What it does:** Uploaded documents are checked for type, size, page count and readability before ingest finishes.
- **Rules and edge cases:**
  1. Accepted types come from one list.
  2. Encrypted PDFs ask for a password that is used once and not stored.
  3. Scanned PDFs without text are flagged and offered OCR (17.6).
  4. Corrupt files are refused with a reason.
  5. The result of the check is shown before saving.
  6. Limits follow the file rules.
- **Data:** ingest record.
- **API and events:** event `ingest.checked`.
- **UI:** a check result card.
- **Repo placement:** `packages/core/src/reading/intake.ts` (new), tests `packages/core/tests/intake.test.ts` (new)
- **Dependencies:** PDF-001, OCR-001
- **Acceptance:**
  - [ ] Type list single.
  - [ ] Password not stored.
  - [ ] Scans flagged.
  - [ ] Corrupt refused.
- **Test plan:** fixture files.
- **Sources:** `packages/core/src/ingest.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DCT-002 Page thumbnails and previews

- **Parent / sub-features:** DCT-001.
- **What it does:** Thumbnails render in the background and cache with a size cap.
- **Rules and edge cases:**
  1. Thumbnails are 160 px wide (proposal).
  2. They render lazily by visibility.
  3. Cache is capped and evictable.
  4. Missing thumbnails show page numbers.
  5. Rendering never blocks reading.
  6. Thumbnails follow reading direction.
- **Data:** cache.
- **API and events:** none.
- **UI:** a thumbnail strip.
- **Repo placement:** `packages/core/src/reading/thumbs.ts` (new), tests `packages/core/tests/thumbs.test.ts` (new)
- **Dependencies:** DCT-001, PGM-001
- **Acceptance:**
  - [ ] Lazy render.
  - [ ] Cap holds.
  - [ ] Never blocks.
  - [ ] Numbers fallback.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** strip order follows document direction.

### DCT-003 Large document handling

- **Parent / sub-features:** DCT-001.
- **What it does:** Large documents. The import routes have limits that disagree with each other: an EPUB can be 100 MiB by the archive rules and 50 MiB by the schema, but the route reads the request with the default 1 MiB cap, so a large EPUB is refused before either rule is reached. This entry fixes one set of limits and the on demand loading that makes them safe.
- **Rules and edge cases:**
  1. Verified: the EPUB archive reader accepts an archive up to 100 MiB, an entry up to 16 MiB, 50,000 entries and 128 MiB uncompressed in total, and refuses the rest (not truncated), with ZIP64, encrypted, duplicate named and inconsistent archives failing closed.
  2. Verified: the import route's schema allows the EPUB as base64 text up to 50 MiB (the message says 'EPUB payload exceeds the 50MB base64 limit'), which is about 37.5 MiB of file; but the route reads the body with the default request cap of 1 MiB (1,048,576 bytes) because it passes no size option, and the cap test's exception list was not found to name this route; so by reading a base64 body over 1 MiB, an EPUB file over about 786,000 bytes, is answered 413 'Request body too large' before the schema runs (not run, and another layer raising the cap was not found).
  3. Verified: a markdown or pasted text import has no maximum on `content` in its schema, so its limit is the same 1 MiB request cap (about 1,048,000 Latin characters but about 524,000 Arabic letters, since the cap counts UTF-8 bytes); the multimodal route, by contrast, allows 500,000 characters with its own raised cap.
  4. Verified: an article page import refuses a page over 5 MiB with 413 'The page is too large to import (5MB limit)'; a YouTube page is capped at 5 MiB and its caption file at 2 MiB; these are different numbers from the EPUB and text limits.
  5. Verified: the stored source keeps the whole extracted text in one `content` column, and the library list route returns the full content of up to 200 sources in one answer (see the shelf entries), so a 20 MB book makes every shelf read large.
  6. Verified: there is no PDF import mode in this route (modes are url, youtube, epub and markdown), so page counts for PDFs are decided elsewhere (the reader entries); the 1000 page figure in this entry is a proposal to measure.
  7. Rule: one limits table in core serves every import route and the reader: file size 100 MiB, text per source 5,000,000 characters (proposal, measured later), pages per document 2,000 (proposal); each route names the limit it hit in its message with the number ('EPUB is 120 MiB; the limit is 100 MiB').
  8. Rule: a file upload route takes the file as a stream (not base64 inside JSON), so the 1 MiB JSON cap does not apply to files; the route's own cap equals the table.
  9. Rule: a document is stored as chunks (about 50,000 characters each, split at paragraph ends) in a `source_chunks` table, and the list routes return only the source row without text; the reader loads the chunks around the current position and 2 chunks ahead; at most 5 chunks are held in memory at a time (proposal).
  10. Rule: indexing for search runs in the background chunk by chunk with a progress value (`indexed_chunks` of `chunk_count`) and the source is readable at once; search results from an unfinished index say 'still indexing, results may be incomplete'.
  11. Rule: annotations are loaded by chunk or page range, never all at once, and a document with more than 5,000 annotations shows a count until its page range is opened.
  12. Rule: when a limit refuses a file the learner keeps the choice to import the first part (the first N chapters, labeled partial); nothing is cut silently.
- **Data:** Proposed (migration 091 placeholder): table `source_chunks(source_id, position, text, char_count)` with a unique index on `(source_id, position)`; columns `chunk_count` and `indexed_chunks` on `sources`.
- **API and events:** Existing `POST /api/reading/ingest` (modes url, youtube, epub, markdown); proposed a multipart upload route with the one limits table, `GET /api/reading/{id}/chunks?from=&count=` and an index progress field on the source.
- **UI:** An import progress bar with the file size, an 'indexing 12 of 40' line on the source, a 'partial import' label, and size messages that name the numbers.
- **Repo placement:** `packages/core/src/reading/large-docs.ts` (new), tests `packages/core/tests/large-docs.test.ts` (new)
- **Dependencies:** DCT-001, IRQ-001
- **Acceptance:**
  - [ ] A 5 MiB EPUB imports, or is refused with a message naming 100 MiB and its own size, never 'Request body too large'.
  - [ ] A 120 MiB EPUB is refused naming both numbers.
  - [ ] The shelf list answer contains no source text.
  - [ ] The reader opens a 20 MB book showing the first screen before indexing ends.
  - [ ] Memory holds at most 5 chunks.
  - [ ] An import of the first 10 chapters is labeled partial.
- **Test plan:** Tests (web and core; the repo cap test was read by search only): `epub_over_1_mib_body_gets_413_today` (documents, by reading; needs a run to confirm), `epub_5_mib_imports` (fails today), `epub_100_mib_boundary_accepts_100_refuses_101`, `epub_archive_limits_entry_16_mib`, `markdown_no_schema_max_today` (documents), `markdown_arabic_cap_half_of_latin_today` (documents), `article_5_mib_message`, `limits_table_single_source`, `message_names_both_numbers` (fails today), `list_answer_has_no_content` (fails today), `chunks_split_at_paragraph_ends`, `reader_holds_max_5_chunks`, `indexing_progress_reported`, `search_incomplete_notice_while_indexing`, `partial_import_labeled`, `file_upload_is_not_base64_json`.
- **Sources:** `apps/web/src/server/handlers/reading/ingest/route.ts` (the four import modes, `MAX_ARTICLE_BYTES` 5 MiB, `MAX_EPUB_BASE64` 50 MiB in the schema, `readJson(req, ingestSchema)` with no size option, the markdown branch with no maximum on `content`), `apps/web/src/lib/api.ts` (`DEFAULT_JSON_BODY_BYTES` 1 MiB, answered 413 before parsing), `apps/web/tests/request-size-policy.test.ts` (the exception list names `ingest/multimodal/route.ts` and, in the lines searched, no reading route), `packages/core/src/archive-limits.ts` (`EPUB_LIMITS`: 100 MiB archive, 16 MiB per entry, 50,000 entries, 128 MiB total uncompressed; `APKG_LIMITS` 100 MiB, 64 MiB, 100,000 entries, 128 MiB) and `apps/web/src/server/handlers/ingest/multimodal/route.ts` (`MAX_CONTENT_CHARS` 500,000); all by reading, none run.
- **Baseline:** `[~]` archive limits for EPUB and apkg, per mode size caps for articles and YouTube, and 413 refusals exist (read); a consistent limits table, a streamed upload, chunk storage, on demand loading, background indexing progress and partial import are `[ ]`; observed defect by reading: the EPUB route's 50 MiB schema limit is unreachable behind the 1 MiB body cap.
- **Arabic and RTL:** Arabic text uses about 2 bytes per letter, so byte limits are reached at half the character count; messages state sizes in bytes and megabytes and the chunk split never cuts inside a word or between a letter and its marks.

### DCT-004 Duplicate document detection

- **Parent / sub-features:** DCT-001.
- **What it does:** A file with the same hash as an existing document offers open existing or add anyway.
- **Rules and edge cases:**
  1. Hash is computed on device.
  2. Same name different hash is not a duplicate.
  3. Add anyway keeps both.
  4. Annotations belong to one document id.
  5. The prompt shows the existing item.
  6. Works offline.
- **Data:** `file_hash`.
- **API and events:** none.
- **UI:** a prompt.
- **Repo placement:** `packages/core/src/reading/dupes.ts` (new), tests `packages/core/tests/dupes.test.ts` (new)
- **Dependencies:** DCT-001
- **Acceptance:**
  - [ ] Hash on device.
  - [ ] Prompt offered.
  - [ ] Both kept if chosen.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DCT-005 Document versions

- **Parent / sub-features:** DCT-001.
- **What it does:** A new file version can replace a document and carry annotations by anchor matching.
- **Rules and edge cases:**
  1. Matching uses text quotes.
  2. A report lists matched and lost marks.
  3. Lost marks stay as needs anchor.
  4. The old file is kept for 30 days.
  5. Replace needs confirm.
  6. The version list shows dates.
- **Data:** `doc_versions`, migration `072` (placeholder).
- **API and events:** event `reading.version_replaced`.
- **UI:** a replace dialog.
- **Repo placement:** `packages/core/src/reading/versions.ts` (new), tests `packages/core/tests/versions.test.ts` (new)
- **Dependencies:** ANN-006
- **Acceptance:**
  - [ ] Quote matching.
  - [ ] Report shown.
  - [ ] Old file kept.
  - [ ] Confirm.
- **Test plan:** fixture.
- **Sources:** `packages/core/src/anchored/` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DCT-006 Document deletion and storage

- **Parent / sub-features:** DCT-001.
- **What it does:** Deleting a document asks what happens to its notes and removes files after the trash period.
- **Rules and edge cases:**
  1. Choices: keep notes as orphans or delete them.
  2. Trash holds 30 days.
  3. Storage frees after purge.
  4. Shared documents notify collaborators by policy.
  5. Bulk delete shows counts.
  6. Undo in trash.
- **Data:** trash.
- **API and events:** event `reading.doc_deleted`.
- **UI:** a delete dialog.
- **Repo placement:** `packages/core/src/reading/delete.ts` (new), tests `packages/core/tests/delete.test.ts` (new)
- **Dependencies:** CHR-004, ARV-005
- **Acceptance:**
  - [ ] Notes choice.
  - [ ] 30 day trash.
  - [ ] Counts shown.
  - [ ] Undo.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DCT-007 Document permissions and licence notes

- **Parent / sub-features:** DCT-001.
- **What it does:** Each document records where it came from and a user note on licence, with no checks claimed.
- **Rules and edge cases:**
  1. Source field: file, link, scan.
  2. A free text licence note.
  3. No claim of rights is made by the app.
  4. Share dialogs warn that the user must have the right to share.
  5. Notes are exported.
  6. No automated licence detection.
- **Data:** fields.
- **API and events:** none.
- **UI:** a source and note section.
- **Repo placement:** `packages/core/src/reading/licence.ts` (new), tests `packages/core/tests/licence.test.ts` (new)
- **Dependencies:** CIT-002
- **Acceptance:**
  - [ ] Source field.
  - [ ] Warning on share.
  - [ ] Notes exported.
  - [ ] No detection.
- **Test plan:** unit.
- **Sources:** legal wording not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DCT-008 Intake evidence table

- **Parent / sub-features:** DCT-001.
- **What it does:** A table lists each intake check, its state and the file it was verified in.
- **Rules and edge cases:**
  1. States: verified, partial, open.
  2. The table cites files read.
  3. Open items name a next step.
  4. Updated per batch.
  5. No state without evidence.
  6. Kept in the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/intake-evidence.ts` (new), tests `packages/core/tests/intake-evidence.test.ts` (new)
- **Dependencies:** DCT-001
- **Acceptance:**
  - [ ] Table exists.
  - [ ] Evidence cited.
  - [ ] Open items have steps.
  - [ ] Updated.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
