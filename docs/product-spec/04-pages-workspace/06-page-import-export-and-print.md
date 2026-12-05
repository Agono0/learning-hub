# 04.06 Page import, export and print

**Status:** reachable - `apps/web/app/api/import/route.ts` exists and the import graph reaches it; `packages/core/tests/export-markdown-path-hang.test.ts` imports it; not driven in a browser.

Getting content in and out: importing Markdown, HTML and office documents into pages, exporting a page or a subtree as Markdown, HTML or PDF, and printing. Workspace level backup is PGS-032 and deck import is the existing Anki route; this file covers page level flows.

Research: `../research/obsidian-inventory-15-importer.md` (Obsidian importer, fetched 2026-11-29), `../research/appflowy-inventory-10-import-export.md` and `../research/obsidian-inventory-11-editing-syntax.md` (Markdown syntax). Behavior sources only. Nothing paid is used as a dependency: every parser named here is an open source library or a format the app parses itself.

## What exists

- `apps/web/app/api/import/route.ts` imports decks only: `apkg` (base64, capped at 50 MB), Anki `txt` (TSV with `#separator` and `#html` headers) and our own deck `json` (capped at 10 MB of text). It always creates a new deck, suffixes the name with `(import N)` on collision, and skips invalid cards with a report.
- `apps/web/app/api/export` serves deck export in JSON and Anki compatible text.
- `packages/core/src/archive-limits.ts` holds archive size limits, and `packages/db/src/backup.ts` writes a workspace archive.
- There is no page level import, no page level export, no PDF export and no print stylesheet.

### PGS-100 [ ] Markdown import into pages

- **Parent / sub-features:** parent PGS-001. Children PGS-100.1 to PGS-100.3.
- **What it does:** A user drops a folder or picks Markdown files and gets pages: one page per file, folders become parent pages, and the file's headings, lists, quotes, code fences, tables and images become blocks and assets.
- **Rules and edge cases:**
  1. A folder becomes a parent page with the folder name, and an empty folder becomes an empty page rather than being skipped.
  2. YAML frontmatter maps to page properties by name, and an unknown key is kept as a text property rather than dropped.
  3. Wikilinks resolve by file name and then by alias; a link with no target becomes an unresolved link record (KNW-001) instead of plain text.
  4. Embedded images and files are copied into assets and rewritten to asset references, and a missing asset leaves the link text with a broken marker.
  5. A file that is not valid UTF-8 is decoded as Windows-1256 when it contains Arabic byte sequences, and the report names the encoding used.
  6. A Markdown table with ragged rows is imported as a table with empty cells, never as plain text.
  7. Importing the same folder twice creates a second set of pages, because a re-import is a deliberate copy; the report states the count of new pages.
- **Data:** no new tables; pages and assets from PGS-001 and BLK-056. The import job record uses `import_jobs(id, kind, status, totals JSON, report JSON, created_at)`; migration 069.
- **API and events:** `POST /api/import/pages` with a multipart body or a zip; emits `import.started`, `import.progress`, `import.finished`.
- **UI:** a drop zone, a mapping preview (folders to pages), a progress bar with counts, and a report with warnings grouped by kind.
- **Repo placement:** importer `packages/core/src/import/markdown.ts` (new), handler `apps/web/src/server/handlers/import/pages/route.ts` (new), tests `packages/core/tests/import-markdown.test.ts` (new).
- **Dependencies:** PGS-001, KNW-001, BLK-056.
- **Acceptance:**
  - [ ] A 500 file folder imports with the same tree shape.
  - [ ] Frontmatter maps to properties and unknown keys survive as text.
  - [ ] A missing image leaves a broken marker and does not abort the file.
  - [ ] A Windows-1256 file with Arabic imports correctly and the report names the encoding.
