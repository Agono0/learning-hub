# 18.33 Math, figures and complex content

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover formulas, figures, tables, PDF notes, columns, code and embedded media. Core reading is 18.4.

### MTH-001 Formulas in documents
- **Parent / sub-features:** MTH-000 math and figures. Children MTH-002 to MTH-008.
- **What it does:** Formulas in reflowable documents render as math with a copyable source and spoken text.
- **Rules and edge cases:**
  1. Source formats: MathML and LaTeX like text.
  2. Rendering uses a free library (choice open, unverified).
  3. Copy gives source.
  4. Spoken text comes from the source.
  5. Large formulas scroll inside a box.
  6. Annotations can attach to a formula as a whole.
- **Data:** none.
- **API and events:** none.
- **UI:** a math view.
- **Repo placement:** `packages/core/src/reading/math.ts` (new), tests `packages/core/tests/math.test.ts` (new)
- **Dependencies:** VCT-008, ANN-001
- **Acceptance:**
  - [ ] Renders.
  - [ ] Copy source.
  - [ ] Spoken text.
  - [ ] Whole formula anchor.
- **Test plan:** fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic math notation support unverified; right to left formulas listed open.

### MTH-002 Figures and captions
- **Parent / sub-features:** MTH-001.
- **What it does:** Figures open full screen with their caption and alt text.
- **Rules and edge cases:**
  1. Caption shown under the figure.
  2. Missing alt shows a prompt for the owner's copy.
  3. Zoom per MAG-003.
  4. Annotation on a figure uses regions.
  5. Figure list per document.
  6. Share a figure with its caption.
- **Data:** figure index.
- **API and events:** none.
- **UI:** a figure viewer.
- **Repo placement:** `packages/core/src/reading/figures.ts` (new), tests `packages/core/tests/figures.test.ts` (new)
- **Dependencies:** MAG-003
- **Acceptance:**
  - [ ] Caption shown.
  - [ ] Alt prompt.
  - [ ] Region annotation.
  - [ ] List exists.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MTH-003 Tables in documents
- **Parent / sub-features:** MTH-001.
- **What it does:** Tables are readable with sticky headers and a row by row mode.
- **Rules and edge cases:**
  1. Headers stay visible.
  2. Row by row mode for narrow screens.
  3. Copy as text or CSV.
  4. Screen readers get table roles.
  5. Search hits highlight in cells.
  6. Wide tables scroll inside.
- **Data:** none.
- **API and events:** none.
- **UI:** a table view.
- **Repo placement:** `packages/core/src/reading/tables.ts` (new), tests `packages/core/tests/tables.test.ts` (new)
- **Dependencies:** TXD-002
- **Acceptance:**
  - [ ] Sticky headers.
  - [ ] Row mode.
  - [ ] CSV copy.
  - [ ] Roles.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MTH-004 Footnotes and endnotes in PDF
- **Parent / sub-features:** MTH-001.
- **What it does:** Footnote links in PDFs open as popovers where the structure allows.
- **Rules and edge cases:**
  1. Only structured links work.
  2. Fallback is page jump.
  3. Popover shows text.
  4. Back returns to position.
  5. Unavailable says so.
  6. Keyboard works.
- **Data:** none.
- **API and events:** none.
- **UI:** a popover.
- **Repo placement:** `packages/core/src/reading/pdf-notes.ts` (new), tests `packages/core/tests/pdf-notes.test.ts` (new)
- **Dependencies:** EPB-003
- **Acceptance:**
  - [ ] Structured links.
  - [ ] Fallback.
  - [ ] Back returns.
  - [ ] Keyboard.
- **Test plan:** fixture.
- **Sources:** PDF structure quality varies (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MTH-005 Two column and complex layouts
- **Parent / sub-features:** MTH-001.
- **What it does:** Two column PDFs get a reading order that follows columns for selection and text to speech.
- **Rules and edge cases:**
  1. Order detection is best effort and flagged.
  2. User can fix order per page.
  3. Selection follows the order.
  4. TTS follows the order.
  5. Fixed order is stored.
  6. Fixture of 20 pages tested.
- **Data:** order data.
- **API and events:** none.
- **UI:** an order tool.
- **Repo placement:** `packages/core/src/reading/columns.ts` (new), tests `packages/core/tests/columns.test.ts` (new)
- **Dependencies:** CIT-005
- **Acceptance:**
  - [ ] Best effort flagged.
  - [ ] Per page fix.
  - [ ] TTS follows.
  - [ ] Stored.
- **Test plan:** fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MTH-006 Code blocks in documents
- **Parent / sub-features:** MTH-001.
- **What it does:** Code stays monospace with copy and line numbers optional.
- **Rules and edge cases:**
  1. Copy exact.
  2. Line numbers toggle.
  3. Horizontal scroll inside.
  4. Syntax color optional and never alone.
  5. Search works inside.
  6. Annotations by line.
- **Data:** none.
- **API and events:** none.
- **UI:** a code view.
- **Repo placement:** `packages/core/src/reading/code.ts` (new), tests `packages/core/tests/code.test.ts` (new)
- **Dependencies:** TXD-002
- **Acceptance:**
  - [ ] Exact copy.
  - [ ] Scroll inside.
  - [ ] Color not alone.
  - [ ] Line annotations.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MTH-007 Embedded media in documents
- **Parent / sub-features:** MTH-001.
- **What it does:** Embedded audio and video in EPUB play on tap with controls and captions where present.
- **Rules and edge cases:**
  1. No autoplay.
  2. Controls are accessible.
  3. Captions track shows if present.
  4. Remote media is not fetched without a tap.
  5. Offline media only if packaged.
  6. Annotations anchor at times.
- **Data:** none.
- **API and events:** none.
- **UI:** a media player.
- **Repo placement:** `packages/core/src/reading/media.ts` (new), tests `packages/core/tests/media.test.ts` (new)
- **Dependencies:** EPB-001
- **Acceptance:**
  - [ ] No autoplay.
  - [ ] Accessible controls.
  - [ ] Remote on tap.
  - [ ] Time anchors.
- **Test plan:** fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MTH-008 Complex content evidence table
- **Parent / sub-features:** MTH-001.
- **What it does:** A table lists content types with render state and fixtures.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Fixtures named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/content-evidence.ts` (new), tests `packages/core/tests/content-evidence.test.ts` (new)
- **Dependencies:** MTH-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Fixtures named.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
