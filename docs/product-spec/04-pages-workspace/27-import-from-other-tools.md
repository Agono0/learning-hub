# 04.27 Import from other note tools

Bringing pages in from other tools by file: Markdown folders, Notion exports, Obsidian vaults, Logseq graphs, Evernote exports and plain HTML. PGS-064 owns the generic import pipeline; this file owns the per source mapping rules, reports and failure handling. Only exported files are read; no third party account is accessed.

Research: `../research/appflowy-inventory-10-import-export.md` (import formats), `../research/obsidian-inventory-01-links.md` (wikilink forms), `../research/logseq-inventory-01-outliner-block-references.md` (outliner and block refs), `../research/notion-inventory-02-blocks.md` (block kinds in exports). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `packages/core` has a Markdown import for single notes. There is no folder import, no per source mapping and no import report.

### PGS-380 [ ] Markdown folder import

- **Parent / sub-features:** parent PGS-064. Children .1 tree, .2 front matter, .3 attachments.
- **What it does:** A folder of Markdown files becomes a page tree.
- **Rules and edge cases:**
  1. Each folder becomes a page with the folder name, holding its child pages, and a file named like its folder becomes the body of that page.
  2. Front matter in YAML maps title, tags, aliases and dates; unknown keys become text properties.
  3. A date that does not parse is kept as text and listed in the report.
  4. Image and file links with a relative path are matched to files in the folder and uploaded as attachments.
  5. A link to a missing file is kept as text with a dead mark and listed.
  6. A file over 10 MB is skipped and listed; the total import limit is 2 GB.
  7. File names are decoded as UTF-8 and NFC normalized.
  8. Hidden files and folders starting with a dot are skipped.
- **Data:** uses `import_jobs` of PGS-064.
- **API and events:** `POST /api/import/markdown`; emits `import.completed`.
- **UI:** an import wizard with a drop zone and a report.
- **Repo placement:** `packages/core/src/import/markdown-folder.ts` (new).
- **Dependencies:** PGS-064.
- **Acceptance:**
  - [ ] Folders become pages.
  - [ ] Dead links are listed.
  - [ ] Dot files are skipped.
- **Test plan:** fixture tree test; front matter test; large file test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our mapping rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic file names are NFC normalized; direction is detected per block after import.

### PGS-381 [ ] Notion export import

- **Parent / sub-features:** parent PGS-064. Children .1 zip, .2 databases, .3 links.
- **What it does:** A Notion export in Markdown and CSV becomes pages and databases.
- **Rules and edge cases:**
  1. The zip is read as given; the 32 hex character suffixes in names are removed and kept as source ids for link mapping.
  2. A CSV next to a folder of the same name becomes a database with the rows as pages.
  3. Column types are guessed by values: dates, numbers, checkboxes and selects; the guess is shown in the report for change.
  4. Internal links between exported pages are rewritten using the source ids.
  5. Callouts, toggles and columns map to our block kinds; unsupported blocks become a quote block with the source kind named.
  6. Comments are not in the export and the report says so.
  7. Page icons and covers in the export are imported when present.
  8. Empty database cells stay empty and are not set to a default.
- **Data:** uses `import_jobs`.
- **API and events:** `POST /api/import/notion`; emits `import.completed`.
- **UI:** a wizard with a mapping preview.
- **Repo placement:** `packages/core/src/import/notion.ts` (new).
- **Dependencies:** PGS-064, lane 03.
- **Acceptance:**
  - [ ] Links are rewritten by source id.
  - [ ] Unsupported blocks keep the kind name.
  - [ ] Types guessed are shown.
- **Test plan:** export fixture; link rewrite test; type guess test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our mapping rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Select options in Arabic keep their text; column order mirrors in tables.

### PGS-382 [ ] Obsidian vault import

- **Parent / sub-features:** parent PGS-064. Children .1 wikilinks, .2 embeds, .3 properties.
- **What it does:** An Obsidian vault becomes pages with links kept intact.
- **Rules and edge cases:**
  1. Wikilinks with an alias and a heading or block target are parsed and mapped to our link kinds.
  2. A link to a note by name is resolved by the shortest unique path, with ambiguous names listed.
  3. Embeds of notes and images become embed blocks and image blocks.
  4. Properties in front matter map as in PGS-380, with list values to multi select.
  5. Canvas files are listed as skipped here and handled by the canvas import in lane 05.
  6. Tags inside text become tag objects through PGS-360.
  7. Plugin specific syntax is kept as plain text and counted in the report.
  8. The vault config folder is skipped.
