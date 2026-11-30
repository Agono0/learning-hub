# 17.28 Document scanning

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover scanning, enhancement, quality, OCR layers, sensitive scans, batch scanning and note insertion. Core capture is 17.1 to 17.16.

### SCA-001 Document scanner

- **Parent / sub-features:** SCA-000 scanning. Children SCA-002 to SCA-008.
- **What it does:** A scan flow captures pages with edge detection, perspective correction and a multi page result.
- **Rules and edge cases:**
  1. Edges are detected and adjustable.
  2. Perspective is corrected.
  3. Pages can be reordered and deleted.
  4. Result is a PDF with an optional text layer.
  5. Scans stay on device until saved.
  6. Works offline.
- **Data:** scan PDF.
- **API and events:** event `capture.scanned`.
- **UI:** a scan flow.
- **Repo placement:** `packages/core/src/capture/scan.ts` (new), tests `packages/core/tests/scan.test.ts` (new)
- **Dependencies:** OCR-001, WRK-004
- **Acceptance:**
  - [ ] Edge detect and adjust.
  - [ ] Multi page.
  - [ ] Text layer optional.
  - [ ] Offline.
- **Test plan:** manual.
- **Sources:** platform scanning APIs (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SCA-002 Scan enhancement

- **Parent / sub-features:** SCA-001.
- **What it does:** Filters: original, grayscale, high contrast and shadow removal, applied non destructively.
- **Rules and edge cases:**
  1. Original is kept.
  2. Filters preview live.
  3. Per page or all pages.
  4. Black and white threshold slider.
  5. Export applies the filter.
  6. Names are text.
- **Data:** page versions.
- **API and events:** none.
- **UI:** a filter bar.
- **Repo placement:** `packages/core/src/capture/scan-filters.ts` (new), tests `packages/core/tests/scan-filters.test.ts` (new)
- **Dependencies:** SCA-001
- **Acceptance:**
  - [ ] Original kept.
  - [ ] Live preview.
  - [ ] All pages option.
  - [ ] Slider.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SCA-003 Scan size and quality

- **Parent / sub-features:** SCA-001.
- **What it does:** Quality presets keep files small: standard, high and archival.
- **Rules and edge cases:**
  1. Standard 150 dpi, high 300 dpi (proposal).
  2. Estimated size shows.
  3. Default is standard.
  4. Size cap per file follows the rules.
  5. Large scans split by choice.
  6. Presets named in words.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a quality picker.
- **Repo placement:** `packages/core/src/capture/scan-quality.ts` (new), tests `packages/core/tests/scan-quality.test.ts` (new)
- **Dependencies:** CAP-005
- **Acceptance:**
  - [ ] Presets named.
  - [ ] Estimate shown.
  - [ ] Cap follows rules.
  - [ ] Split option.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SCA-004 Text layer from scans

- **Parent / sub-features:** SCA-001.
- **What it does:** OCR adds a hidden text layer so scans are searchable and selectable.
- **Rules and edge cases:**
  1. OCR language choice.
  2. Layer aligns to the image.
  3. Search hits show on the image.
  4. Errors can be corrected (HWR-002 style).
  5. OCR runs in the background.
  6. Languages not supported say so.
- **Data:** text layer.
- **API and events:** event `capture.ocr_done`.
- **UI:** an OCR status.
- **Repo placement:** `packages/core/src/capture/scan-ocr.ts` (new), tests `packages/core/tests/scan-ocr.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Language choice.
  - [ ] Aligned.
  - [ ] Search hits.
  - [ ] Background.
- **Test plan:** fixture scans.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic OCR accuracy unverified; tested on a fixture set before claims.

### SCA-005 ID and receipts handling warning

- **Parent / sub-features:** SCA-001.
- **What it does:** Scans that look like IDs or cards get a local only suggestion.
- **Rules and edge cases:**
  1. Detection is on device and simple.
  2. Suggestion, not a block.
  3. Local only keeps it off sync.
  4. Can be turned off.
  5. Dismiss per scan.
  6. No cloud service.
- **Data:** flag.
- **API and events:** none.
- **UI:** a warning chip.
- **Repo placement:** `packages/core/src/capture/scan-sensitive.ts` (new), tests `packages/core/tests/scan-sensitive.test.ts` (new)
- **Dependencies:** CLN-002, CLN-003
- **Acceptance:**
  - [ ] Local detection.
  - [ ] Suggestion only.
  - [ ] Off option.
  - [ ] No cloud.
- **Test plan:** unit.
- **Sources:** detection accuracy unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SCA-006 Batch scanning

- **Parent / sub-features:** SCA-001.
- **What it does:** Scanning many pages in a row with auto capture and a counter.
- **Rules and edge cases:**
  1. Auto capture when steady.
  2. Counter shows pages.
  3. Manual shutter option.
  4. Pause and resume.
  5. Memory is cleared per page into storage.
  6. Cancel keeps pages scanned so far.
- **Data:** temp files.
- **API and events:** none.
- **UI:** a camera view.
- **Repo placement:** `packages/core/src/capture/scan-batch.ts` (new), tests `packages/core/tests/scan-batch.test.ts` (new)
- **Dependencies:** SCA-001
- **Acceptance:**
  - [ ] Auto capture.
  - [ ] Counter.
  - [ ] Cancel keeps pages.
  - [ ] Memory bounded.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SCA-007 Scan to note linking

- **Parent / sub-features:** SCA-001.
- **What it does:** A scan can be linked into a note as an image or as extracted text.
- **Rules and edge cases:**
  1. Insert as image or text.
  2. Source link kept.
  3. Alt text prompt.
  4. Text insertion shows original beside.
  5. Works in checklists.
  6. Undo removes it.
- **Data:** links.
- **API and events:** none.
- **UI:** an insert action.
- **Repo placement:** `packages/core/src/capture/scan-insert.ts` (new), tests `packages/core/tests/scan-insert.test.ts` (new)
- **Dependencies:** DFT-003
- **Acceptance:**
  - [ ] Image or text.
  - [ ] Source link.
  - [ ] Alt prompt.
  - [ ] Undo.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SCA-008 Scanning evidence table

- **Parent / sub-features:** SCA-001.
- **What it does:** A table lists scan features with states and devices tested.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Devices listed.
  3. Default untested.
  4. Updated per batch.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/scan-evidence.ts` (new), tests `packages/core/tests/scan-evidence.test.ts` (new)
- **Dependencies:** SCA-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Devices listed.
  - [ ] Default untested.
  - [ ] Updated.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
