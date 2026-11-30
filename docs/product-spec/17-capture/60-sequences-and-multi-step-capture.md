# 17.60 Multi step and guided capture

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover capture flows with several steps such as photographing a multi page handout. Core capture is 17.1 to 17.16.

### SEQ-001 Multi page scan session

- **Parent / sub-features:** SEQ-000 guided capture. Children SEQ-002 to SEQ-008.
- **What it does:** A session collects several photos into one document with reorder.
- **Rules and edge cases:**
  1. Add pages.
  2. Reorder.
  3. Delete page.
  4. Rotate.
  5. Save as PDF.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/scan.ts` (new), tests `packages/core/tests/scan.test.ts` (new)
- **Dependencies:** CAP-001
- **Acceptance:**
  - [ ] Order kept.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SEQ-002 Edge detection and crop

- **Parent / sub-features:** SEQ-001.
- **What it does:** Pages are cropped to edges with manual adjust.
- **Rules and edge cases:**
  1. Local detection.
  2. Manual handles.
  3. Keyboard alternative.
  4. Perspective fix.
  5. Reset.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/crop.ts` (new), tests `packages/core/tests/crop.test.ts` (new)
- **Dependencies:** SEQ-001
- **Acceptance:**
  - [ ] Manual adjust works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SEQ-003 Whiteboard capture

- **Parent / sub-features:** SEQ-001.
- **What it does:** A mode for whiteboard photos with glare reduction.
- **Rules and edge cases:**
  1. Local processing.
  2. Contrast boost.
  3. Before and after toggle.
  4. Alt prompt.
  5. Save original.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/board.ts` (new), tests `packages/core/tests/board.test.ts` (new)
- **Dependencies:** SEQ-001
- **Acceptance:**
  - [ ] Original kept.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SEQ-004 Voice then photo then note

- **Parent / sub-features:** SEQ-001.
- **What it does:** A guided flow records audio, adds photos and a note in one capture.
- **Rules and edge cases:**
  1. Steps visible.
  2. Skip any.
  3. Parts saved as one.
  4. Offline.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/mixed.ts` (new), tests `packages/core/tests/mixed.test.ts` (new)
- **Dependencies:** CMP-002
- **Acceptance:**
  - [ ] One capture holds parts.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SEQ-005 Camera permission flow

- **Parent / sub-features:** SEQ-001.
- **What it does:** The app explains camera use before asking.
- **Rules and edge cases:**
  1. Reason text.
  2. Deny path.
  3. Settings link.
  4. File picker alternative.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/permission.ts` (new), tests `packages/core/tests/permission.test.ts` (new)
- **Dependencies:** PSH-003
- **Acceptance:**
  - [ ] Alternative offered.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SEQ-006 Batch photo import

- **Parent / sub-features:** SEQ-001.
- **What it does:** Pick many photos from the library and group them.
- **Rules and edge cases:**
  1. Grouping by time.
  2. Preview.
  3. Cap.
  4. Progress.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/photos.ts` (new), tests `packages/core/tests/photos.test.ts` (new)
- **Dependencies:** SEQ-001
- **Acceptance:**
  - [ ] Grouping works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SEQ-007 Capture session recovery

- **Parent / sub-features:** SEQ-001.
- **What it does:** An interrupted session resumes with pages kept.
- **Rules and edge cases:**
  1. Autosave.
  2. Resume prompt.
  3. Discard.
  4. Storage cleanup.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/recovery.ts` (new), tests `packages/core/tests/recovery.test.ts` (new)
- **Dependencies:** SEQ-001
- **Acceptance:**
  - [ ] Resume works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SEQ-008 Guided capture tests

- **Parent / sub-features:** SEQ-001.
- **What it does:** Named test cases for page ordering, crop geometry and session recovery in multi page capture, with real numbers.
- **Rules and edge cases:**
  1. Order cases: pages [A,B,C] move C to index 0 gives [C,A,B]; delete B from [A,B,C] gives [A,C] and page numbers 1, 2; rotate page A 90 degrees three times equals 270 and a fourth time returns 0.
  2. Crop math: for a 4000 by 3000 image and four corner handles at (200,150), (3800,150), (3800,2850), (200,2850) the output size is 3600 by 2700; handles closer than 40 pixels to each other are rejected with `crop_too_small`.
  3. Perspective case: a quad with a top edge 10 percent shorter than the bottom yields a rectangle whose aspect ratio is within 1 percent of the average of the edge ratios.
  4. Recovery cases: a session of 5 pages killed after page 4 is saved reopens with 4 pages and the draft state; a page file missing on disk is listed as missing and the other pages open.
  5. Permission case: camera permission denied returns `camera_denied` and the import from files path stays available.
  6. All cases run in core with fake image buffers and no camera.
- **Data:** Fixtures `scan_fixtures.json`: 3 page orders, 4 crop quads, 2 recovery sessions.
- **API and events:** Functions under test: `reorderPages`, `deletePage`, `rotatePage`, `cropRect(quad, size)`, `validateQuad`, `recoverSession(dir)`.
- **UI:** One render test: the crop handle moves with arrow keys by 10 pixels and by 1 pixel with Shift.
- **Repo placement:** `packages/core/src/sequence/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SEQ-001
- **Acceptance:**
  - [ ] Reorder, delete and rotate give the listed results.
  - [ ] The 3600 by 2700 output is exact.
  - [ ] Handles under 40 pixels apart are rejected.
  - [ ] The 5 page session recovers 4 pages.
  - [ ] Denied camera leaves file import working.
- **Test plan:** Vitest `packages/core/tests/scan-sequence.test.ts`: `move_last_to_first`, `delete_middle_renumbers`, `rotate_four_times_zero`, `crop_4000x3000_to_3600x2700`, `quad_under_40px_rejected`, `perspective_aspect_within_1pct`, `recover_4_of_5_pages`, `missing_page_file_listed`, `camera_denied_import_available`, `arrow_keys_move_handle_10_and_1`.
- **Sources:** our design
- **Baseline:** `[ ]` none of these functions exist (no scan code under `packages/core/src` was found).
- **Arabic and RTL:** no direction-specific behavior.
