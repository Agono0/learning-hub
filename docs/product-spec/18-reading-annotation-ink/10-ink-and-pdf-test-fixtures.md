# 18.10 Ink and PDF fixtures, visual regression and calibration

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Every entry here is a test asset or a measurement rule for the ink and reading surfaces. Research: none specific; the existing component `apps/web/src/ui/InkPad.tsx` is the anchor.

### IVR-001 Ink fixture pages with expected renders

- **Parent / sub-features:** IVR-000 fixtures. Children IVR-002 visual diff, IVR-003 stroke round trip.
- **What it does:** A set of fixture pages covers the ink model: straight lines, curves, pressure ramps, dashes, highlighter overlaps, shapes, layers and a 5,000 stroke page.
- **Rules and edge cases:**
  1. Each fixture is a JSON stroke file plus a PNG baseline at 1x and 2x.
  2. A fixture exists per pen pattern and per eraser mode.
  3. Baselines are regenerated only with a reviewed change.
  4. A fixture that renders differently on two platforms records the difference as a known delta.
  5. The set includes one page with Arabic text under ink.
- **Data:** fixture files under `packages/core/tests/fixtures/ink/` (new).
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `packages/core/tests/ink-fixtures.test.ts` (new), fixtures directory (new).
- **Dependencies:** INK-001, INK-002, INK-005.
- **Acceptance:**
  - [ ] Eight fixtures exist with 1x and 2x baselines.
  - [ ] Each pattern and eraser mode is covered.
  - [ ] Baselines change only with a review.
  - [ ] Platform deltas are recorded.
- **Test plan:** render all fixtures, compare, record deltas.
- **Sources:** our design.
- **Baseline:** `[ ]` no ink fixtures exist.
- **Arabic and RTL:** the Arabic text under ink fixture checks that text stays readable.

### IVR-002 Visual regression for reader layouts

- **Parent / sub-features:** IVR-001, RDG-003.
- **What it does:** Reader screens are captured at fixed widths and themes and compared, so a typography change that breaks measure or spacing is caught.
- **Rules and edge cases:**
  1. Captures cover four widths, three themes and two directions.
  2. A diff over 0.5 percent of pixels fails.
  3. Text is rendered from a fixed fixture with Arabic and Latin paragraphs.
  4. Font loading is awaited before capture.
  5. A capture that times out is reported as a failure, not skipped.
- **Data:** baseline images.
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `apps/web/tests/reader-visual.test.ts` (new), baselines under `apps/web/tests/screenshots/reader/` (new).
- **Dependencies:** RDG-003, RAX-006.
- **Acceptance:**
  - [ ] 24 combinations are captured.
  - [ ] A 0.5 percent diff fails.
  - [ ] Arabic and Latin paragraphs are in the fixture.
  - [ ] Timeouts fail rather than skip.
- **Test plan:** create baselines, inject a spacing change and check the failure.
- **Sources:** our design.
- **Baseline:** `[ ]` no reader visual tests exist.
- **Arabic and RTL:** six of the combinations are RTL with the Arabic font.

### IVR-003 Stroke round trip through save, sync and reload

- **Parent / sub-features:** IVR-001, INK-001.
- **What it does:** A fixture page saved, synced to a second device, and reloaded has identical stroke count, order, points and widths.
- **Rules and edge cases:**
  1. Comparison is on the serialized payload after canonical ordering.
  2. Floating point values compare within a fixed epsilon.
  3. The test covers a page with 500 strokes and one with 5,000.
  4. A merge from a second author preserves both authors' strokes.
  5. A failed sync retries and still produces an identical page.
- **Data:** none.
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `packages/core/tests/ink-roundtrip.test.ts` (new).
- **Dependencies:** INK-001, area 12.
- **Acceptance:**
  - [ ] Payloads match within epsilon after sync.
  - [ ] Both page sizes pass.
  - [ ] Two author merge keeps both sets.
  - [ ] A retried sync produces an identical page.
- **Test plan:** two device simulation, unit on canonical ordering, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no round trip test exists.
- **Arabic and RTL:** no direction-specific behavior.

### IVR-004 PDF fixtures: digital, scanned, Arabic, broken

- **Parent / sub-features:** IVR-000, PDF-002.
- **What it does:** A fixed set of PDFs covers a digital text PDF, a scanned PDF, an Arabic PDF, a two-column PDF, a password protected PDF and a file with one corrupt page.
- **Rules and edge cases:**
  1. Each fixture states the expected page count, text presence and first page snippet.
  2. The Arabic fixture states the expected logical text of one paragraph.
  3. The corrupt page fixture expects a placeholder and no crash.
  4. Fixture files stay under 5 MB each.
  5. A fixture that fails to open in a reference viewer is replaced, not patched in tests.
- **Data:** fixture PDFs under `apps/web/tests/fixtures/pdf/` (new).
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `apps/web/tests/pdf-fixtures.test.ts` (new).
- **Dependencies:** PDF-001, PDF-002.
- **Acceptance:**
  - [ ] Six fixtures exist with expectations.
  - [ ] The Arabic paragraph matches logically.
  - [ ] The corrupt page shows a placeholder.
  - [ ] Each file is under 5 MB.