- **Test plan:** fixture vault of 500 files including tables, embeds, frontmatter and one Windows-1256 file; unit tests per syntax element; idempotency test showing a re-import creates a copy.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (importer behavior, verified), `../research/obsidian-inventory-11-editing-syntax.md` (Markdown syntax, verified).
- **Baseline:** [ ] the import route handles decks only.
- **Arabic and RTL:** Arabic file names and titles import as Unicode without transliteration, and a right to left paragraph in a Markdown file keeps its direction as a block attribute.

### PGS-101 [ ] HTML and rich text paste import

- **Parent / sub-features:** parent PGS-100. Children PGS-101.1 to PGS-101.2.
- **What it does:** Pasting rich text from a browser or a document converts it to blocks: headings, paragraphs, lists, links, bold and italic, tables and code. A full HTML file can also be imported as one page.
- **Rules and edge cases:**
  1. Pasted HTML is sanitized first: scripts, event handler attributes, iframes and remote styles are removed before conversion, and the paste succeeds with a notice.
  2. A `style` attribute is reduced to the small set of block attributes the editor supports (alignment, color token), and everything else is dropped.
  3. Nested lists deeper than six levels are flattened at six with a notice, because deeper nesting has no usable rendering.
  4. A pasted image with a data URL becomes an asset; a pasted image with a remote URL is downloaded once and stored, and a failed download keeps the URL as a link.
  5. A pasted table with merged cells becomes a table with the merge recorded, or a notice if the table model cannot represent the merge.
  6. Pasting plain text never produces blocks other than paragraphs, even when the text looks like Markdown, because a plain text paste must stay literal.
  7. An imported HTML file's `<title>` becomes the page title and its `<h1>` becomes the first heading, so the title is not duplicated.
- **Data:** no new tables.
- **API and events:** client side conversion for paste; `POST /api/import/pages` for files.
- **UI:** a paste notice that lists what was dropped, and a conversion preview for files.
- **Repo placement:** `packages/core/src/import/html.ts` (new), sanitizer `packages/core/src/import/sanitize.ts` (new), tests `packages/core/tests/import-html.test.ts` (new).
- **Dependencies:** PGS-100, BLK-001.
- **Acceptance:**
  - [ ] A paste containing a script tag imports with the script removed and a notice.
  - [ ] Lists deeper than six levels flatten at six with a notice.
  - [ ] A data URL image becomes an asset.
  - [ ] A plain text paste stays literal even when it contains Markdown.
- **Test plan:** security test with five hostile payloads; unit tests for list depth and table merges; paste tests for plain and rich text.
- **Sources:** `../research/obsidian-inventory-14-web-clipper.md` (HTML to Markdown conversion, verified at the claim level), `../research/evernote-inventory-01-notes.md` (rich text structure, verified at the claim level).
- **Baseline:** [ ] no HTML conversion exists.
- **Arabic and RTL:** Direction is preserved per block from the source `dir` attribute when present, otherwise from the first strong character. Arabic text inside a pasted English document keeps its own direction.

### PGS-102 [ ] Office document import

- **Parent / sub-features:** parent PGS-100. Children PGS-102.1 to PGS-102.2.
- **What it does:** A DOCX, ODT or RTF file imports as a page with headings, paragraphs, lists, tables, images and footnotes. A PPTX or XLSX file imports as a set of pages, one per slide or sheet.
- **Rules and edge cases:**
  1. DOCX import uses an open source parser and never a paid conversion service; the parser name and version are recorded in the import report for reproducibility.
  2. A slide becomes a page named after its title, and a slide with no title is named "Slide N".
  3. A spreadsheet sheet becomes a database with a table view, one property per column, and types inferred from the first 20 rows with a report of the inference.
  4. Footnotes and endnotes become a "Notes" section at the end of the page with numbered links, because the block model has no footnote primitive yet.
  5. A document over 25 MB or over 500 pages is refused before parsing with the measured size and page count.
  6. A password protected document is refused with a message that states the file is encrypted and offers no workaround.
  7. Tracked changes import as the current text with the changes accepted, and the report says so, because the alternative is a wall of markup.
