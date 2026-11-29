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
- **What it does:** Tests for ordering, crop and recovery.
- **Rules and edge cases:**
  1. Order cases.
  2. Crop math.
  3. Recovery.
  4. Permission.
  5. CI where practical.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/sequence/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SEQ-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
