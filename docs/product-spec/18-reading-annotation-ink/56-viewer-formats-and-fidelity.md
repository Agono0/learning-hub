# 18.56 Viewer formats and rendering fidelity

**Status:** reachable - `packages/core/src/archive-limits.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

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
- **What it does:** Fixture based viewer tests, starting with what exists: an EPUB is not displayed as an EPUB, it is unpacked into Markdown chapters, and the archive reader has a strict set of limits and refusals that these tests pin.
- **Rules and edge cases:**
  1. Verified in `packages/core/src/ingest.ts` (`extractEpubBytes`): an EPUB is opened with `openBoundedZip(bytes, EPUB_LIMITS)`, read in spine order, and converted by `htmlFragmentToMarkdown` into chapters `{id, title, content}` with `title`, `author` and joined `content`; images, fonts, CSS, NCX and nav are never inflated.
  2. Verified in `packages/core/src/archive-limits.ts`: `EPUB_LIMITS` are input 100 MiB, one entry 16 MiB, 50000 entries, total inflated 128 MiB; it refuses ZIP64, encrypted entries, methods other than stored or deflate, duplicate names (also case only), overlapping or lying headers, CRC mismatch and trailing central directory bytes, and it never truncates silently.
  3. Verified: no PDF library or PDF reading code exists in `apps/web/src` or `packages/core/src` (grep for pdf.js and application/pdf found nothing), so the PDF rows of VWR-001 and VWR-002 are `[ ]` and their tests are written against a chosen library (open decision).
  4. Verified error text: a non ZIP file gives 'Invalid EPUB file' followed by a long dash and 'could not unpack ZIP archive'; other archive failures reuse the same prefix with the refusal reason.
  5. Fixture set (proposal): `epub-normal` (3 chapters), `epub-spine-order` (manifest order differs from spine), `epub-relative-paths`, `epub-missing-chapter`, `epub-no-opf`, `epub-lying-small-header`, `epub-big-unused-image` (accepted, never inflated), `epub-big-chapter` (refused), `epub-bomb` (refused), `not-a-zip`, `md-plain`, `txt-utf8-bom`, `html-article`.
  6. Render checks: a Markdown render of a chapter is compared by text content, not by pixel hash, and the heading count and link count are asserted; pixel hashes are used only for the PDF page renders and only on one reference platform.
  7. Anchor tests: a highlight on a chapter keeps its position after re-import of the same file (STB rules).
  8. Platform matrix: web desktop, web phone width, Tauri desktop; the same fixtures run in each and expected text content is identical.
- **Data:** Fixtures under `packages/core/tests/fixtures/viewer/` with `expected.json` per file `{title, author, chapterTitles[], charCount}`.
- **API and events:** `extractEpubBytes(bytes)` (exists).
- **UI:** Test only; failures name the fixture and the format.
- **Repo placement:** `packages/core/src/viewer/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** VWR-001
- **Acceptance:**
  - [ ] `epub-spine-order` yields chapters in spine order, not manifest order.
  - [ ] `epub-big-unused-image` imports and the image bytes are never inflated.
  - [ ] `epub-big-chapter` is refused with the archive message.
  - [ ] `epub-lying-small-header` is refused and no truncated chapter is returned.
  - [ ] `not-a-zip` gives the existing message.
  - [ ] The same fixtures give the same chapter titles on all three platforms.
- **Test plan:** Existing tests (read): `packages/core/tests/ingest.test.ts` ('unpacks an EPUB archive in spine order into clean Markdown chapters') and `packages/core/tests/archive-containment.test.ts` ('still extracts a normal EPUB', 'never inflates resources the parser does not read', 'does not refuse an oversized UNUSED entry, but refuses an oversized chapter', 'refuses a chapter listed in the OPF but missing from the archive', 'keeps multi-chapter spine order and resolves container-relative paths', 'refuses malformed edges: no OPF, unreadable OPF path', 'refuses a chapter whose header lies small', 'keeps the existing message for non-ZIP input'). New: `epub_expected_json_matches`, `md_plain_roundtrip`, `txt_bom_stripped`, `phone_width_same_text`, `tauri_same_text`, `pdf_page_render_hash_reference_platform` (blocked until a PDF library is chosen).
- **Sources:** `packages/core/src/ingest.ts`, `packages/core/src/archive-limits.ts`, `packages/core/tests/ingest.test.ts` and `packages/core/tests/archive-containment.test.ts` (read).
- **Baseline:** `[~]` EPUB to Markdown extraction with bounded archive reading and about 8 tests exists (verified); the fixture folder, expected files, platform matrix and all PDF tests are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