- **Data:** no new tables; import jobs use `import_jobs`.
- **API and events:** `POST /api/import/office` with a multipart body; emits `import.started` and `import.finished`.
- **UI:** a conversion preview with the page count, a type inference table for spreadsheets, and a report.
- **Repo placement:** `packages/core/src/import/docx.ts`, `xlsx.ts` and `pptx.ts` (new), tests `packages/core/tests/import-office.test.ts` (new).
- **Dependencies:** PGS-100, DBS-001.
- **Acceptance:**
  - [ ] A DOCX with footnotes imports with a Notes section and working numbered links.
  - [ ] A sheet becomes a database with inferred types and a stated inference.
  - [ ] A file over 25 MB or 500 pages is refused before parsing.
  - [ ] An encrypted document is refused with the stated reason.
- **Test plan:** fixture documents for each format including one encrypted file; size and page count refusal tests; type inference test with mixed columns.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (import formats, verified at the claim level), `../research/notion-inventory-05-api.md` (import limits as a comparison only, dated).
- **Baseline:** [ ] no office document import exists.
- **Arabic and RTL:** DOCX right to left paragraphs carry their direction into blocks, and Arabic table headers keep their order with columns listed right to left in the preview when the document is RTL.

### PGS-103 [ ] Import mapping, naming and placement

- **Parent / sub-features:** parent PGS-100. Children PGS-103.1 to PGS-103.2.
- **What it does:** Before anything is written, the import shows where pages will go: a target parent page, a naming rule, and a collision rule. The user can change the target and confirm.
- **Rules and edge cases:**
  1. The default target is a new page named "Import <date>" under the workspace root, so an import never scatters pages through an existing tree.
  2. The naming rule is the file name without extension, with an optional prefix; two files with the same name get a numeric suffix in the order they were read.
  3. The collision rule is one of three: create a copy, skip, or merge into the existing page by title. Merge is offered only when the file is Markdown and the existing page is a document.
  4. The preview lists every page that will be created with its parent, and the total count is shown before the confirm.
  5. A target page that the user cannot edit is refused with the page named, before any write.
  6. Changing the target re-runs the preview without re-reading the files, so the choice is cheap.
  7. The confirm step states that the import cannot be undone as one action, and offers to open the new root page afterwards.
- **Data:** mapping is a request parameter; nothing stored until the import runs.
- **API and events:** `POST /api/import/preview` returns the plan, `POST /api/import/pages` executes it.
- **UI:** a two step wizard with target picker, naming rule, collision rule and the plan list.
- **Repo placement:** `apps/web/src/components/import/ImportWizard.tsx` (new), plan builder `packages/core/src/import/plan.ts` (new), tests `packages/core/tests/import-plan.test.ts` (new).
- **Dependencies:** PGS-100, PGS-002.
- **Acceptance:**
  - [ ] The default target is a new dated page at the root.
  - [ ] Duplicate file names get suffixes in read order.
  - [ ] A read-only target is refused before any write.
  - [ ] Changing the target does not re-read the files.
- **Test plan:** unit test for the plan builder with duplicates and collisions; permission test; UI test for the two step flow.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (import mapping, verified at the claim level).
- **Baseline:** [ ] the deck import always creates a new deck and has no placement choice.
- **Arabic and RTL:** The wizard follows the interface direction, Arabic file names are used verbatim as titles, and the plan list renders each title in its own direction.

### PGS-104 [ ] Import report and error states

- **Parent / sub-features:** parent PGS-100. Children PGS-104.1 to PGS-104.2.
- **What it does:** After an import the user gets a report: how many pages and assets were created, how many were skipped and why, and a per file list with the reason. Nothing is silently dropped.
- **Rules and edge cases:**
  1. Every skipped file appears with a reason code (`unsupported_format`, `too_large`, `parse_error`, `permission_denied`, `duplicate_skipped`) and a human sentence.
  2. The report is downloadable as a text file and stays available on the import job page for 30 days.
  3. A parse error names the file and the position when the parser reports one, otherwise the file only.
  4. A partially imported file (some blocks failed) is listed as partial with the count of dropped blocks, and the page exists with the blocks that converted.
  5. The report distinguishes a warning (something dropped) from an error (file not imported), and the counts are separate.
  6. A cancelled import reports what was created before cancellation and states that the rest was not imported.
  7. The report never includes file contents, only names, counts and reason codes, so it is safe to share.