- **Test plan:** run the fixtures through open and extract, record results.
- **Sources:** our design; no third party corpus is used, all fixtures are ours.
- **Baseline:** `[ ]` no PDF fixtures exist.
- **Arabic and RTL:** the Arabic fixture is the direction gate for extraction order.

### IVR-005 Anchor stability test over edits

- **Parent / sub-features:** IVR-000, ANN-002.
- **What it does:** A highlight fixture is subjected to six edits (text before, text after, block split, block merge, reorder, delete) and the anchor state is asserted after each.
- **Rules and edge cases:**
  1. Each edit has an expected state: resolved, moved, or detached.
  2. The quote is never changed by the test.
  3. A split that keeps the quote in one block resolves.
  4. A merge that keeps the quote resolves.
  5. A delete of the containing block detaches.
- **Data:** fixture documents and highlights.
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `packages/core/tests/anchor-stability.test.ts` (new).
- **Dependencies:** ANN-002.
- **Acceptance:**
  - [ ] Six edits assert three states correctly.
  - [ ] The quote is unchanged.
  - [ ] Split and merge resolve.
  - [ ] A block delete detaches.
- **Test plan:** run the six edits, compare with expectations.
- **Sources:** our design.
- **Baseline:** `[ ]` no anchor tests exist.
- **Arabic and RTL:** one fixture uses Arabic text with diacritics.

### IVR-006 Touch and stylus input simulation fixtures

- **Parent / sub-features:** IVR-000, INK-009.
- **What it does:** Recorded pointer sequences for pen, finger, palm and multi-touch are replayed against the ink surface and the resulting stroke count and selection are asserted.
- **Rules and edge cases:**
  1. Each recording includes pointer type, pressure, tilt and timestamps.
  2. A palm recording expects zero strokes.
  3. A two finger recording expects a zoom change and zero strokes.
  4. A pen plus palm recording expects strokes only from the pen.
  5. Recordings are anonymized and contain no user content.
- **Data:** recordings under `apps/web/tests/fixtures/pointer/` (new).
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `apps/web/tests/pointer-replay.test.ts` (new).
- **Dependencies:** INK-009, INP-007.
- **Acceptance:**
  - [ ] Four recordings replay deterministically.
  - [ ] Palm produces zero strokes.
  - [ ] Two fingers produce no strokes.
  - [ ] Recordings contain no user content.
- **Test plan:** replay on the fixture page, assert counts, manual comparison on device.
- **Sources:** our design.
- **Baseline:** `[ ]` no pointer fixtures exist.
- **Arabic and RTL:** no direction-specific behavior.

### IVR-007 Handwriting and OCR quality reporting

- **Parent / sub-features:** IVR-000, OCR-002, IKT-007.
- **What it does:** A reporting job runs the recognition fixtures and publishes character error rates per language and per class, without gating until a baseline is agreed.
- **Rules and edge cases:**
  1. Rates are reported per class: printed clean, printed photo, handwritten, Arabic printed, Arabic handwritten.
  2. A rate is compared to the previous run and the delta is shown.
  3. No rate is described as accuracy without stating the fixture set version.
  4. A regression over 2 percentage points opens an issue automatically.
  5. The report is a markdown table committed nightly.
- **Data:** report files.
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `scripts/ocr-report.mjs` (new), `.github/workflows` (existing) nightly job.
- **Dependencies:** OCR-002, IKT-007.
- **Acceptance:**
  - [ ] Five classes are reported.
  - [ ] The delta against the previous run appears.
  - [ ] The fixture set version is stated.
  - [ ] A 2 point regression opens an issue.
- **Test plan:** run the report twice and check the delta.
- **Sources:** our design; quality claims stay `[unverified]` until the first baseline.
- **Baseline:** `[ ]` no reporting job exists.
- **Arabic and RTL:** the Arabic classes are separate rows, not merged into one.

### IVR-008 Export fidelity fixtures for ink and annotations

- **Parent / sub-features:** IVR-001, INK-008, RAX-007.
- **What it does:** Export outputs are compared against stored files for PNG at three scales, SVG paths, the JSON page bundle, markdown with annotations and a flattened PDF.
- **Rules and edge cases:**
  1. PNG comparison uses a pixel diff tolerance of 0.1 percent.
  2. SVG comparison is structural: path count, widths and colors.
  3. The JSON bundle round trips to an identical page.
  4. Markdown comparison is exact text.
  5. The flattened PDF is compared by rendered page images at 72 dpi.
- **Data:** expected files per fixture.
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `packages/core/tests/export-fidelity.test.ts` (new), expected files under `packages/core/tests/fixtures/export/` (new).
- **Dependencies:** INK-008, RAX-007.
- **Acceptance:**
  - [ ] Five export formats have expected files.
  - [ ] PNG tolerance is 0.1 percent.
  - [ ] SVG is compared structurally.
  - [ ] The PDF is compared by rendered images.
- **Test plan:** run exports, compare, update expectations only with a review.
- **Sources:** our design.
- **Baseline:** `[ ]` no export fixtures exist.
- **Arabic and RTL:** one fixture exports an Arabic page and checks shaping in the PDF.
