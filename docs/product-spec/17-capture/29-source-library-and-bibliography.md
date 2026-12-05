# 17.29 Source library and bibliography

**Status:** reachable - `packages/core/src/capture/sources.ts` exists and the import graph reaches it; `packages/core/tests/capture-sources.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the source library, notes, bibliography export, quote bank, status, links and import. Core capture is 17.1 to 17.16.

### REF-001 Source library

- **Parent / sub-features:** REF-000 sources. Children REF-002 to REF-008.
- **What it does:** A library lists every source with metadata, captures and notes attached.
- **Rules and edge cases:**
  1. A source is a document, link or book.
  2. Metadata follows CIT-002.
  3. Attached items list on the source page.
  4. Search and sort by author, year, title.
  5. Duplicates detected by URL key or hash.
  6. Works offline.
- **Data:** `sources`, migration `076` (placeholder).
- **API and events:** none.
- **UI:** a source list.
- **Repo placement:** `packages/core/src/capture/sources.ts` (new), tests `packages/core/tests/sources.test.ts` (new)
- **Dependencies:** CIT-002, BKL-005
- **Acceptance:**
  - [ ] Metadata fields.
  - [ ] Attached items.
  - [ ] Dupes detected.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### REF-002 Source notes

- **Parent / sub-features:** REF-001.
- **What it does:** A source can hold a note about its quality and relevance, separate from highlights.
- **Rules and edge cases:**
  1. Free text.
  2. Rating is optional and stars are not used; labels are.
  3. Shown on the source page.
  4. Exported with the source.
  5. Never shared unless chosen.
  6. Searchable.
- **Data:** source row.
- **API and events:** none.
- **UI:** a source note.
- **Repo placement:** `packages/core/src/capture/source-note.ts` (new), tests `packages/core/tests/source-note.test.ts` (new)
- **Dependencies:** REF-001
- **Acceptance:**
  - [ ] Free text.
  - [ ] Label not stars.
  - [ ] Not shared by default.
  - [ ] Searchable.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### REF-003 Bibliography export

- **Parent / sub-features:** REF-001.
- **What it does:** Sources export as a bibliography in plain text and a simple structured file.
- **Rules and edge cases:**
  1. Formats: plain list and a structured JSON.
  2. Missing fields are blank.
  3. Sorted by author text.
  4. Filters apply.
  5. A note says formats are approximate.
  6. UTF-8.
- **Data:** none.
- **API and events:** `GET /api/sources/export`.
- **UI:** an export action.
- **Repo placement:** `packages/core/src/capture/bibliography.ts` (new), tests `packages/core/tests/bibliography.test.ts` (new)
- **Dependencies:** CIT-003
- **Acceptance:**
  - [ ] Two formats.
  - [ ] Blanks kept.
  - [ ] Approx note.
  - [ ] UTF-8.
- **Test plan:** unit.
- **Sources:** citation style exactness unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### REF-004 Quote bank

- **Parent / sub-features:** REF-001.
- **What it does:** All quotes from all sources list in one searchable view with their citations.
- **Rules and edge cases:**
  1. Quotes are highlights with source.
  2. Filter by source and tag.
  3. Copy with citation.
  4. Jump to the source.
  5. Counts shown.
  6. Arabic fold search.
- **Data:** derived.
- **API and events:** none.
- **UI:** a quote list.
- **Repo placement:** `packages/core/src/capture/quotes.ts` (new), tests `packages/core/tests/quotes.test.ts` (new)
- **Dependencies:** ARV-001, CIT-001
- **Acceptance:**
  - [ ] Quotes listed.
  - [ ] Filters.
  - [ ] Copy with citation.
  - [ ] Jump.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic fold search.

### REF-005 Reading status of sources

- **Parent / sub-features:** REF-001.
- **What it does:** Sources carry a status: to read, reading, done, dropped.
- **Rules and edge cases:**
  1. Four statuses.
  2. Change is one action.
  3. Counts per status.
  4. Filter by status.
  5. Status syncs.
  6. Status names are text.
- **Data:** status field.
- **API and events:** none.
- **UI:** a status chip.
- **Repo placement:** `packages/core/src/capture/source-status.ts` (new), tests `packages/core/tests/source-status.test.ts` (new)
- **Dependencies:** REF-001
- **Acceptance:**
  - [ ] Four statuses.
  - [ ] Filter.
  - [ ] Syncs.
  - [ ] Text names.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### REF-006 Source links between items

- **Parent / sub-features:** REF-001.
- **What it does:** Two sources can be linked as related, with a note on why.
- **Rules and edge cases:**
  1. Links are two way.
  2. Note is optional.
  3. Shown on both pages.
  4. Deleting a source removes its links.
  5. Max 20 links per source.
  6. Keyboard friendly picker.
- **Data:** `source_links`.
- **API and events:** none.
- **UI:** a link picker.
- **Repo placement:** `packages/core/src/capture/source-links.ts` (new), tests `packages/core/tests/source-links.test.ts` (new)
- **Dependencies:** REF-001
- **Acceptance:**
  - [ ] Two way.
  - [ ] Notes.
  - [ ] Delete cleans.
  - [ ] Max 20.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### REF-007 Import sources from a list file

- **Parent / sub-features:** REF-001.
- **What it does:** A file of references (plain text lines or BibTeX like) imports into the library with a preview.
- **Rules and edge cases:**
  1. Parser handles simple fields only.
  2. Preview lists parsed and failed rows.
  3. Duplicates skipped.
  4. No credentials needed.
  5. Large files in the background.
  6. Quarantined vendor formats are not used.
- **Data:** import job.
- **API and events:** event `capture.sources_imported`.
- **UI:** an import wizard.
- **Repo placement:** `packages/core/src/capture/sources-import.ts` (new), tests `packages/core/tests/sources-import.test.ts` (new)
- **Dependencies:** FDV-007
- **Acceptance:**
  - [ ] Simple parser.
  - [ ] Preview.
  - [ ] Dupes skipped.
  - [ ] Failures listed.
- **Test plan:** fixture.
- **Sources:** QUARANTINE.md (read).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### REF-008 Source evidence table

- **Parent / sub-features:** REF-001.
- **What it does:** A table lists source features with state and tests.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Tests named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/capture/source-evidence.ts` (new), tests `packages/core/tests/source-evidence.test.ts` (new)
- **Dependencies:** REF-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Tests.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