- **Data:** `import_jobs.report` JSON with a stable shape, documented in `docs/import-report.md`.
- **API and events:** `GET /api/import/jobs/[id]` returns the report; emits `import.finished`.
- **UI:** a report page with counts at the top, grouped reasons, and a download action.
- **Repo placement:** report writer `packages/core/src/import/report.ts` (new), page `apps/web/app/import/[jobId]/page.tsx` (new), tests `packages/core/tests/import-report.test.ts` (new).
- **Dependencies:** PGS-100, PGS-103.
- **Acceptance:**
  - [ ] Every skipped file has a reason code and a sentence.
  - [ ] A partial file is listed with its dropped block count.
  - [ ] A cancelled import reports what was created and states the rest was not imported.
  - [ ] The report contains no file contents.
- **Test plan:** unit test for the report shape; cancellation test; test that a hostile file name cannot inject into the report.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (import reporting, verified at the claim level).
- **Baseline:** [~] the deck import reports skipped invalid cards; there is no job record or report page.
- **Arabic and RTL:** Reason sentences are localized, and file names render in their own direction inside the report rows.

### PGS-105 [ ] Import limits, cancellation and resumption

- **Parent / sub-features:** parent PGS-100. Children PGS-105.1 to PGS-105.2.
- **What it does:** Imports run as a job with visible limits, a cancel action and a resume after a failure, so a large import neither blocks the app nor loses work silently.
- **Rules and edge cases:**
  1. Limits: 2,000 files or 200 MB per import, 25 MB per file, and 500 pages per office document. A request over a limit is refused before starting with the measured value.
  2. The job runs in chunks of 25 files and writes progress after each chunk, so a crash loses at most one chunk.
  3. Cancelling stops after the current chunk and keeps what was created, with a report that says so.
  4. Resuming a failed job skips files already imported by content hash, so a retry cannot create duplicates.
  5. An import job older than 24 hours that never finished is marked failed on next launch and offers a resume.
  6. Two imports cannot run into the same target page at once, and the second is queued with a position.
  7. The job survives a page reload because it runs on the server, and the UI reattaches to it by job id.
- **Data:** `import_jobs` with `chunk_index`, `content_hashes` and `status`.
- **API and events:** `POST /api/import/jobs/[id]/cancel`, `POST /api/import/jobs/[id]/resume`; emits `import.progress` per chunk.
- **UI:** a job list with progress, cancel and resume, and a reattach banner after reload.
- **Repo placement:** runner `apps/worker/src/import/runner.ts` (new), tests `apps/worker/tests/import-runner.test.ts` (new).
- **Dependencies:** PGS-100, PGS-104.
- **Acceptance:**
  - [ ] An over limit request is refused with the measured value.
  - [ ] A crash loses at most one chunk.
  - [ ] A resume skips already imported files by hash.
  - [ ] Two imports into one target queue instead of interleaving.
- **Test plan:** chunk crash simulation; resume hash test; concurrency test with two jobs.
- **Sources:** our design informed by `../research/obsidian-inventory-15-importer.md` (import as a job, verified at the claim level). The numbers are `proposal` values.
- **Baseline:** [ ] the deck import is a single request with no job, cancel or resume.
- **Arabic and RTL:** Progress copy follows the interface language and counts use the user's numeral system.

### PGS-106 [ ] Export a page as Markdown

