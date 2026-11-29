# 17.9 Conversion fidelity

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
- **Baseline:** `[~]` conversion exists but returns text only, no loss information.
- **Arabic and RTL:** the loss list and the badge text follow the interface direction; counts use Western digits in both locales per the numeral rule in ARS-003.

### CNV-002 Links keep their target

- **Parent / sub-features:** CNV-001.
- **What it does:** A link in the captured page stays a link in the stored text, with its absolute target, instead of becoming plain words.
- **Rules and edge cases:**
  1. An anchor becomes `[text](absolute url)`.
  2. A relative href is resolved against the page base before storage.
  3. An anchor with no text takes its title, then its href as the label.
  4. An empty or javascript href keeps the text and drops the link, and counts as one link loss.
  5. A link to an image file is kept as a link, not turned into an image.
  6. Anchors inside headings keep the heading marker and the link.
  7. Duplicate links are not collapsed; the source order is kept.
- **Data:** none beyond the text column.
- **API and events:** handled inside `htmlFragmentToMarkdown`; no new route.
- **UI:** links are tappable in the reader; a link to an unreachable host shows the copy action, not an error page.
- **Repo placement:** `packages/core/src/ingest.ts` (extend `replaceElements` usage with an anchor pass before the tag strip), tests `packages/core/tests/convert-links.test.ts` (new).
- **Dependencies:** CNV-001, RDG-001.
- **Acceptance:**
  - [ ] A relative href is stored absolute.
  - [ ] A javascript href drops the link and counts one loss.
  - [ ] A heading with a link keeps both markers.
- **Test plan:** unit with a fixture page containing relative, absolute, empty and image links; manual open in the reader.
- **Sources:** `packages/core/src/ingest.ts` (verified).
- **Baseline:** `[ ]` anchors are stripped today, which loses every link target.
- **Arabic and RTL:** a Latin URL inside Arabic text is isolated so the surrounding punctuation stays correct.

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
- **Baseline:** `[ ]` images are stripped with all other tags today.
- **Arabic and RTL:** an image never flips; its caption paragraph follows the text direction.

### CNV-004 Tables

- **Parent / sub-features:** CNV-001.
- **What it does:** A table becomes a Markdown table with its header row and cell order, instead of a run of words with the structure gone.
- **Rules and edge cases:**
  1. The first row becomes the header when the source has a thead or a th in the first row.
  2. A table without a header row gets an empty header and keeps the first row as data.
  3. A cell containing a line break becomes a space, and the cell counts as one wrapped cell in the report.
  4. Nested tables are flattened into the parent cell as text and count as one table loss.
  5. A rowspan or colspan cell fills the spanned columns with the same value and notes the merge in the report.
  6. A table wider than 12 columns keeps all columns; the reader scrolls horizontally.
  7. A table with no rows is dropped and counts as one table loss.
  8. Cell text keeps inline links and code per CNV-002 and CNV-006.
- **Data:** none beyond the text column.
- **API and events:** inside the converter.
- **UI:** the reader renders a table with a sticky first row on scroll and a horizontal scroll container; a narrow screen keeps the table, never stacks it into a list.
- **Repo placement:** `packages/core/src/convert/table.ts` (new), tests `packages/core/tests/convert-tables.test.ts` (new).
- **Dependencies:** CNV-001, CNV-002.
- **Acceptance:**
  - [ ] A header row is detected from thead or th.
  - [ ] A nested table is flattened and reported.
  - [ ] A 12 column table renders with horizontal scroll on a narrow screen.
- **Test plan:** unit on six table shapes, visual check of a wide table at 320 px and 1280 px, manual capture of a timetable page.
- **Sources:** `packages/core/src/ingest.ts` (verified, tables are flattened today), `research/gap5-templates-clipping-capture-v2.md` (verified).
- **Baseline:** `[ ]` tables are flattened to text by the block end rule today.
- **Arabic and RTL:** the table direction follows the text direction and the column order is mirrored in RTL, with numbers and Latin cells isolated.

### CNV-005 Ordered and nested lists

- **Parent / sub-features:** CNV-001.
- **What it does:** A numbered list keeps its numbers and a nested list keeps its depth, so a procedure reads as a procedure after capture.
- **Rules and edge cases:**
  1. An ol item becomes `1.` style with the real start number preserved.
  2. A ul item becomes `-` as today.
  3. Nesting depth becomes two space indentation per level, capped at six levels.
  4. A list item containing a nested list keeps its own text on the parent line.
  5. A start value other than one is written on the first item only.
  6. A list interrupted by a paragraph keeps both blocks in order.
  7. A list deeper than six levels flattens at six and counts one nested list loss.
