# 17.23 Web clipping cleanup and highlights

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover cleaning clipped pages, tables, images, gated pages, language, highlights and quality checks. Core capture is 17.1 to 17.16.

### TXD-001 Clean web clippings
- **Parent / sub-features:** TXD-000 clipping cleanup. Children TXD-002 to TXD-008.
- **What it does:** A clipped page is reduced to readable text with headings, lists and links, without scripts or trackers.
- **Rules and edge cases:**
  1. Extraction keeps headings, paragraphs, lists, tables and links.
  2. Scripts, styles and tracking images are dropped.
  3. Ads and navigation are removed on a best effort basis; the result says so.
  4. The original URL is kept.
  5. The user can switch to the raw selection.
  6. Extraction runs on device or server with no paid service.
- **Data:** capture body field.
- **API and events:** event `capture.cleaned`.
- **UI:** a clean view toggle.
- **Repo placement:** `packages/core/src/capture/clean.ts` (new), tests `packages/core/tests/clean.test.ts` (new)
- **Dependencies:** ['BKL-001', 'RDG-001']
- **Acceptance:**
  - [ ] Structure kept.
  - [ ] Scripts dropped.
  - [ ] Best effort stated.
  - [ ] Raw toggle.
- **Test plan:** fixture pages test.
- **Sources:** our design; extraction library choice open (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TXD-002 Tables and code in clippings
- **Parent / sub-features:** TXD-001.
- **What it does:** Tables become real tables and code blocks keep spacing.
- **Rules and edge cases:**
  1. Tables keep header rows.
  2. Wide tables scroll inside their box.
  3. Code keeps monospace and indentation.
  4. Copy of code is exact.
  5. Images of tables are kept as images.
  6. Screen readers get table structure.
- **Data:** none.
- **API and events:** none.
- **UI:** table view.
- **Repo placement:** `packages/core/src/capture/tables.ts` (new), tests `packages/core/tests/tables.test.ts` (new)
- **Dependencies:** ['TXD-001']
- **Acceptance:**
  - [ ] Header rows kept.
  - [ ] Code exact.
  - [ ] Scroll in box.
  - [ ] Table structure exposed.
- **Test plan:** fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TXD-003 Images in clippings
- **Parent / sub-features:** TXD-001.
- **What it does:** Images save as files with alt text if present, under size limits.
- **Rules and edge cases:**
  1. Images are saved only on user choice or when under 1 MB each (proposal).
  2. Alt text is kept.
  3. Missing alt shows a prompt to add one.
  4. Remote images are never hotlinked.
  5. Total size per capture is capped.
  6. Failed images leave a placeholder with the link.
- **Data:** attachments.
- **API and events:** none.
- **UI:** image list.
- **Repo placement:** `packages/core/src/capture/images.ts` (new), tests `packages/core/tests/images.test.ts` (new)
- **Dependencies:** ['CAP-005']
- **Acceptance:**
  - [ ] Size rules.
  - [ ] Alt kept.
  - [ ] No hotlinks.
  - [ ] Placeholders.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TXD-004 Paywalled and login pages
- **Parent / sub-features:** TXD-001.
- **What it does:** Pages behind a login save only what the user selected, with a note.
- **Rules and edge cases:**
  1. No stored credentials are used.
  2. The selection is saved as text.
  3. The note states the full page was not saved.
  4. The link stays.
  5. Terms of the site are the user's responsibility; we do not bypass access.
  6. No paywall bypass feature exists.
- **Data:** capture note.
- **API and events:** none.
- **UI:** a notice.
- **Repo placement:** `packages/core/src/capture/gated.ts` (new), tests `packages/core/tests/gated.test.ts` (new)
- **Dependencies:** ['TXD-001']
- **Acceptance:**
  - [ ] No credentials used.
  - [ ] Selection saved.
  - [ ] Note shown.
  - [ ] No bypass.
- **Test plan:** manual.
- **Sources:** our design; site terms not reviewed (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TXD-005 Language detection of captured text
- **Parent / sub-features:** TXD-001.
- **What it does:** Captured text gets a language tag so search, direction and reading voice are right.
- **Rules and edge cases:**
  1. Detection is local with a confidence value.
  2. Low confidence leaves the tag empty.
  3. The user can set the tag.
  4. Mixed text gets block level tags.
  5. Direction follows the tag.
  6. The tag is searchable.
- **Data:** `lang` column.
- **API and events:** none.
- **UI:** a language chip.
- **Repo placement:** `packages/core/src/capture/lang.ts` (new), tests `packages/core/tests/lang.test.ts` (new)
- **Dependencies:** ['AXR-007']
- **Acceptance:**
  - [ ] Local detection.
  - [ ] User override.
  - [ ] Block tags for mixed.
  - [ ] Direction follows.
- **Test plan:** unit with Arabic and English samples.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic detection is tested on Modern Standard text and dialect samples; dialect accuracy unverified.

### TXD-006 Highlight inside a capture
- **Parent / sub-features:** TXD-001.
- **What it does:** A user can highlight text inside a capture, using the same annotation model as reading.
- **Rules and edge cases:**
  1. Highlights use ANN anchors.
  2. Colors have labels.
  3. Highlights show in the annotation list.
  4. Editing the capture text re-anchors or flags marks.
  5. Export includes highlights.
  6. Works offline.
- **Data:** annotation rows.
- **API and events:** event `reading.annotation_created`.
- **UI:** selection toolbar.
- **Repo placement:** `packages/core/src/capture/highlight.ts` (new), tests `packages/core/tests/highlight.test.ts` (new)
- **Dependencies:** ['ANN-001', 'ARV-001']
- **Acceptance:**
  - [ ] ANN model reused.
  - [ ] Labels on colors.
  - [ ] Re-anchor or flag.
  - [ ] Export includes.
- **Test plan:** unit.
- **Sources:** `packages/core/src/anchored/` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TXD-007 Summary field written by the user
- **Parent / sub-features:** TXD-001.
- **What it does:** Each capture has an optional summary line the user writes, shown in lists.
- **Rules and edge cases:**
  1. Up to 200 characters.
  2. No auto summary by a model service.
  3. Summary is searchable.
  4. Shown under the title.
  5. Empty is fine.
  6. Edit is inline.
- **Data:** `summary`.
- **API and events:** none.
- **UI:** a summary field.
- **Repo placement:** `packages/core/src/capture/summary.ts` (new), tests `packages/core/tests/summary.test.ts` (new)
- **Dependencies:** ['CHR-005']
- **Acceptance:**
  - [ ] 200 limit.
  - [ ] Searchable.
  - [ ] No auto summary.
  - [ ] Inline edit.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TXD-008 Capture quality checks
- **Parent / sub-features:** TXD-001.
- **What it does:** A page of known samples checks clipping quality, with results recorded as counts.
- **Rules and edge cases:**
  1. 30 sample pages is the target (proposal).
  2. Checks: text kept, scripts gone, tables intact.
  3. Results are counts of pass and fail.
  4. Failures are listed.
  5. Samples are our own or open licence.
  6. Results are recorded only from real runs.
- **Data:** fixtures.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/clean-tests.ts` (new), tests `packages/core/tests/clean-tests.test.ts` (new)
- **Dependencies:** ['TXD-001']
- **Acceptance:**
  - [ ] 30 samples.
  - [ ] Three checks.
  - [ ] Failures listed.
  - [ ] Real runs only.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