- **Parent / sub-features:** parent PGS-001. Children PGS-106.1 to PGS-106.2.
- **What it does:** Export the current page, or a page with its descendants, as Markdown files in a zip, with frontmatter for properties, assets in a folder, and links rewritten to relative paths.
- **Rules and edge cases:**
  1. The default export is the page only, and the subtree option states how many pages it will include.
  2. Properties export as YAML frontmatter in a stable key order, and a property type with no YAML equivalent exports as its display string with the type recorded in a comment.
  3. Links inside the export become relative Markdown links; a link to a page outside the export becomes a plain text mention with the title and the app URL, so it is visibly external.
  4. Assets are copied into `assets/` with content hashed names and the references point there, so two exports of the same page share asset names.
  5. A page title with characters that are illegal in a file name is sanitized, and the original title is kept in frontmatter.
  6. Exported files are UTF-8 without a byte order mark, and line endings follow the user's platform setting with LF as the default.
  7. The export refuses to include a page the user cannot read and states which page was skipped.
- **Data:** no new tables.
- **API and events:** `POST /api/export/pages` with `{page_id, include_children, format}` returns a job id; emits `export.finished`.
- **UI:** an export dialog with scope, format and a summary of pages and assets, then a download.
- **Repo placement:** `packages/core/src/export/markdown.ts` (new), handler `apps/web/src/server/handlers/export/pages/route.ts` (new), tests `packages/core/tests/export-markdown.test.ts` (new).
- **Dependencies:** PGS-001, BLK-009, KNW-051.
- **Acceptance:**
  - [ ] Frontmatter keys are in a stable order and round trip through import.
  - [ ] Internal links become relative links and external ones become text with a URL.
  - [ ] Asset names are content hashed and shared between exports.
  - [ ] A denied child page is skipped and named.
- **Test plan:** round trip export then import on a fixture subtree; unit tests for sanitized names and external links; determinism test that two exports are byte identical.
- **Sources:** `../research/obsidian-inventory-15-importer.md` (Markdown file structure, verified), `../research/logseq-inventory-06-publishing-export.md` (export ideas, AGPL, ideas only).
- **Baseline:** [ ] only deck export exists.
- **Arabic and RTL:** Arabic titles become file names with Arabic characters preserved, and frontmatter carries a `direction` key when the page is RTL so a re-import restores it.

### PGS-107 [ ] Export a page as HTML

- **Parent / sub-features:** parent PGS-001. Children PGS-107.1 to PGS-107.2.
- **What it does:** Export a page as one self contained HTML file with inline styles, embedded images, and no scripts. It opens offline in any browser and prints cleanly.
- **Rules and edge cases:**
  1. The file has no scripts, no external fonts and no remote requests, so it works offline and leaks nothing when opened.
  2. Images are embedded as data URLs up to 8 MB total; over that, the images are written beside the HTML in a folder and the file states that it is not self contained.
  3. Styles come from the design tokens at export time and are inlined, so the export does not depend on the app's CSS.
  4. A page with a direction of RTL exports with `dir="rtl"` and `lang="ar"` on the body.
  5. Internal links become anchors within the file when the target is in the same export, and plain text with the app URL otherwise.
  6. A comment or a mention of a person is reduced to plain text, because an exported file has no way to honor permissions or identities.
  7. The HTML declares its charset as UTF-8 and includes a print stylesheet that hides the app chrome.
- **Data:** none.
- **API and events:** `POST /api/export/pages` with `format: 'html'`.
- **UI:** same dialog as PGS-106 with an HTML option and a note about the image budget.
- **Repo placement:** `packages/core/src/export/html.ts` (new), tests `packages/core/tests/export-html.test.ts` (new).
- **Dependencies:** PGS-106.
- **Acceptance:**
  - [ ] The exported file makes no network requests when opened offline.
  - [ ] Over the 8 MB image budget the file states it is not self contained.
  - [ ] An RTL page exports with `dir="rtl"` and `lang="ar"`.
  - [ ] Mentions reduce to plain text.
- **Test plan:** open the export with the network disabled and assert zero requests; budget test; direction test.
- **Sources:** `../research/obsidian-inventory-10-publish.md` (static rendering, verified at the claim level).
- **Baseline:** [ ] no HTML export exists.
- **Arabic and RTL:** The HTML declares direction and language, uses the Arabic font stack inline, and numbers follow the numeral setting recorded on the page.

