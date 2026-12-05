# 18.33 Math, figures and complex content

**Status:** reachable - `apps/web/src/server/handlers/reading/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover formulas, figures, tables, PDF notes, columns, code and embedded media. Core reading is 18.4.

### MTH-001 Formulas in documents

- **Parent / sub-features:** MTH-000 math and figures. Children MTH-002 to MTH-008.
- **What it does:** Formulas today. The reader renders Markdown with KaTeX for `$...$` and `$$...$$` text, but the importers do not produce that text: an imported formula in html loses its structure or arrives as a jumble. There is no copy source button or spoken text in the files read.
- **Rules and edge cases:**
  1. Verified: the Markdown renderer uses react-markdown with GFM, remark-math and rehype-katex (KaTeX 0.19.x in the package file); raw html is not rendered; block math has CSS only in a phone width rule (`pre` and `.katex-display` scroll sideways inside 767 px), and no desktop rule for `.katex-display` was found in the lines read (by reading, unverified in the browser).
  2. Observed with the page ingest converter on a MathML formula that carries a TeX annotation: `<math>...<mfrac>...<annotation encoding="application/x-tex">x=\frac{-b}{2a}</annotation></math>` gives `x=-b2ax=\frac{-b}{2a}`: the visible symbols are fused and the TeX annotation text is appended as plain text, so the line shows the formula twice, once garbled.
  3. Observed: MathML with no annotation (`A = pi r^2` as `mi`, `mo`, `msup`) gives `A=πr2`: the exponent becomes a plain digit and cannot be told from `r2`.
  4. Observed: KaTeX html output pasted from another page (a `katex-mathml` part plus a `katex-html` part) gives `E=mc2E=mc^2E=mc2`, the formula three times in a row.
  5. Observed: a formula that is an image with alt text (`<img alt="x squared plus y squared">`) gives nothing (the alt text is dropped); an inline `svg` formula is removed.
  6. Observed: text that is already `$x^2 + y^2 = r^2$` and `$$\int_0^1 x\,dx$$` passes through unchanged, so it reaches the renderer as math. Text like `Price is $5 and $6 total` also passes unchanged; whether remark-math reads `$5 and $` as math is not verified here and needs a test with the real renderer.
  7. Verified: PDF import takes text only through `unpdf` `extractText` with pages merged; formulas in a PDF arrive as whatever characters the text layer holds (often broken); no page image or formula region is kept.
  8. Rule: the importer turns a `math` element into `$tex$` (inline) or `$$tex$$` (display) using, in order: the TeX annotation, a `data-latex` or `alttext` attribute, and last a plain text rendering of the MathML tokens separated by spaces; the whole element becomes exactly one math span, never a mix.
  9. Rule: pasted KaTeX or MathJax html keeps only the annotation or the `mathml` part and drops the visual `katex-html` part and the `aria-hidden` duplicate.
  10. Rule: an image with alt text inside a paragraph keeps the alt text as plain text `[formula: x squared plus y squared]` (a stored fallback) and the image is kept per MTH-005.
  11. Rule: a formula the renderer cannot parse shows its source in a code span with the note 'could not render' and never throws; the renderer's error color is not the only cue.
  12. Rule: the reader shows a copy button for each display formula that copies the TeX source (not the rendered text), and the screen reader text comes from KaTeX's own MathML output (a library behavior that is unverified here) with the source available on request.
  13. Rule: spoken text for read aloud is built from the TeX by a small table of words (`x^2` as 'x squared', `\frac{a}{b}` as 'a over b', `\sqrt` as 'square root of'); an expression outside the table is read as 'formula' and the speech list says so (proposal; the table is to be written and tested).
  14. Rule: an annotation can anchor to a whole formula by its source offset (MTH-007).
- **Data:** No new column; the formula source lives in the stored Markdown as `$...$` text.
- **API and events:** `htmlFragmentToMarkdown` (exists, to be extended); the Markdown component (exists).
- **UI:** Inline and display math, a copy source button per display formula, a could not render note, a scroll box for wide formulas.
- **Repo placement:** `packages/core/src/reading/math.ts` (new), tests `packages/core/tests/math.test.ts` (new)
- **Dependencies:** VCT-008, ANN-001
- **Acceptance:**
  - [ ] The MathML sample with an annotation gives `$x=\frac{-b}{2a}$` and no duplicate text.
  - [ ] The no annotation sample gives a single math span with a superscript in it (`$A = \pi r^{2}$`).
  - [ ] The KaTeX paste sample gives the formula once.
  - [ ] An image formula keeps its alt text.
  - [ ] A broken formula shows source with a note, not an error screen.
  - [ ] The copy button puts the TeX source on the clipboard.
- **Test plan:** Tests (core converter; none exist for math): `mathml_with_annotation_duplicates_today` (documents `x=-b2ax=\frac{-b}{2a}`), `mathml_annotation_becomes_inline_tex` (fails today), `mathml_without_annotation_exponent_lost_today` (documents `A=πr2`), `mathml_without_annotation_single_span` (fails today), `katex_paste_triples_today` (documents), `katex_paste_once` (fails today), `img_alt_dropped_today` (documents), `img_alt_kept_as_formula_text` (fails today), `dollar_text_passes_through_today` (documents), `price_5_and_6_not_math` (needs the real renderer), `display_math_uses_double_dollar`; web: `broken_tex_shows_source_not_throw`, `copy_source_button_copies_tex`, `wide_display_formula_scrolls_inside_box`; speech: `speak_x_squared`, `speak_frac_over`, `speak_unknown_says_formula`.
- **Sources:** `packages/core/src/ingest.ts` (lines 88 to 125, `htmlFragmentToMarkdown`), `apps/web/src/ui/Markdown.tsx` (all, about 55 lines), `apps/web/app/globals.css` (lines 699 to 742 and 863 to 880, plus a search for `sticky` and `katex`), `apps/web/package.json` (the math dependencies) and `apps/web/src/server/handlers/reading/route.ts` (lines 1 to 100); the quoted outputs come from running a copy of the converter here (Node 22, type stripping, not the repo test runner), so they are observed results on the stated inputs. KaTeX itself was not run here (not installed in this environment), so rendering results are unverified.
- **Baseline:** `[x]` KaTeX rendering of Markdown math exists (read; not run here); the importers produce no usable math from html (observed), PDF gives text only, and the copy button, spoken text and the formula anchor are `[ ]`.
- **Arabic and RTL:** Formulas stay left to right inside a right to left paragraph; the surrounding block takes its direction from its first strong character (verified for paragraphs), and a paragraph that starts with a formula takes the direction of the first letter after it (a general bidi rule, unverified here).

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
- **What it does:** Tables in documents today. Markdown tables render with a scrolling box, but the importers fuse cells so imported tables do not arrive as tables, and there is no sticky header, row mode, copy or CSV.
- **Rules and edge cases:**
  1. Verified: the renderer supports GFM tables; `.prose-hub table` is a block with horizontal scroll, header cells have a border and a heavier weight, and `td` and `th` cells each get `dir=auto` (verified in the block list of `Markdown.tsx`), so an Arabic cell next to an English cell takes its own direction.
  2. Verified: no `sticky` rule exists in the global styles (a search found none), so headers scroll away with the rows; with `overflow-x: auto` on the table block, a sticky header would also need a height limit to scroll vertically inside it.
  3. Observed: the page ingest converter turns a table into fused text (`NameAge`, a blank line, `Ann31`, a blank line, `Bo4`), so imported tables are not tables (see TXD-002); only tables typed or pasted as Markdown, and tables in AI output, render as tables.
  4. Verified: a PDF import gives merged text, so a table in a PDF arrives as a run of words in reading order.
  5. Rule: the import path first makes real Markdown tables (TXD-002); the following rules apply to rendered tables.
  6. Rule: the first row is the header; it is sticky inside a scroll box with a maximum height of 70 percent of the viewport, so a long table scrolls vertically inside its box and keeps the header visible.
  7. Rule: below 480 px width a table of more than 3 columns offers a row by row mode: each row becomes a card with `Header: value` lines; the choice is remembered per table (by a hash of its header row) for the session.
  8. Rule: copy as text copies tab separated rows; copy as CSV follows RFC 4180 quoting (comma, quote, line feed and carriage return quoted) and prefixes a quote to any cell starting with `=`, `+`, `-` or `@`.
  9. Rule: the table has `role=table` semantics through real `th` and `td` cells with `scope=col` on the header row; the row mode cards keep the header text as a visible label.
  10. Rule: search hits inside cells are highlighted with a mark (QRY-005) and the table scrolls to the first hit.
  11. Rule: tables over 50 rows or 12 columns show a 'large table' note and no row mode animation (performance, proposal).
- **Data:** No new column; table view state is component state.
- **API and events:** Markdown table rendering (exists); copy handlers (client).
- **UI:** Table with sticky header, row mode toggle, copy menu (text, CSV), large table note.
- **Repo placement:** Real: `htmlFragmentToMarkdown` in `packages/core/src/ingest.ts` is the import path. Not built: the document table rule and the cell-level rules; `packages/core/src/reading/` has no tables module. Those belong in `tableModel` in `packages/core/src/reading/tables.ts` (new).
- **Dependencies:** TXD-002
- **Acceptance:**
  - [ ] A 100 row table keeps its header visible while the body scrolls.
  - [ ] On a 360 px screen a 5 column table offers row mode with `Header: value` lines.
  - [ ] CSV copy quotes a cell with a comma and prefixes a quote to `=1+1`.
  - [ ] The header cells expose column scope to a screen reader.
  - [ ] An Arabic cell in an English table takes right to left direction.
  - [ ] The converter output for the 2 row sample is a real Markdown table (TXD-002).
- **Test plan:** Tests (web, new; the renderer has no table case today): `cells_get_dir_auto` (passes today by reading), `table_block_scrolls_x`, `no_sticky_header_today` (documents), `sticky_header_stays_with_100_rows` (fails today), `row_mode_below_480_five_columns` (fails today), `copy_text_tab_separated`, `copy_csv_quotes_comma`, `copy_csv_formula_prefix`, `header_scope_col`, `search_hit_in_cell_highlighted`, `arabic_cell_rtl_in_english_table`; core: `import_table_fused_today` (documents `NameAge`).
- **Sources:** `packages/core/src/ingest.ts` (lines 88 to 125, `htmlFragmentToMarkdown`), `apps/web/src/ui/Markdown.tsx` (all, about 55 lines), `apps/web/app/globals.css` (lines 699 to 742 and 863 to 880, plus a search for `sticky` and `katex`), `apps/web/package.json` (the math dependencies) and `apps/web/src/server/handlers/reading/route.ts` (lines 1 to 100); the quoted outputs come from running a copy of the converter here (Node 22, type stripping, not the repo test runner), so they are observed results on the stated inputs. KaTeX itself was not run here (not installed in this environment), so rendering results are unverified.
- **Baseline:** `[x]` GFM table rendering with scroll and per cell direction exists (read); sticky headers, row mode, copy and CSV are `[ ]`; imported html tables do not become tables (observed).
- **Arabic and RTL:** Per cell `dir=auto` is verified for `td` and `th`; the column order of a table in a right to left document is not mirrored by the renderer (a table is laid out left to right unless the table has a direction; unverified, needs a visual test).

### MTH-004 Footnotes and endnotes in PDF

- **Parent / sub-features:** MTH-001.
- **What it does:** Footnotes in PDFs today. The PDF importer keeps only merged plain text, so there are no links, no page structure and nothing to open in a popover. This entry can only be met by a different importer step.
- **Rules and edge cases:**
  1. Verified: the PDF path in the reading route takes the file bytes, loads them with `unpdf` and calls `extractText` with `mergePages: true`, then creates a source of kind `pdf` with that text; no link annotations, outline, page numbers or page images are read or kept.
  2. Verified: the route is the only PDF reader found in the web code by a search for the pdf library; there is no page viewer component for PDFs (a search of the reading page and components found none, by greps).
  3. Rule: footnote popovers are offered only after an import step reads the PDF's link annotations (an internal link whose destination is on the same document) and the destination's text; when a document has none the feature is off and the reader says nothing about it.
  4. Rule: the first version links a superscript number to the first line of text on the destination page that starts with the same number; a match must be unique on the page; two matches give no link (a wrong note is worse than none).
  5. Rule: the popover shows the note text (at most 600 characters, then 'Open in text'), closes with Escape and returns focus to the number; Back returns to the exact offset by a back stack of at most 50 entries.
  6. Rule: an unavailable note shows 'Note not found in this file' and the fallback is a jump to the destination offset when one exists.
  7. Rule: a scanned or image only PDF has no text layer; the importer says 'No text found' and offers nothing else (OCR is out of scope; no paid services).
  8. Rule: the claim that PDF structure quality varies is repo text and an unmeasured assumption; the plan tests it on at least 5 real PDFs before the feature is switched on, and records how many gave usable links.
- **Data:** Proposed per source `links` list (page, offset, destination offset) kept only for PDFs that have usable links (migration 089 placeholder).
- **API and events:** PDF import in `apps/web/src/server/handlers/reading/route.ts` (exists, text only); proposed link extraction through the same library's annotation call (the library's API for this was not read).
- **UI:** Footnote number as a button, popover, back control, a note when notes are not available.
- **Repo placement:** `packages/core/src/reading/pdf-notes.ts` (new), tests `packages/core/tests/pdf-notes.test.ts` (new)
- **Dependencies:** EPB-003
- **Acceptance:**
  - [ ] A PDF with 10 internal footnote links opens a popover for each.
  - [ ] A PDF with none shows no footnote controls.
  - [ ] Back returns to the exact offset.
  - [ ] The popover works with the keyboard and returns focus.
  - [ ] A number with two matching lines gives no popover.
  - [ ] An image only PDF reports 'No text found'.
- **Test plan:** Tests (core import with small fixture PDFs, none exist today): `pdf_import_merges_pages_text_only_today` (documents), `pdf_links_extracted` (fails today), `pdf_no_links_feature_off`, `note_unique_match_opens`, `note_two_matches_no_link`, `popover_text_cap_600`; web: `popover_escape_returns_focus`, `back_stack_exact_offset`, `back_stack_max_50`; `image_only_pdf_no_text_message`.
- **Sources:** `packages/core/src/ingest.ts` (lines 88 to 125, `htmlFragmentToMarkdown`), `apps/web/src/ui/Markdown.tsx` (all, about 55 lines), `apps/web/app/globals.css` (lines 699 to 742 and 863 to 880, plus a search for `sticky` and `katex`), `apps/web/package.json` (the math dependencies) and `apps/web/src/server/handlers/reading/route.ts` (lines 1 to 100); the quoted outputs come from running a copy of the converter here (Node 22, type stripping, not the repo test runner), so they are observed results on the stated inputs. KaTeX itself was not run here (not installed in this environment), so rendering results are unverified.
- **Baseline:** `[ ]` footnote popovers do not exist; the PDF path keeps merged text only (`[x]`, read); the library's link annotation API was not read, so the feasibility of the first version is unverified.
- **Arabic and RTL:** Arabic PDFs often have a broken text order from the text layer; footnote numbers in them may use Arabic digits; matching converts digits before comparing (proposal).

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
