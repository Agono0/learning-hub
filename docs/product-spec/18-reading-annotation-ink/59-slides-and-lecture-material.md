# 18.59 Slides and lecture material

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover reading and annotating slide decks and lecture handouts. Core reading is 18.4.

### SLM-001 Slide as page

- **Parent / sub-features:** SLM-000 slides. Children SLM-002 to SLM-008.
- **What it does:** Slide decks open as pages with notes space beside each.
- **Rules and edge cases:**
  1. PDF decks.
  2. Note pane per slide.
  3. Slide number in anchors.
  4. Handout layout.
  5. Keyboard next and previous.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/pages.ts` (new), tests `packages/core/tests/pages.test.ts` (new)
- **Dependencies:** VWR-002
- **Acceptance:**
  - [ ] Note stored per slide.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLM-002 Slide thumbnails strip

- **Parent / sub-features:** SLM-001.
- **What it does:** A strip of thumbnails with annotation markers.
- **Rules and edge cases:**
  1. Markers for notes.
  2. Keyboard.
  3. Alt text from slide text.
  4. Lazy load.
  5. Large decks.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/strip.ts` (new), tests `packages/core/tests/strip.test.ts` (new)
- **Dependencies:** SLM-001
- **Acceptance:**
  - [ ] Markers show.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLM-003 Lecture timeline link

- **Parent / sub-features:** SLM-001.
- **What it does:** Notes can store a lecture time to link with an audio recording.
- **Rules and edge cases:**
  1. Time stamp.
  2. Jump to audio.
  3. Optional.
  4. Offline.
  5. Edit.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/timeline.ts` (new), tests `packages/core/tests/timeline.test.ts` (new)
- **Dependencies:** AUD-001
- **Acceptance:**
  - [ ] Jump works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLM-004 Slide text extraction

- **Parent / sub-features:** SLM-001.
- **What it does:** Text from slides is searchable.
- **Rules and edge cases:**
  1. Embedded text first.
  2. OCR fallback.
  3. Notes in speaker notes if present.
  4. Index.
  5. Arabic.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/text.ts` (new), tests `packages/core/tests/text.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Search finds slide text.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLM-005 Annotate on slides with ink

- **Parent / sub-features:** SLM-001.
- **What it does:** Ink over slides keeps slide alignment at all zooms.
- **Rules and edge cases:**
  1. Vector coordinates.
  2. Zoom safe.
  3. Palm.
  4. Export with ink.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Ink aligned at zoom.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLM-006 Slide to notes outline

- **Parent / sub-features:** SLM-001.
- **What it does:** Slide titles produce an outline for notes.
- **Rules and edge cases:**
  1. Titles.
  2. Page numbers.
  3. Edit.
  4. Export.
  5. Fallback.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/outline.ts` (new), tests `packages/core/tests/outline.test.ts` (new)
- **Dependencies:** OTL-001
- **Acceptance:**
  - [ ] Outline built.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLM-007 Presenting mode not included

- **Parent / sub-features:** SLM-001.
- **What it does:** Presenting slides is out of scope; the spec says capture and annotate only.
- **Rules and edge cases:**
  1. Statement.
  2. Reason.
  3. Alternative.
  4. Revisit rule.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/scope.ts` (new), tests `packages/core/tests/scope.test.ts` (new)
- **Dependencies:** SLM-001
- **Acceptance:**
  - [ ] Statement present.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLM-008 Handout export

- **Parent / sub-features:** SLM-001.
- **What it does:** Export slides with notes as a PDF handout.
- **Rules and edge cases:**
  1. Layout options.
  2. Notes beside slides.
  3. Page size.
  4. Ink included.
  5. Order.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/slides/handout.ts` (new), tests `packages/core/tests/handout.test.ts` (new)
- **Dependencies:** SLM-001
- **Acceptance:**
  - [ ] Notes included.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