### PGS-108 [ ] PDF export

- **Parent / sub-features:** parent PGS-001. Children PGS-108.1 to PGS-108.2.
- **What it does:** Export a page or a subtree as a PDF with a title page, a table of contents for subtrees, page numbers, and images at print resolution.
- **Rules and edge cases:**
  1. PDF export runs on the device with an open source renderer, never a paid service, and states the renderer in the export report.
  2. A subtree export over 200 pages is refused with the count, because the render time would mislead.
  3. Images render at 150 DPI by default with a 300 DPI option, and a page over 50 images warns about the file size before starting.
  4. Long tables split across pages with a repeated header row.
  5. A code block longer than one page splits without cutting a line in half, and the continuation states the language.
  6. The PDF embeds the fonts used, including an Arabic font with full coverage, so Arabic text is not shown in a fallback.
  7. A page with a locked state still exports, because a lock prevents editing and not reading.
- **Data:** none.
- **API and events:** `POST /api/export/pages` with `format: 'pdf'` and options; emits `export.progress` for large jobs.
- **UI:** an options step with DPI, table of contents and page numbers, then a progress state.
- **Repo placement:** `packages/core/src/export/pdf.ts` (new), tests `packages/core/tests/export-pdf.test.ts` (new).
- **Dependencies:** PGS-107.
- **Acceptance:**
  - [ ] Tables repeat their header row across pages.
  - [ ] Arabic text renders with an embedded font, not a fallback.
  - [ ] A subtree over 200 pages is refused with the count.
  - [ ] A long code block splits at a line boundary.