- **Data:** uses `import_jobs`.
- **API and events:** `POST /api/import/obsidian`; emits `import.completed`.
- **UI:** a wizard with an ambiguity list.
- **Repo placement:** `packages/core/src/import/obsidian.ts` (new).
- **Dependencies:** PGS-064, PGS-380.
- **Acceptance:**
  - [ ] Ambiguous names are listed.
  - [ ] Canvas files are skipped with a note.
  - [ ] Plugin syntax is counted.
- **Test plan:** vault fixture; ambiguity test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our mapping rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Link targets in Arabic compare by normalized form from PGS-361.

### PGS-383 [ ] Logseq graph import

- **Parent / sub-features:** parent PGS-064. Children .1 outline, .2 refs, .3 journals.
- **What it does:** A Logseq graph becomes pages whose bullets are blocks.
- **Rules and edge cases:**
  1. Each bullet becomes a block, and indentation becomes nesting with a depth limit of 12.
  2. Block references by uuid are rewritten to our block links and the uuids are kept as source ids.
  3. Journal files named by date become daily pages with that date.
  4. Properties on a bullet map to block properties when supported, else to text.
  5. Queries are kept as code blocks marked as source queries and are not run.
  6. Page properties at the top map as front matter.
  7. Whiteboard files are skipped here and listed.
  8. Plugin data folders are skipped.
- **Data:** uses `import_jobs`.
- **API and events:** `POST /api/import/logseq`; emits `import.completed`.
- **UI:** a wizard.
- **Repo placement:** `packages/core/src/import/logseq.ts` (new).
- **Dependencies:** PGS-064, PGS-132.
- **Acceptance:**
  - [ ] Block refs are rewritten.
  - [ ] Journals map by date.
  - [ ] Queries are not run.
- **Test plan:** graph fixture; ref rewrite test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our mapping rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Journal dates parse from the file name regardless of locale.

### PGS-384 [ ] Evernote and HTML import

- **Parent / sub-features:** parent PGS-064. Children .1 enex, .2 html, .3 clean.
- **What it does:** Evernote export files and saved HTML pages become pages.
- **Rules and edge cases:**
  1. Each note in an export file becomes one page with its title, created time and tags.
  2. Note content is cleaned: scripts, styles and tracking images are removed.
  3. Embedded images in base64 become attachments with a size limit of 10 MB each.
  4. A web clipping keeps its source address as a property.
  5. HTML tables become tables, and nested tables over 2 levels become text.
  6. Unsafe attributes such as event handlers are stripped.
  7. A notebook stack becomes a parent page.
  8. The import reports counts of notes, attachments and removed elements.
- **Data:** uses `import_jobs`.
- **API and events:** `POST /api/import/enex`, `POST /api/import/html`; emits `import.completed`.
- **UI:** a wizard.
- **Repo placement:** `packages/core/src/import/enex.ts` (new).
- **Dependencies:** PGS-064.
- **Acceptance:**
  - [ ] Scripts are removed.
  - [ ] Images become attachments.
  - [ ] Counts are reported.
- **Test plan:** sanitizer test; image test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our mapping rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** HTML dir attributes are kept when valid; lang is read from the note.

### PGS-385 [ ] Import report and rollback

- **Parent / sub-features:** parent PGS-064. Children .1 report, .2 rollback, .3 retry.
- **What it does:** Every import ends with a report and can be rolled back as a whole.
- **Rules and edge cases:**
  1. The report lists counts of pages, attachments, links rewritten and items skipped, with reasons.
  2. Each skipped item has a source path and a reason code from a fixed list.
  3. Rollback removes every page and attachment created by the job, within 7 days of the import.
  4. Rollback is refused for pages edited since the import unless the person confirms with the count of edited pages.
  5. A failed job rolls back automatically and the report says so.
  6. Retry re-runs only failed items.
  7. The report can be downloaded as CSV.
  8. Reports are kept 30 days.
- **Data:** `import_jobs.report_json`, `rolled_back_at`.
- **API and events:** `POST /api/import/[id]/rollback`; emits `import.rolled_back`.
- **UI:** a report page with actions.
- **Repo placement:** `apps/web/src/components/import/ImportReport.tsx` (new).
- **Dependencies:** PGS-064, PGS-380 to PGS-384.
- **Acceptance:**
  - [ ] Rollback removes created pages.
  - [ ] Edited pages need confirm.
  - [ ] Reports are kept 30 days.
- **Test plan:** rollback test; edited page test; retention test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our mapping rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark so Arabic opens correctly in common sheet tools.
