# 18.56 Viewer formats and rendering fidelity

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover which formats the reader opens and how faithfully. Core reading is 18.4.

### VWR-001 Format support table
- **Parent / sub-features:** VWR-000 viewer. Children VWR-002 to VWR-008.
- **What it does:** One table lists supported formats and known limits: PDF, EPUB, HTML, markdown, images, text.
- **Rules and edge cases:**
  1. Status per format.
  2. Limits written.
  3. Unverified rows marked.
  4. Updated per release.
  5. Links to fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/table.ts` (new), tests `packages/core/tests/table.test.ts` (new)
- **Dependencies:** RDG-001
- **Acceptance:**
  - [ ] Every format has a row.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VWR-002 PDF rendering fidelity
- **Parent / sub-features:** VWR-001.
- **What it does:** PDFs render with fonts embedded or fallback and a notice on problems.
- **Rules and edge cases:**
  1. Fallback font notice.
  2. Large page speed.
  3. Annotation layer kept.
  4. Password PDFs handled.
  5. Fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/pdf.ts` (new), tests `packages/core/tests/pdf.test.ts` (new)
- **Dependencies:** VWR-001
- **Acceptance:**
  - [ ] Notice on missing font.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VWR-003 EPUB rendering
- **Parent / sub-features:** VWR-001.
- **What it does:** EPUB 2 and 3 render with the user's type settings.
- **Rules and edge cases:**
  1. Fixed layout noted.
  2. Media overlays out of scope.
  3. Fonts.
  4. RTL books.
  5. Fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/epub.ts` (new), tests `packages/core/tests/epub.test.ts` (new)
- **Dependencies:** VWR-001
- **Acceptance:**
  - [ ] RTL book opens right to left.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VWR-004 Markdown and text files
- **Parent / sub-features:** VWR-001.
- **What it does:** Markdown renders safely with no scripts.
- **Rules and edge cases:**
  1. Sanitized html.
  2. Tables and code.
  3. Math as text.
  4. Links confirm.
  5. Fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/md.ts` (new), tests `packages/core/tests/md.test.ts` (new)
- **Dependencies:** VWR-001
- **Acceptance:**
  - [ ] Scripts removed.
- **Test plan:** Security test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VWR-005 Image documents and scans
- **Parent / sub-features:** VWR-001.
- **What it does:** Images open as pages with OCR option.
- **Rules and edge cases:**
  1. Multi image sets.
  2. Order.
  3. OCR on request.
  4. Zoom.
  5. Memory limits.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/images.ts` (new), tests `packages/core/tests/images.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Order kept.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VWR-006 Large document performance
- **Parent / sub-features:** VWR-001.
- **What it does:** Documents of 1000 pages open and scroll smoothly.
- **Rules and edge cases:**
  1. Page virtualization.
  2. Budget open under 2 s (proposal).
  3. Memory cap.
  4. Test device list.
  5. Report.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/perf.ts` (new), tests `packages/core/tests/perf.test.ts` (new)
- **Dependencies:** VWR-001
- **Acceptance:**
  - [ ] Budget met.
- **Test plan:** Perf test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VWR-007 Damaged or odd files
- **Parent / sub-features:** VWR-001.
- **What it does:** Corrupt files fail with a clear message and offer raw access.
- **Rules and edge cases:**
  1. No crash.
  2. Message.
  3. Copy file out.
  4. Report problem local.
  5. Fuzz tests.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/damaged.ts` (new), tests `packages/core/tests/damaged.test.ts` (new)
- **Dependencies:** VWR-001
- **Acceptance:**
  - [ ] No crash on fuzz.
- **Test plan:** Fuzz.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VWR-008 Viewer tests
- **Parent / sub-features:** VWR-001.
- **What it does:** Fixture based tests per format and platform.
- **Rules and edge cases:**
  1. Fixture set.
  2. Render hash checks.
  3. Anchor tests.
  4. Platform matrix.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/viewer/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** VWR-001
- **Acceptance:**
  - [ ] Fixtures render.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
