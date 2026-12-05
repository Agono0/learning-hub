# 17.27 Capture workflows by situation

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover lecture, reading, group, field, reference, daily and exam situations for capture. Core capture is 17.1 to 17.16.

### WRK-001 Lecture capture workflow

- **Parent / sub-features:** WRK-000 persona workflows. Children WRK-002 to WRK-008.
- **What it does:** A guided flow for lectures: start a session, capture text, photos and audio under one title, and file afterwards.
- **Rules and edge cases:**
  1. One session groups captures with a title and time.
  2. Quick add buttons for photo, note and voice.
  3. Ending the session shows a filing card.
  4. Session notes merge by option.
  5. Works offline end to end.
  6. Battery use is shown on long sessions (BTH-001).
- **Data:** `capture_sessions`, migration `075` (placeholder).
- **API and events:** event `capture.session_ended`.
- **UI:** a session bar.
- **Repo placement:** `packages/core/src/capture/lecture.ts` (new), tests `packages/core/tests/lecture.test.ts` (new)
- **Dependencies:** CXS-003, BTH-001
- **Acceptance:**
  - [ ] Session groups items.
  - [ ] Quick add works.
  - [ ] Filing card.
  - [ ] Offline.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** titles and notes take their own direction.

### WRK-002 Reading capture workflow

- **Parent / sub-features:** WRK-001.
- **What it does:** While reading, a quick note anchors to the source with page label and quote.
- **Rules and edge cases:**
  1. A shortcut adds a note at the position.
  2. Quote and page label are filled.
  3. The note shows in the annotation list.
  4. Works from the clipboard too.
  5. Source is kept on filing.
  6. No retyping of source data.
- **Data:** annotation rows.
- **API and events:** none.
- **UI:** a quick note.
- **Repo placement:** `packages/core/src/capture/reading-note.ts` (new), tests `packages/core/tests/reading-note.test.ts` (new)
- **Dependencies:** ARV-001, CIT-001
- **Acceptance:**
  - [ ] Position filled.
  - [ ] In the list.
  - [ ] Clipboard works.
  - [ ] Source kept.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WRK-003 Meeting and group study notes

- **Parent / sub-features:** WRK-001.
- **What it does:** A shared notes page for a study group with names on contributions.
- **Rules and edge cases:**
  1. Only named members can edit.
  2. Each block shows its author.
  3. Edits are merged with HND-004 rules.
  4. Leaving removes edit rights.
  5. Export keeps authors.
  6. Private notes stay private.
- **Data:** shared note.
- **API and events:** event `capture.shared_edit`.
- **UI:** an authored view.
- **Repo placement:** `packages/core/src/capture/group-notes.ts` (new), tests `packages/core/tests/group-notes.test.ts` (new)
- **Dependencies:** ARV-005, CLN-001
- **Acceptance:**
  - [ ] Named editing.
  - [ ] Authors shown.
  - [ ] Leaving removes rights.
  - [ ] Private stays private.
- **Test plan:** two user test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WRK-004 Field and photo capture workflow

- **Parent / sub-features:** WRK-001.
- **What it does:** A flow for whiteboards and book pages: photo, crop, OCR and file in three taps.
- **Rules and edge cases:**
  1. Camera opens fast.
  2. Crop uses edge detection with manual fix.
  3. OCR is optional with a language choice.
  4. Result shows the original and the text.
  5. Files go to the chosen course.
  6. Works offline with OCR on device where available.
- **Data:** attachments.
- **API and events:** event `capture.photo_ocr`.
- **UI:** a scan flow.
- **Repo placement:** `packages/core/src/capture/field.ts` (new), tests `packages/core/tests/field.test.ts` (new)
- **Dependencies:** OCR-001, DFT-006
- **Acceptance:**
  - [ ] Three taps.
  - [ ] Manual crop fix.
  - [ ] Both shown.
  - [ ] Offline.
- **Test plan:** manual.
- **Sources:** on device OCR support differs by platform (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WRK-005 Quick reference cards from captures

- **Parent / sub-features:** WRK-001.
- **What it does:** A capture can be pinned as a reference card and opened from any screen.
- **Rules and edge cases:**
  1. Cards open in a small panel.
  2. They persist across screens.
  3. Up to 5 cards open (proposal).
  4. Close is always visible.
  5. Cards are read only in the panel.
  6. Not available in exam mode.
- **Data:** pins.
- **API and events:** none.
- **UI:** a panel.
- **Repo placement:** `packages/core/src/capture/reference.ts` (new), tests `packages/core/tests/reference.test.ts` (new)
- **Dependencies:** PAL-005
- **Acceptance:**
  - [ ] Panel opens anywhere.
  - [ ] Max five.
  - [ ] Read only.
  - [ ] Exam off.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WRK-006 Daily capture summary

- **Parent / sub-features:** WRK-001.
- **What it does:** An optional daily list shows what was captured today and what is unfiled.
- **Rules and edge cases:**
  1. Off by default.
  2. Shows counts and titles.
  3. Follows quiet hours.
  4. One action files all to a chosen course.
  5. Skippable.
  6. No streak language.
- **Data:** derived.
- **API and events:** none.
- **UI:** a summary card.
- **Repo placement:** `packages/core/src/capture/daily.ts` (new), tests `packages/core/tests/daily.test.ts` (new)
- **Dependencies:** RLS-004
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Counts shown.
  - [ ] File all.
  - [ ] No streak.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WRK-007 Capture for exams: allowed material only

- **Parent / sub-features:** WRK-001.
- **What it does:** During exam mode capture is limited to what the exam rules allow, with a visible state.
- **Rules and edge cases:**
  1. Exam mode restricts capture sources.
  2. The state shows in the capture bar.
  3. Blocked actions say why.
  4. No data is lost; captures wait.
  5. Rules come from the exams spec.
  6. A test enters exam mode and tries all routes.
- **Data:** mode flag.
- **API and events:** none.
- **UI:** a mode banner.
- **Repo placement:** `packages/core/src/capture/exam-mode.ts` (new), tests `packages/core/tests/exam-mode.test.ts` (new)
- **Dependencies:** WRK-001
- **Acceptance:**
  - [ ] Restricts sources.
  - [ ] Reason shown.
  - [ ] Captures wait.
  - [ ] Test covers routes.
- **Test plan:** unit.
- **Sources:** exams spec rules not read in full (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WRK-008 Workflow evidence table

- **Parent / sub-features:** WRK-001.
- **What it does:** A table lists each workflow, its state and test method.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Manual tests named.
  3. Updated per batch.
  4. Open items have steps.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/workflow-evidence.ts` (new), tests `packages/core/tests/workflow-evidence.test.ts` (new)
- **Dependencies:** WRK-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Methods named.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