- **Test plan:** golden PDF comparison for a fixture with a long table and Arabic text; page count refusal test; code block split test.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` (export performance, verified at the claim level).
- **Baseline:** [ ] no PDF export exists.
- **Arabic and RTL:** Arabic pages export right to left with embedded fonts and Arabic-Indic digits when the numeral setting asks for them. Page numbers stay in the interface language at export time.

### PGS-109 [ ] Print layout

- **Parent / sub-features:** parent PGS-001. Children PGS-109.1 to PGS-109.2.
- **What it does:** Printing a page from the browser uses a print stylesheet: no sidebar, no toolbar, readable margins, page break control around headings and images, and the page title in the header.
- **Rules and edge cases:**
  1. The print stylesheet hides all app chrome and expands collapsed sections, so nothing is missing from paper.
  2. A heading is never left alone at the bottom of a page, and an image never splits across pages.
  3. Link URLs print in parentheses after the link text only when the user turns on "print link targets", because a wall of URLs is noise.
  4. Comments and inline suggestions are hidden by default and can be included with a setting.
  5. The header carries the page title and the date, and the footer carries page numbers, both optional.
  6. Dark theme prints in light colors, because a dark page on paper wastes ink and reads badly.
  7. A page with a very wide table prints in landscape automatically when the table exceeds the page width, and the dialog says so.
- **Data:** print settings per device in the settings store.
- **API and events:** none; this is CSS plus a print dialog.
- **UI:** a print action that calls the browser print dialog, plus the settings toggles.
- **Repo placement:** `apps/web/app/globals.css` (exists, extend with a print block), tests `apps/web/tests/print.test.ts` (new).
- **Dependencies:** PGS-001.
- **Acceptance:**
  - [ ] The print view contains no app chrome and no collapsed content.
  - [ ] A heading is never orphaned at a page bottom.
  - [ ] Dark theme prints in light colors.
  - [ ] A wide table switches to landscape with a statement.
- **Test plan:** print to PDF in a headless browser for three fixture pages and inspect page breaks visually; theme test.
- **Sources:** our design; the research files do not describe print behavior, so this is `unverified` as a competitor claim.
- **Baseline:** [ ] no print stylesheet exists.
- **Arabic and RTL:** Printed Arabic pages keep direction and font, and the header and footer follow the page direction rather than the interface direction.

### PGS-110 [ ] Export a selection or several pages

- **Parent / sub-features:** parent PGS-106. Children PGS-110.1 to PGS-110.2.
- **What it does:** Select several pages in the tree and export them together, or export only a selected range of blocks from one page.
- **Rules and edge cases:**
  1. A multi page export keeps the tree shape when the pages share a parent, and flattens to one folder when they do not, with the report stating which happened.
  2. A block range export includes only the selected blocks plus the nearest preceding heading for context, and the file name states the range.
  3. Selecting more than 100 pages asks for confirmation with the count.
  4. A selection that includes a page the user cannot read is refused as a whole, and the page is named, rather than exporting a partial set silently.
  5. Export order follows the tree order, and the table of contents in a PDF uses that order.
  6. An empty selection disables the export action with a hint.
  7. The export remembers the last used format per user, so a repeated export is one click.
- **Data:** none.
- **API and events:** `POST /api/export/pages` with `page_ids[]` or `{page_id, block_range}`.
- **UI:** selection aware export action in the tree context menu and in the block selection menu.
- **Repo placement:** `packages/core/src/export/selection.ts` (new), tests `packages/core/tests/export-selection.test.ts` (new).
- **Dependencies:** PGS-106, PGS-002.
- **Acceptance:**
  - [ ] A shared parent selection keeps the tree shape.
  - [ ] A block range includes the nearest preceding heading.
  - [ ] A selection with one unreadable page is refused and names it.
  - [ ] An empty selection disables the action with a hint.
- **Test plan:** unit test for shape detection; permission test; block range test with a heading above the range.
- **Sources:** our design; `../research/obsidian-inventory-15-importer.md` covers import only.
- **Baseline:** [ ] export is per page only.
- **Arabic and RTL:** Order follows the tree, which is direction independent. File names from Arabic titles keep Arabic characters, and the report renders names in their own direction.

### PGS-111 [ ] Import and export accessibility and RTL

- **Parent / sub-features:** parent PGS-100. Children PGS-111.1 to PGS-111.2.
- **What it does:** The import wizard, the export dialog and the report are keyboard operable and screen reader labelled, and every format round trips direction and language correctly.
- **Rules and edge cases:**
  1. The wizard is a stepped dialog with a labelled heading per step, and the current step is announced on change.
  2. Progress is announced at a polite level at most once every five seconds, never per file, so a 2,000 file import does not flood a screen reader.
  3. The report table has a caption, sortable headers with `aria-sort`, and a summary line that states counts in words.
  4. Every format writes direction and language where the format supports it: YAML frontmatter for Markdown, `dir` and `lang` for HTML, document defaults for DOCX, and PDF metadata.
  5. An Arabic file name is never transliterated and never truncated at a non ASCII character.
  6. Numerals in the report follow the user's numeral setting, while file sizes always use Latin digits so they stay comparable.
  7. A cancelled or failed job announces its final state once, not once per chunk.
- **Data:** none.
- **API and events:** none.
- **UI:** stepped dialog semantics, polite progress announcements, report table semantics.
- **Repo placement:** `apps/web/src/components/import/ImportWizard.tsx` (extend), tests `apps/web/tests/import-a11y.test.ts` (new).
- **Dependencies:** PGS-103, PGS-104, PGS-012.
- **Acceptance:**
  - [ ] Step changes are announced once each.
  - [ ] Progress is announced at most once every five seconds.
  - [ ] Every export format records direction and language.
  - [ ] Arabic file names survive all four formats.
- **Test plan:** axe pass on wizard and report; screen reader script through a full import; round trip direction test per format.
- **Sources:** `../research/gap3-rtl-arabic-locale.md` (RTL requirements, verified at the claim level), `../research/gap7-pkm-accessibility-offline-performance.md` (accessibility, verified at the claim level).
- **Baseline:** [ ] the deck import has a single form with no steps, progress or report table.
- **Arabic and RTL:** This entry is the direction authority for import and export: direction and language written into every format, Arabic file names preserved, numeral rules per context, and mirrored wizard chrome.
