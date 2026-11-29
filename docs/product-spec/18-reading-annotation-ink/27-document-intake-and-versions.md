# 18.27 Document intake and versions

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
- **Dependencies:** ['PDF-001', 'OCR-001']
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
- **Dependencies:** ['DCT-001', 'PGM-001']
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
- **What it does:** Documents of 1000 pages or 100 MB open fast by loading pages on demand.
- **Rules and edge cases:**
  1. Only visible pages and a buffer render.
  2. Memory use is capped.
  3. Search runs in the background.
  4. Annotations load by page.
  5. Progress is shown for indexing.
  6. The limit values are proposals to measure.
- **Data:** none.
- **API and events:** none.
- **UI:** a loading indicator.
- **Repo placement:** `packages/core/src/reading/large-docs.ts` (new), tests `packages/core/tests/large-docs.test.ts` (new)
- **Dependencies:** ['DCT-001', 'IRQ-001']
- **Acceptance:**
  - [ ] Pages on demand.
  - [ ] Memory cap.
  - [ ] Background search.
  - [ ] Measured values reported.
- **Test plan:** benchmark.
- **Sources:** limits are unmeasured proposals (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Dependencies:** ['DCT-001']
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
- **Dependencies:** ['ANN-006']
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
- **Dependencies:** ['CHR-004', 'ARV-005']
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
- **Dependencies:** ['CIT-002']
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
- **Dependencies:** ['DCT-001']
- **Acceptance:**
  - [ ] Table exists.
  - [ ] Evidence cited.
  - [ ] Open items have steps.
  - [ ] Updated.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
