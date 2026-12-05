# 17.23 Web clipping cleanup and highlights

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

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
- **Dependencies:** BKL-001, RDG-001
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
- **What it does:** Tables and code in clippings, by the two real paths. The extension sends only the selected plain text (no html), so tables and code lose structure at capture; the page ingest converts html to Markdown with a small converter that also loses them. Display styles for tables and code already exist.
- **Rules and edge cases:**
  1. Verified: the context menu capture for a selection builds a card front from the selection text: all whitespace runs, including newlines and indentation, become one space, then the text is cut to 1000 characters (`MAX_CARD_FRONT`); so a copied code block or table row reaches the card as one line. The back holds the source address or the text `Captured from the web`.
  2. Observed by the page ingest converter: a table with a header row and two rows gives `NameAge`, a blank line, `Ann31`, a blank line, `Bo4`; cells are fused and the header is not marked. A table with `th scope=col` gives `AB` and `12`. A table whose only cell is an image gives an empty string, so a table of images vanishes.
  3. Observed: a code block `<pre><code>` with 4 lines indented by 0, 4, 8 and 4 spaces gives a fence whose first line starts with a stray backtick, the lines are left trimmed (`if x:`, `return 1` with no indent), and the closing line ends with a stray backtick, because the inner `code` becomes an inline backtick pair inside the fence. Syntax highlight spans (`<span class="k">`) are removed correctly (`def f():` and `pass`), indentation is still lost. Inline code is right: `Use <code>a &lt; b</code>` gives ``Use `a < b` here``.
  4. Verified: the converter trims every line and collapses runs of spaces and tabs, which is the cause of the lost indentation; Python code cannot be restored from the result.
  5. Verified: the display side is ready. The Markdown renderer supports tables; `.prose-hub table` is a block with `overflow-x: auto`, header cells have a border and a heavier weight, `pre` scrolls horizontally with 13 px text; `.scroll-x` and a phone rule keep wide tables and code inside their own box (the page never scrolls sideways).
  6. Rule: the converter turns `table` into a Markdown table: the first row is the header when it holds `th` cells or sits in `thead`, otherwise a header row of empty cells is added; cells are separated by pipes, a pipe inside a cell is escaped, line breaks inside a cell become a space; `rowspan` and `colspan` cells are repeated into every covered cell (a flat grid, proposal).
  7. Rule: a table with more than 50 rows or 12 columns is kept in full but marked 'large table' in the item notes; a table of one cell that holds only an image is kept as that image (TXD-003).
  8. Rule: `pre` keeps its text exactly: no trimming, no space collapse, tabs kept as they are, no inner backticks added; the fence is three backticks, or four when the code contains three; the language comes from a `language-xxx` class when present (the library of class names is not assumed).
  9. Rule: the extension sends the selected html as well as the text (the selection range, read in the page script), and the capture request keeps a flag `has_structure`; the card front for a table or code selection is built from the structure and may be longer than 1000 characters for code (up to 4000, proposal), while the plain text cap stays 1000.
  10. Rule: copy on a code block copies the text exactly as stored; a screen reader reads a table with row and column headers (the rendered table has `th` cells, and a `scope` attribute is added for the header row, which the current converter would preserve only if it kept the attribute).
  11. Rule: the cleanup view shows a table count and a code block count, so the user sees what was kept.
- **Data:** Proposed capture field `has_structure` (boolean) and notes `tables`, `code_blocks` counts (migration 089 placeholder); no change to stored Markdown beyond the converter output.
- **API and events:** `htmlFragmentToMarkdown` (exists, to be extended); `buildCardCreate` and the context menu capture (exist; to send html).
- **UI:** Rendered table with header, scroll inside its box, code block with a copy button, large table note.
- **Repo placement:** Real: `htmlFragmentToMarkdown` in `packages/core/src/ingest.ts` and the `MAX_CARD_FRONT` cut in `buildCardCreate` in `apps/extension/src/capture.ts`. Not built: the structure-aware conversion of tables and code, and the copy button.
- **Dependencies:** TXD-001
- **Acceptance:**
  - [ ] The sample table gives a Markdown table with a header row and the cells Ann and 31 in separate columns.
  - [ ] The code sample keeps indentation 0, 4, 8, 4 and has no stray backtick.
  - [ ] A pipe inside a cell is escaped.
  - [ ] A selection of 3 code lines keeps its 3 lines in the card.
  - [ ] A 200 column wide table scrolls inside its box on a 360 px screen.
  - [ ] The copy button on a code block copies the exact text.
- **Test plan:** Tests (core converter, new cases; none of the existing extension cases cover structure; the capture test covers the whitespace cap): `table_fused_today` (documents `NameAge`), `table_becomes_markdown_table` (fails today), `table_th_scope_header`, `table_without_th_gets_empty_header`, `table_pipe_in_cell_escaped`, `table_rowspan_colspan_repeated`, `table_image_only_cell_kept_as_image` (fails today; today empty), `pre_indent_lost_today` (documents), `pre_keeps_indent_exact` (fails today), `pre_no_stray_backticks` (fails today), `pre_with_triple_backticks_uses_four`, `pre_language_class`, `inline_code_lt_ok` (passes today); extension: `card_front_collapses_newlines_today` (documents), `card_front_keeps_code_lines` (fails today), `selection_html_sent`; web: `table_scrolls_inside_box_360px`, `code_copy_exact`.
- **Sources:** `packages/core/src/ingest.ts` (lines 88 to 125, `htmlFragmentToMarkdown`), `apps/extension/src/capture.ts` (lines 1 to 75) and its test names in `apps/extension/tests/capture.test.ts`, and `apps/web/app/globals.css` (lines 699 to 742 and 863 to 880); the quoted outputs come from running a copy of the converter here (Node 22, type stripping, not the repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[x]` display of tables and code with scroll exists (read the styles); capture keeps plain text only and the converter loses table structure and code indentation (`[ ]`, observed); the structure aware converter, selection html, the large table note and the copy button are `[ ]`; the existence of a code copy button in the reader was not checked.
- **Arabic and RTL:** Table cell text keeps its direction by cell (`dir=auto` per block, verified for blocks in the renderer, not checked for cells); code stays left to right inside a right to left page.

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
- **Dependencies:** CAP-005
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
- **Dependencies:** TXD-001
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
- **Dependencies:** AXR-007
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
- **Dependencies:** ANN-001, ARV-001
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
- **Dependencies:** CHR-005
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
- **Dependencies:** TXD-001
- **Acceptance:**
  - [ ] 30 samples.
  - [ ] Three checks.
  - [ ] Failures listed.
  - [ ] Real runs only.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
