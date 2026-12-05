# 17.9 Conversion fidelity

**Status:** reachable - `apps/web/app/inbox/page.tsx` exists and the import graph reaches it; `packages/core/tests/convert-fidelity.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how faithfully a captured page, EPUB chapter or pasted fragment becomes our own stored text, what is lost today, and how the loss is reported instead of hidden. The current converter is `htmlFragmentToMarkdown` in `packages/core/src/ingest.ts` (verified): it maps h1 to h4, pre, code, blockquote and li to Markdown, turns br and block ends into newlines, strips every remaining tag, decodes entities and collapses blank lines. Everything the tag strip removes is lost silently today, which is what this section fixes.

### CNV-001 Conversion fidelity contract and loss budget

- **Parent / sub-features:** CNV-000 conversion. Children CNV-002 links, CNV-003 images, CNV-004 tables, CNV-005 lists, CNV-006 code, CNV-007 report, CNV-008 re-conversion.
- **What it does:** Every capture records how much of the source survived conversion, and a capture that loses more than the allowed budget is flagged in the inbox rather than stored as if it were complete.
- **Rules and edge cases:**
  1. The converter returns text plus a loss list: each dropped construct with its count and its kind.
  2. Kinds are link, image, table, ordered list, nested list, footnote, math, video embed and unknown tag.
  3. A capture with zero losses is marked clean and shows no badge.
  4. A capture with losses keeps the item and shows a badge with the count.
  5. A capture whose text is under 40 percent of the source text length is marked degraded and the source snapshot is kept (CNV-008).
  6. The budget is per kind, not global: one dropped table never hides twenty dropped images.
  7. Conversion never throws on unknown markup; an unparseable region becomes plain text and one unknown tag loss.
- **Data:** `capture_items.conversion_loss` JSON (kinds to counts), `capture_items.conversion_state` text (`clean`, `lossy`, `degraded`), `capture_items.source_chars`, `capture_items.text_chars`, migration `041` (placeholder).
- **API and events:** `convertFragment(html)` returns `{ markdown, losses, state }`; capture handlers persist it; event `capture.converted` carries the state.
- **UI:** inbox row badge with the loss count; detail panel lists each kind; the badge is text plus an icon, never color alone.
- **Repo placement:** `packages/core/src/ingest.ts` (extend), new `packages/core/src/convert/loss.ts`, tests `packages/core/tests/convert-loss.test.ts` (new).
- **Dependencies:** CLP-001, QCP-001, CNV-007.
- **Acceptance:**
  - [ ] The converter returns a loss list for every input, including empty input.
  - [ ] A degraded capture keeps its source snapshot.
  - [ ] The inbox badge shows the count and the kinds are listed in the panel.
  - [ ] An unparseable region never fails the capture.
- **Test plan:** unit on the loss list per construct, handler test on the degraded path, visual check of the badge at 320 px and 1280 px, manual capture of a news page and a table heavy page.
- **Sources:** `packages/core/src/ingest.ts` (verified), `research/gap5-templates-clipping-capture-v2.md` (verified).
- **Baseline:** `[~]` the stored converter (`htmlFragmentToMarkdown`) still returns text only; the fidelity converter that returns text, a per kind loss list and a state is `packages/core/src/convert/fidelity.ts` with tests in `packages/core/tests/convert-fidelity.test.ts`; persisting the three columns and the badge is `[ ]`.
- **Arabic and RTL:** the loss list and the badge text follow the interface direction; counts use Western digits in both locales per the numeral rule in ARS-003.

### CNV-002 Links keep their target

- **Parent / sub-features:** CNV-001.
- **What it does:** Links today: the converter drops every link target and keeps only the link text. Observed by running the function, not guessed.
- **Rules and edge cases:**
  1. Observed: input `<p>See <a href="https://x.org/a">the docs</a> now.</p>` gives `See the docs now.`; the address is gone; the converter has no link rule, and the last step strips all remaining tags.
  2. Observed: an image `<p>x<img src="a.png" alt="A chart">y</p>` gives `xy`: the image, its alt text and its address are all dropped and the words on both sides are fused with no space.
  3. Verified by reading: the only existing test (`extractArticleFromHtml` on a page with a nav, an article, headings and a list) checks the title, a heading, a list item, and that scripts, nav and footer text are gone; no test checks links.
  4. Rule: an anchor with an http(s) address becomes `[text](absolute address)`; a relative address is resolved against the page address (the final address after redirects) before it is stored; `javascript:`, `data:` and `mailto:` targets keep the text only; an anchor with no text uses the address as its text.
  5. Rule: tracking parameters (utm_ and similar) are removed from stored targets only if the user turned that setting on; the default keeps the target exactly.
  6. Rule: a fragment anchor (`#section`) is kept as a link inside the same item when the target id exists, else the text only.
  7. Rule: an image becomes `![alt](address)` when the address is http(s), else its alt text in brackets; the surrounding words keep a space (see CNV-003).
  8. Rule: every dropped or reduced link is counted in the loss list of CNV-001 as kind 'link' with the count; a page with 40 links that all survive reports 0 losses.
