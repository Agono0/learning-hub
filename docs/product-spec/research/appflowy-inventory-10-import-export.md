# AppFlowy Feature Inventory - Chunk 10: Import / Export

Scope: user-facing data import and export. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- D-NOTION: https://docs.appflowy.io/docs/guides/import-from-notion.md
- D-IMPORTERS: https://docs.appflowy.io/docs/appflowy/community/appflowy-mentorship-program/mentorship-2022/mentee-projects/importers (2022 mentorship doc; flagged older)
- T-MENTEE: https://docs.appflowy.io/docs/appflowy/community/appflowy-mentorship-program/mentorship-2022/mentee-projects/templates (2022; flagged older)
- G4: https://appflowy.com/guide/v0-11-1-v0-12-0-new-features
- G-BACKUP: https://appflowy.com/guide/back-up-your-data
- B-WEB: https://appflowy.com/blog/appflowy-updates-web-real-time-editing-mentions-gpt-5-and-more
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md

## 1. Import

### 1.1 Notion import (web flow)

- Behavior/UX: Export the Notion workspace as a zip from Notion's settings, then on AppFlowy's comparison page click "Import from Notion", drop the zip, wait for upload; an email arrives when the import finishes; data lands in a newly created workspace named after the zip file. Renaming the zip beforehand controls the workspace name. Very large workspaces (20GB+) are supported, with the importer running in the background and enterprise migration assistance available on contact. Status: verified. Sources: D-NOTION, G4 (import section).
- Data-model hint: Verified as documented for the pipeline shape (D-IMPORTERS, flagged older): Notion exports decompose into markdown files plus asset folders (and CSV + markdown for databases); the importer maps Notion pages/subpages to AppFlowy page trees, boards to boards, calendars to calendars, databases (CSV) plus row pages (markdown) to grids with linked row content, and runs large imports in the background with incomplete-import/duplicate handling.
- Proposed test: A Notion export containing a nested page tree, a database with row pages, and images imports with hierarchy, row content, and images intact; the workspace name equals the zip name.

### 1.2 CSV and Markdown import

- Behavior/UX: CSV import for database/grid content exists (documented as already supported in 2022). Markdown import supports elements including code blocks and images; the editor exposes markdown-to-document conversion with custom parsers mapping markdown syntax to node types. An "Import from AppFlowy" entry appears in the guide navigation (importing AppFlowy exports back in). Status: verified as documented (D-IMPORTERS, T-MENTEE, both flagged older); current in-app import panel contents unknown.
- Data-model hint: Verified as documented (D-IMPORTERS): custom parsers let integrators define how a markdown construct becomes a specific node type, i.e. import is a pluggable syntax-to-node mapping.
- Proposed test: Importing a CSV produces a grid with typed columns; importing markdown with a code fence and an image yields a code block and an image block, not raw text.

### 1.3 Workspace zip import

- Behavior/UX: An exported AppFlowy workspace zip can be imported back as a new workspace; self-hosters can use this to duplicate workspaces with built-in templates. Template ZIP import recreates the original structure with content (chunk 5). Status: verified. Sources: B-WEB, T-MENTEE (flagged older).
- Data-model hint (proposal): the same archive format serves backup, template, and workspace-duplication flows, with a config describing structure (config.json per T-MENTEE).
- Proposed test: Importing a workspace zip creates a separate workspace; edits in the copy do not affect the original.

## 2. Export

### 2.1 Page export as PDF

- Behavior/UX: "Export as PDF" in the page menu of any document or database page renders the current page content (text, images, embedded blocks) into a formatted PDF; the export reflects the page as shown, including active filters or view settings on database pages. Status: verified. Source: G4 (export section), CL (v0.11.1).
- Data-model hint (proposal): server- or client-side render of the current view state to PDF.
- Proposed test: A database page exported with a filter active shows only filtered rows in the PDF.

### 2.2 Document export as Markdown / JSON

- Behavior/UX: Exporting a document as .json or .md is documented (2022); later releases expanded markdown export coverage ("exporting more content to markdown"). Status: verified as documented (T-MENTEE, flagged older; CL v0.8.4).
- Data-model hint (proposal): export walks the document node tree, serializing each block type to markdown or JSON.
- Proposed test: A document with nested lists, a code block, and an image exports to markdown that re-imports losslessly.

### 2.3 Database export as CSV

- Behavior/UX: Exporting a database as .csv is documented (2022). Status: verified as documented (T-MENTEE, flagged older). Currency not re-confirmed by a recent source.
- Data-model hint (proposal): rows serialized with formatted cell values per the TypeOption formatting described in chunk 2.
- Proposed test: A grid with dates and selects exports a CSV whose cells match the formatted display values.

### 2.4 Workspace backup export

- Behavior/UX: Full workspace export as zip including pages, databases, and files; owner-only; email delivery for cloud, in-app for local/vault. See chunk 9 section 3. Status: verified. Source: G-BACKUP.

### 2.5 Asset export in templates

- Behavior/UX: Template export includes assets (e.g. images) when exporting a document (2022 design). Status: verified as documented (T-MENTEE, flagged older).
- Proposed test: An exported template zip contains referenced image files, not just links.

## 3. Gaps and unknowns

- Current in-app Import panel options (which sources are offered today: Notion, markdown, CSV, AppFlowy zip): the 2022 doc lists page/board/calendar/database/workspace from Notion; no current page observed enumerates the panel. Status: unknown.
- Export formats beyond PDF/Markdown/JSON/CSV/zip (e.g. HTML): unknown.
- Import from tools other than Notion (e.g. Obsidian, Evernote, Google Docs): not mentioned in observed official sources: unknown.
- Whether CSV export covers board/calendar views or only grid: unknown.
- Self-serve restore/import of a backup zip into the same workspace (vs new workspace): unknown (chunk 9 section 3.2).
