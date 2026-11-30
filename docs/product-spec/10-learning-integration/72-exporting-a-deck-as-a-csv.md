# 10.72 Exporting a deck as a CSV

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the spreadsheet door out: a deck's cards as a plain CSV a person can open, edit and re-import. The native archive and Anki export are DKC-007's family; CSV import is `71-importing-cards-from-a-csv.md` (CIM-001's family).

Read in the tree before writing:

- DKC-007 owns the native archive and the Anki package; neither opens in a spreadsheet. The CSV shape here is the exact mirror of CIM-001's import mapping, so the round trip is lossless for the fields it carries.

### CXE-001 The learner can export a deck as a CSV with the same column mapping the CSV import reads

- **Parent / sub-features:** root of 10.72. Children CXE-002 (what the file never carries), CXE-003 (the round trip).
- **What it does:** The deck menu's export offers CSV beside the native and Anki shapes (DKC-007's family); the file carries one row per card with front, back, tags and the extra field, in the import's mapping.
- **Rules and edge cases:**
  - 1. The columns are exactly CIM-001's mapping - front, back, optional tags, optional extra - with a stated header row, because an export the import cannot read back is a one-way door sold as a round trip.
  - 2. The file is RFC 4180 with a byte order mark, and Arabic text opens correctly in the common spreadsheet tools, per the export family's encoding rule, tested with a comma, a quote, a newline and Arabic content.
  - 3. One row per card in the deck's stated order, with no paging cap silently applied, because a truncated export that says nothing is data loss wearing a progress bar.
  - 4. The filename carries the deck's name as written, including Arabic, per the export family's keep-the-user's-words rule (XAR-004's family).
  - 5. A test exports a deck with commas, quotes, newlines and Arabic, and asserts the file parses back to the same fields.
  - 6. A test asserts the filename and the header row.
- **Data:** reads `cards` for the deck; no new storage.
- **API and events:** the export read path. Event `deck.csv_exported` with the row count.
- **UI:** the CSV choice in the deck's export menu with its stated scope.
- **Repo placement:** core `packages/core/src/csv-import/` (`new`, shared with CIM-001), tests (`new`).
- **Dependencies:** DKC-007, CIM-001, XAR-004.
- **Acceptance:**
  - [ ] Import-compatible columns with a header.
  - [ ] RFC 4180 plus BOM, Arabic-safe.
  - [ ] Full deck, stated order, honest filename.
- **Test plan:** a round-parse test; a filename test.
- **Sources:** our design.
- **Baseline:** `[ ]` no CSV export exists; DKC-007 owns the archive shapes.
- **Arabic and RTL:** The menu and scope words are translated; the file's content keeps its scripts.

### CXE-002 The CSV carries content only: no scheduling state, no media bytes, no history, and the menu says so before the download

- **Parent / sub-features:** CXE-001. Children CXE-002.1 (the exclusions), CXE-002.2 (the statement).
- **What it does:** The CSV export states plainly, on the menu and in the file's header comment row where supported, that it carries card content only; scheduling, media and review history live in the native archive.
- **Rules and edge cases:**
  - 1. No `due`, `state`, `learningStep` or `revlog` data appears, because a spreadsheet column of scheduler internals invites edits that no import honors, and the native archive (DKC-007.1's family) owns history.
  - 2. Media references export as the stored filename or marker text in the field, never as base64 dumps, because a CSV of megabyte strings is not a spreadsheet, it is an accident.
  - 3. The menu line states the exclusion in one sentence before the download starts, per the stated-contents discipline, because the learner who wanted their intervals deserves to learn where they live before, not after.
  - 4. Cards whose content exceeds the CSV-comfortable size still export fully, with the size visible in the summary, because silent truncation is the one sin worse than a big file.
  - 5. A test exports a deck with media and history and asserts neither appears, with the menu statement shown.
  - 6. A test exports a large card and asserts completeness.
- **Data:** no new storage.
- **API and events:** covered by CXE-001's event.
- **UI:** the menu's scope line and the export summary.
- **Repo placement:** core `packages/core/src/csv-import/` (`new`), tests (`new`).
- **Dependencies:** CXE-001, DKC-007.
- **Acceptance:**
  - [ ] Content only, stated.
  - [ ] Media as references.
  - [ ] No truncation.
- **Test plan:** an exclusion test; a completeness test.
- **Sources:** our design.
- **Baseline:** `[ ]` no export scope rules exist for CSV.
- **Arabic and RTL:** The scope line and summary are translated.

### CXE-003 Editing the CSV and re-importing it follows the ordinary re-import rules, and the export writes the `sourceKey` column when asked

- **Parent / sub-features:** CXE-001. Children CXE-003.1 (the key column), CXE-003.2 (the loop).
- **What it does:** An optional export toggle adds the per-card `sourceKey` column; a file carrying it re-imports as an update of the same cards per CIM-003's matching, completing a clean edit loop in a spreadsheet.
- **Rules and edge cases:**
  - 1. The key column is off by default and labeled as the re-import key, because most exports are for reading and the key column reads as noise to a human.
  - 2. With the column present, re-import behaves exactly as CIM-003: match by key, update content, keep scheduling, flag local edits, because the loop's rules must be the import's rules, not a second interpretation.
  - 3. Rows added in the spreadsheet (no key) import as new cards, per CIM-002's write path, because adding rows is the natural spreadsheet edit and must just work.
  - 4. A file with a key column whose keys belong to another workspace or deck is refused with a stated reason, because keys are scoped facts and a pasted column from elsewhere is a merge accident.
  - 5. A test exports with keys, edits, re-imports and asserts updates with preserved scheduling.
  - 6. A test imports foreign keys and asserts the stated refusal.
- **Data:** the optional key column; no new storage.
- **API and events:** covered by the import and export events.
- **UI:** the export toggle with its label.
- **Repo placement:** core `packages/core/src/csv-import/` (`new`), tests (`new`).
- **Dependencies:** CXE-001, CIM-001, CIM-002, CIM-003, CRD-001.
- **Acceptance:**
  - [ ] Optional, labeled key column.
  - [ ] The loop uses CIM-003's rules.
  - [ ] Foreign keys refused.
- **Test plan:** a loop test; a foreign-key test.
- **Sources:** our design.
- **Baseline:** `[ ]` no keyed export exists.
- **Arabic and RTL:** The toggle label is translated.