- **Data:** Loss counter kind `link`; no new column beyond CNV-001.
- **API and events:** `htmlFragmentToMarkdown(html, baseUrl?)` (extend with a base address).
- **UI:** links are tappable in the reader; a link to an unreachable host shows the copy action, not an error page.
- **Repo placement:** `packages/core/src/ingest.ts` (extend `replaceElements` usage with an anchor pass before the tag strip), tests `packages/core/tests/convert-links.test.ts` (new).
- **Dependencies:** CNV-001, RDG-001.
- **Acceptance:**
  - [ ] The sample anchor becomes `[the docs](https://x.org/a)`.
  - [ ] A relative `/a` on `https://x.org/p` becomes `https://x.org/a`.
  - [ ] A `javascript:` anchor keeps only its text.
  - [ ] An empty anchor shows its address as the text.
  - [ ] The image sample becomes `x![A chart](a.png)y` with a resolved address and spaces.
- **Test plan:** Tests (core, `ingest.test.ts` additions; the first one documents today's output): `link_target_dropped_today` (expects `See the docs now.`), `link_becomes_markdown_link` (fails today), `relative_link_resolved_against_base` (fails today), `javascript_link_text_only`, `mailto_link_text_only`, `empty_anchor_uses_address`, `fragment_link_kept_when_target_exists`, `image_alt_kept` (fails today), `image_neighbors_not_fused` (fails today), `link_loss_counted`, `utm_removed_only_when_setting_on`.
- **Sources:** `packages/core/src/ingest.ts` (lines 59 to 125 and 275 to 342: `htmlFragmentToMarkdown`, `extractArticleFromHtml`) and `packages/core/tests/ingest.test.ts` (lines 58 to 86); the outputs quoted below were produced by running a copy of `htmlFragmentToMarkdown` here (Node 22 with type stripping, no repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[~]` the stored converter still drops link targets (observed by running it); `packages/core/src/convert/links.ts` resolves and writes them and is tested in `packages/core/tests/convert-fidelity.test.ts`; pointing `htmlFragmentToMarkdown` at it is `[ ]`.
- **Arabic and RTL:** Link text may be Arabic and the address is left to right; the stored markdown keeps the address in its own isolate when shown.

### CNV-003 Images and figures

- **Parent / sub-features:** CNV-001.
- **What it does:** An image in the captured page is stored as an attachment with its alt text in the body, so the reading view shows the picture and the text stays readable without it.
- **Rules and edge cases:**
  1. Each image under the size cap is downloaded once and stored as an attachment.
  2. The body gets `![alt](attachment: id)` so export and search keep a marker.
  3. An image over the cap is stored as a link with a placeholder, and counts as one image loss.
  4. A failed download keeps the alt text and counts as one image loss; the capture still succeeds.
  5. A data URL image is decoded and stored when under the cap, otherwise dropped with a loss.
  6. Images inside a stripped region (advert, navigation) are not fetched at all.
  7. Alt text is stored verbatim; a missing alt becomes the word image plus the index.
  8. A figure caption becomes the paragraph after the image.
- **Data:** attachments table, existing shape; `capture_items.image_count` integer.
- **API and events:** capture route accepts the attachment list; event `capture.image_skipped` with the reason.
- **UI:** images render in the reader with a caption; a broken image shows the alt text in a bordered box, not a broken icon.
- **Repo placement:** `packages/core/src/ingest.ts` (image collection pass), `apps/web/src/server/handlers/ingest/` (attachment storage), tests `packages/core/tests/convert-images.test.ts` (new).
- **Dependencies:** CNV-001, CNV-007.
- **Acceptance:**
  - [ ] An image under the cap is stored and rendered.
  - [ ] A failed image download does not fail the capture.
  - [ ] Alt text survives when the image does not.
- **Test plan:** unit with a fixture page of four image kinds, handler test with a failing fetch, manual capture of a photo essay page.
- **Sources:** `packages/core/src/ingest.ts` (verified), `research/obsidian-inventory-14-web-clipper.md` (verified).
- **Baseline:** `[~]` the stored converter still strips images; the fidelity converter keeps the alt text and the resolved address as markdown and counts a dropped image; storing attachments and fetching them is `[ ]`.
- **Arabic and RTL:** an image never flips; its caption paragraph follows the text direction.

### CNV-004 Tables

- **Parent / sub-features:** CNV-001.
- **What it does:** Tables today: the cells run together and the header is lost. Observed by running the function.
- **Rules and edge cases:**
  1. Observed: input `<table><tr><th>Name</th><th>Age</th></tr><tr><td>Ann</td><td>31</td></tr></table>` gives `NameAge` then a blank line then `Ann31`; cells are joined with no separator and the header row is not marked, so the table cannot be read.
  2. Verified by reading: the converter turns `</tr>` and `</table>` into blank lines and strips every `td` and `th` tag with an empty replacement; there is no table rule.
  3. Rule: a table with a header row (`th` cells in the first row, or a `thead`) becomes a Markdown table: a header line, a separator line with one `---` per column, then one line per row, cells joined with `|`; a pipe inside a cell is written `\|`; a line break inside a cell becomes a space.
  4. Rule: a table without a header uses its first row as the header and records one loss of kind 'table header guessed'.
  5. Rule: a cell that spans columns or rows (`colspan`, `rowspan`) repeats its text in each covered cell and records a loss of kind 'table span'.
  6. Rule: a table wider than 12 columns or longer than 200 rows is kept as text lines `cell1 | cell2` with a loss 'table too large' (proposal limits).
  7. Rule: a layout table (one row, or one column, with nested blocks) is flattened to paragraphs and is not counted as a loss.
  8. Rule: nested tables are flattened to text in their parent cell with a loss 'nested table'.
  9. Rule: the stored table renders in the reader through the shared Markdown component, which supports tables (verified in `Markdown.tsx` by reading, see RDG-004) and scrolls sideways.
- **Data:** Loss counter kinds `table`, `table_span`, `table_too_large`; no new column.
- **API and events:** `htmlFragmentToMarkdown` table rule (new).
- **UI:** the reader renders a table with a sticky first row on scroll and a horizontal scroll container; a narrow screen keeps the table, never stacks it into a list.
- **Repo placement:** `packages/core/src/convert/table.ts` (new), tests `packages/core/tests/convert-tables.test.ts` (new).
- **Dependencies:** CNV-001, CNV-002.
- **Acceptance:**
  - [ ] The sample becomes `Name | Age`, `--- | ---`, `Ann | 31` as three lines.
  - [ ] A cell with a pipe is escaped.
  - [ ] A headerless table uses its first row as header and counts one loss.
  - [ ] A 300 row table is kept as text lines and counts one loss.
  - [ ] No cells are fused.
- **Test plan:** Tests (core): `table_cells_fused_today` (expects `NameAge`), `table_header_separator_rows` (fails today), `table_cell_pipe_escaped`, `table_cell_newline_to_space`, `table_no_header_first_row_guess_counts_loss`, `table_colspan_repeats_text_counts_loss`, `table_rowspan_repeats_text`, `table_300_rows_text_fallback`, `table_13_columns_text_fallback`, `layout_table_flattened_no_loss`, `nested_table_flattened_loss`.
- **Sources:** `packages/core/src/ingest.ts` (lines 59 to 125 and 275 to 342: `htmlFragmentToMarkdown`, `extractArticleFromHtml`) and `packages/core/tests/ingest.test.ts` (lines 58 to 86); the outputs quoted below were produced by running a copy of `htmlFragmentToMarkdown` here (Node 22 with type stripping, no repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[~]` the stored converter still fuses table cells; `packages/core/src/convert/table.ts` writes the header, the separator and the rows, guesses a header with a loss, repeats spans, falls back to text lines for a large table and flattens a layout table; the reader is unchanged and `[x]` as before.
- **Arabic and RTL:** Cell text direction is automatic per cell in the reader; column order in a right to left table is the source order and is not reversed by the converter.

### CNV-005 Ordered and nested lists

- **Parent / sub-features:** CNV-001.
- **What it does:** Lists today: every item becomes a dash bullet, numbers are lost and nesting is fused into the parent line. Observed by running the function.
- **Rules and edge cases:**
  1. Observed: `<ol><li>One</li><li>Two</li></ol>` gives `- One` and `- Two`; the numbers are gone, so a procedure reads as unordered.
  2. Observed: `<ul><li>Top<ul><li>Child</li></ul></li><li>Next</li></ul>` gives `- TopChild`, a blank line, then `- Next`; the child is fused into the parent's text with no separator and its depth is lost.
  3. Verified by reading: the converter turns every `li` into `\n- <inner>` and never looks at `ol`, `start` or the parent; the one existing test covers a flat unordered list only (`- Keep cards atomic`).
  4. Rule: an `ol` item is written `n. text` with n counting from the list's `start` attribute (default 1); a `reversed` list counts down; the `type` attribute (letters, roman) is ignored and counted as a loss of kind 'list style' once per list.
  5. Rule: nested lists indent by 2 spaces per level for bullets and 3 for numbers, up to 6 levels; deeper levels are flattened to level 6 with a loss 'list depth'.
  6. Rule: a list item that contains paragraphs or code keeps them as indented continuation lines.
  7. Rule: a task list item (a checkbox input inside the item) becomes `- [ ]` or `- [x]` (the reader supports task lists, verified by reading `Markdown.tsx`).
  8. Rule: a definition list (`dl`, `dt`, `dd`) becomes bold term lines followed by indented definitions.
  9. Rule: a paragraph break inside the item text never produces an extra dash.
- **Data:** Loss counter kinds `list_style`, `list_depth`; no new column.
- **API and events:** `htmlFragmentToMarkdown` list rules (new).
- **UI:** the reader renders numbers and bullets from the stored markers, not from a separate structure.
- **Repo placement:** `packages/core/src/convert/list.ts` (new), tests `packages/core/tests/convert-lists.test.ts` (new).
- **Dependencies:** CNV-001.
- **Acceptance:**
  - [ ] The `ol` sample becomes `1. One` and `2. Two`.
  - [ ] The nested sample keeps the child on its own indented line.
  - [ ] An `ol start=5` begins at 5.
  - [ ] A 7 level list is flattened at level 6 and counts one loss.
  - [ ] A checkbox item becomes a task list item.
- **Test plan:** Tests (core): `ol_numbers_lost_today` (expects `- One`), `ol_numbered_1_2` (fails today), `ol_start_5`, `ol_reversed_counts_down`, `ol_type_letters_counted_loss`, `nested_child_fused_today` (expects `- TopChild`), `nested_child_indented_line` (fails today), `nested_depth_7_flattened_loss`, `item_with_two_paragraphs_continuation`, `task_item_checked`, `definition_list_bold_terms`, `existing_flat_ul_test_still_passes`.
- **Sources:** `packages/core/src/ingest.ts` (lines 59 to 125 and 275 to 342: `htmlFragmentToMarkdown`, `extractArticleFromHtml`) and `packages/core/tests/ingest.test.ts` (lines 58 to 86); the outputs quoted below were produced by running a copy of `htmlFragmentToMarkdown` here (Node 22 with type stripping, no repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[~]` flat unordered lists convert and are tested (verified by reading and by running); `packages/core/src/convert/list.ts` adds numbers with `start` and `reversed`, indentation per level, the depth cap, task items and definition lists, tested in `packages/core/tests/convert-fidelity.test.ts`; the stored converter is unchanged.
- **Arabic and RTL:** List numbers are written in ASCII digits in storage; the reader shows them with the chosen digit set (see the digit rules in area 16).

### CNV-006 Code blocks, inline code and language hints

- **Parent / sub-features:** CNV-001.
- **What it does:** Code today: line breaks survive but indentation and the language hint do not, and a code element inside a pre leaves stray backticks. Observed by running the function.
- **Rules and edge cases:**
  1. Observed: `<pre><code class="language-python">def f():\n    return 1\n</code></pre>` gives a fence line, then a line with a backtick and `def f():`, then `return 1` with its 4 spaces gone, then a backtick line, then the closing fence; so the fence holds stray backticks and the indentation is lost (it is trimmed by the whitespace step).
  2. Observed: inline `<p>Use <code>a &lt; b</code> here</p>` gives ``Use `a < b` here`` (correct, entities decoded).
  3. Verified by reading: `pre` is converted first to a fence and the inner `code` is then converted again to an inline code span, which makes the stray backticks; the final step collapses runs of spaces and tabs on every line and trims each line, which removes indentation for the whole document, including inside fences.
  4. Rule: a `pre` is converted once: its text content is taken without converting inner tags, with entities decoded and line breaks and leading spaces kept exactly; tabs are kept.
  5. Rule: the language hint is read from a `language-xxx` or `lang-xxx` class on the `pre` or its inner `code`, or a `data-lang` attribute, and written after the opening fence; an unknown or missing hint writes no hint (never guessed).
  6. Rule: the whitespace collapse applies only outside fences; inside a fence the text is untouched except that a trailing blank line is removed.
  7. Rule: a fence line inside the code (three backticks) lengthens the outer fence to four or more backticks.
  8. Rule: inline code keeps its text exactly, including backticks (the span uses a longer delimiter), and never spans a line break.
  9. Rule: syntax highlighting markup (many nested spans) is flattened to the plain text, with no loss counted.
  10. Rule: a code block of more than 200 KB is kept but flagged 'very large'.
- **Data:** No new column; loss counter unaffected.
- **API and events:** `htmlFragmentToMarkdown` fence and inline code rules (fix).
- **UI:** the reader shows a monospace block with a copy button and horizontal scroll; no syntax highlighting is claimed until a local highlighter exists.
- **Repo placement:** `packages/core/src/convert/code.ts` (new), tests `packages/core/tests/convert-code.test.ts` (new).
- **Dependencies:** CNV-001.
- **Acceptance:**
  - [ ] The python sample is a fence with `python` and the four space indent intact and no stray backticks.
  - [ ] A tab indented block keeps its tabs.
  - [ ] Text outside fences is still whitespace collapsed.
  - [ ] A block that contains a fence line gets a longer outer fence.
  - [ ] Inline code with a backtick inside is a valid code span.
- **Test plan:** Tests (core): `pre_code_stray_backticks_today` (documents the observed output), `pre_code_clean_fence` (fails today), `pre_indentation_kept` (fails today), `pre_tabs_kept`, `pre_language_from_class_language_python`, `pre_language_from_data_lang`, `pre_unknown_no_hint`, `fence_inside_code_longer_outer_fence`, `inline_code_entities_decoded` (passes today), `inline_code_with_backtick_delimiter`, `whitespace_collapse_outside_fence_only`, `highlight_spans_flattened`, `large_code_flagged`.
- **Sources:** `packages/core/src/ingest.ts` (lines 59 to 125 and 275 to 342: `htmlFragmentToMarkdown`, `extractArticleFromHtml`) and `packages/core/tests/ingest.test.ts` (lines 58 to 86); the outputs quoted below were produced by running a copy of `htmlFragmentToMarkdown` here (Node 22 with type stripping, no repo test runner), so they are observed results on the stated inputs.
- **Baseline:** `[~]` inline code and basic fences work (observed by running); `packages/core/src/convert/code.ts` keeps the block text with its spaces and tabs, reads the language hint, lengthens the fence and collapses whitespace outside fences only, tested in `packages/core/tests/convert-fidelity.test.ts`; the stored converter is unchanged.
- **Arabic and RTL:** Code stays left to right; the reader shows a code block with `dir=ltr` (to be verified in the markdown styles; blocks other than pre get `dir=auto`, verified by reading).

### CNV-007 Conversion report on the item

- **Parent / sub-features:** CNV-001.
- **What it does:** The capture's row in the inbox shows a short report of what conversion kept and dropped, in plain words, with a way to open the stored source.
- **Rules and edge cases:**
  1. The report lists only kinds with a non zero count, most lost first.
  2. The wording is plain: three images were not saved, one table was flattened.
  3. The report is hidden for a clean capture; a single line says the page converted fully. A capture the converter marked degraded says parts of the page were not kept, even when it recorded no per-kind loss, because a full conversion is exactly what such a page did not get.
  4. The report shows the character counts of source and stored text.
  5. The report offers open source, which shows the stored snapshot (CNV-008) or states that no snapshot was kept.
  6. The report never blocks reading and never appears as a modal.
  7. Dismissing the report hides it for that item only and does not change the stored loss data.
- **Data:** reads `conversion_loss`, `source_chars`, `text_chars`.
- **API and events:** no route of its own: `GET /api/capture/items` returns `conversion` on every item (the columns migration 620 added), and the report is built in the client from it. No new event.
- **UI:** a collapsible section on the inbox row, collapsed by default; the badge beside the capture text carries the count, and the section's label names the section rather than repeating the count.
- **Repo placement:** `apps/web/src/components/capture/ConversionReport.tsx` (the badge and the report), rendered by the row in `apps/web/app/inbox/page.tsx`; tests `apps/web/tests/dom/conversion-report.test.tsx` and `packages/core/tests/convert-fidelity.test.ts`. There is no `apps/web/app/ingest/[id]` page to extend: the row is the detail.
- **Dependencies:** CNV-001, CNV-008.
- **Acceptance:**
  - [x] Only non zero kinds are listed.
  - [x] A clean capture shows the single line and no list.
  - [x] Dismissing does not delete the stored data.
  - [x] A degraded capture that recorded no kind says parts were not kept, never that it converted fully.
- **Test plan:** UI test over the item states (lossy, clean, degraded with no kind, typed by hand, dismissed) in `apps/web/tests/dom/conversion-report.test.tsx`; the shape in `packages/core/tests/convert-fidelity.test.ts` (CNV-007). A visual check of the expanded and collapsed report is not recorded for this change.
- **Sources:** our design; wording follows the plain language rule in `../00-entry-template.md`.
- **Baseline:** `[x]` the report renders on the inbox row: `packages/core/src/convert/report.ts` builds the shape (non zero kinds most lost first, the single clean line, the degraded line when the loss arrived as a verdict rather than as a count, the counts, the source action, dismissal that keeps the data) and `ConversionReport.tsx` renders it, with the badge from the same counts. Not done here: the per-item `conversion` route the earlier baseline named (the data rides with the item instead), and the source offer stays a sentence until CNV-008 keeps a snapshot.
- **Arabic and RTL:** every message this entry uses has an Arabic value in lane A16, and a number written into a message follows the reader's numeral preference through the app translator. The per-kind count in the list's own column is written as a plain digit and does not follow it yet. The report follows interface direction, and the loss text carries `dir="auto"`.

### CNV-008 Source snapshot and re-conversion

- **Parent / sub-features:** CNV-001.
- **What it does:** A degraded or lossy capture can keep the cleaned source HTML for a limited time, so a later converter version can rebuild the text without asking the user to capture the page again.
- **Rules and edge cases:**
  1. The snapshot is kept for degraded captures always and for lossy captures only when the user enabled it in settings.
  2. The snapshot is the post sanitation HTML capped at 8 MB, the same cap as `MAX_ARTICLE_HTML_CHARS`.
  3. The snapshot expires after 30 days and is deleted by the worker.
  4. Re-conversion replaces the text and appends a new conversion record; the old text is kept as a revision.
  5. Re-conversion is only offered while the snapshot exists.
  6. Re-conversion never touches user edits: an item edited by the user is not re-converted, and the action says why.
  7. The snapshot is included in export only when the user asks for source files.
  8. The snapshot is deleted when the item is deleted.
- **Data:** `capture_items.source_snapshot` text, `capture_items.snapshot_expires_at` timestamp, `capture_conversions` table (item id, converter version, losses, created at), migration `041` (placeholder).
- **API and events:** `POST /api/capture/items/:id/reconvert`; event `capture.reconverted`.
- **UI:** an action in the conversion report, disabled with a reason when the snapshot is gone or the item was edited.
- **Repo placement:** `packages/core/src/convert/reconvert.ts` (new), `apps/web/src/server/handlers/ingest/reconvert/route.ts` (new), `apps/worker/src/` expiry job, tests `packages/core/tests/reconvert.test.ts` (new).
- **Dependencies:** CNV-001, CNV-007, CST-001.
- **Acceptance:**
  - [ ] A degraded capture always has a snapshot.
  - [ ] The snapshot expires at 30 days and the action reports it.
  - [ ] An edited item refuses re-conversion with a stated reason.
  - [ ] Re-conversion keeps the old text as a revision.
- **Test plan:** unit on the expiry and the edit guard, worker test on deletion, manual re-conversion of a table heavy page.
- **Sources:** `packages/core/src/html-scan.ts` (verified cap), our design.
- **Baseline:** `[~]` no snapshot is stored; `packages/core/src/convert/snapshot.ts` decides when to keep one, the 8 MB cap, the 30 day expiry, the re-conversion guard for an edited item and the revision, with tests in `packages/core/tests/convert-fidelity.test.ts`; the column, the worker deletion and the route are `[ ]`.
- **Arabic and RTL:** the snapshot keeps the source markup untouched, including its own lang and dir attributes.