- **Data:** none beyond the text column.
- **API and events:** inside the converter.
- **UI:** the reader renders numbers and bullets from the stored markers, not from a separate structure.
- **Repo placement:** `packages/core/src/convert/list.ts` (new), tests `packages/core/tests/convert-lists.test.ts` (new).
- **Dependencies:** CNV-001.
- **Acceptance:**
  - [ ] A numbered list keeps its numbers and start value.
  - [ ] A three level nested list keeps its depth.
  - [ ] A list deeper than six levels flattens and reports one loss.
- **Test plan:** unit on five list shapes, manual capture of a recipe page and a legal page.
- **Sources:** `packages/core/src/ingest.ts` (verified, every li becomes a dash today).
- **Baseline:** `[ ]` ordered and nested structure is lost today.
- **Arabic and RTL:** markers sit on the right in RTL, and the stored Markdown stays direction neutral.

### CNV-006 Code blocks, inline code and language hints

- **Parent / sub-features:** CNV-001.
- **What it does:** A code block keeps its line breaks and indentation and gains a language hint when the source states one, so a captured tutorial stays runnable.
- **Rules and edge cases:**
  1. A pre becomes a fenced block and keeps internal blank lines and leading spaces.
  2. A language class on the pre or its code child becomes the fence info string.
  3. With no language class the fence stays bare; we never guess a language from the content.
  4. Inline code becomes a single backtick span, and a span containing a backtick uses two.
  5. Tabs are preserved in code and converted to two spaces only in prose.
  6. A code block longer than 2000 lines is stored in full and the reader loads it lazily.
  7. Code inside a table cell becomes inline code per CNV-004 rule 8.
- **Data:** none beyond the text column.
- **API and events:** inside the converter.
- **UI:** the reader shows a monospace block with a copy button and horizontal scroll; no syntax highlighting is claimed until a local highlighter exists.
- **Repo placement:** `packages/core/src/convert/code.ts` (new), tests `packages/core/tests/convert-code.test.ts` (new).
- **Dependencies:** CNV-001.
- **Acceptance:**
  - [ ] Indentation and blank lines survive in a fenced block.
  - [ ] A language class becomes the info string and no class means a bare fence.
  - [ ] A 2000 line block loads without freezing the reader.
- **Test plan:** unit on three code shapes, manual capture of a documentation page, timing check on the long block.
- **Sources:** `packages/core/src/ingest.ts` (verified, pre and code are mapped but indentation is not preserved).
- **Baseline:** `[~]` pre and code are mapped, indentation is not.
- **Arabic and RTL:** a code block is always left to right inside an RTL page and keeps its own direction attribute.

### CNV-007 Conversion report on the item

- **Parent / sub-features:** CNV-001.
- **What it does:** The item detail shows a short report of what conversion kept and dropped, in plain words, with a way to open the stored source.
- **Rules and edge cases:**
  1. The report lists only kinds with a non zero count, most lost first.
  2. The wording is plain: three images were not saved, one table was flattened.
  3. The report is hidden for a clean capture; a single line says the page converted fully.
  4. The report shows the character counts of source and stored text.
  5. The report offers open source, which shows the stored snapshot (CNV-008) or states that no snapshot was kept.
  6. The report never blocks reading and never appears as a modal.
  7. Dismissing the report hides it for that item only and does not change the stored loss data.
- **Data:** reads `conversion_loss`, `source_chars`, `text_chars`.
- **API and events:** `GET /api/capture/items/:id/conversion` returns the report shape; no new event.
- **UI:** a collapsible section in the item detail, collapsed by default, with the count in its label.
- **Repo placement:** `apps/web/app/ingest/[id]/` detail page (extend), `apps/web/src/components/capture/ConversionReport.tsx` (new), web test `apps/web/tests/conversion-report.test.ts` (new).
- **Dependencies:** CNV-001, CNV-008.
- **Acceptance:**
  - [ ] Only non zero kinds are listed.
  - [ ] A clean capture shows the single line and no list.
  - [ ] Dismissing does not delete the stored data.
- **Test plan:** UI test with three item states, visual check of the expanded and collapsed report.
- **Sources:** our design; wording follows the plain language rule in `../00-entry-template.md`.
- **Baseline:** `[ ]` no report exists.
- **Arabic and RTL:** the report follows interface direction; the numbers are formatted per locale with the numeral rule in ARS-003.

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
- **Baseline:** `[ ]` no snapshot is stored today.
- **Arabic and RTL:** the snapshot keeps the source markup untouched, including its own lang and dir attributes.
