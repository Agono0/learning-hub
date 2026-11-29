# 03.29 Conversion and interop details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-02-databases-views.md` (database concepts, ideas), `../research/notion-inventory-01-databases.md` (turn-into concepts, ideas).

These entries expand DBS-090 (convert in-page table to database, short entry) into the full conversion family. Every conversion is one undoable step, keeps the original in trash per DBS-226, and reports what mapped and what was lost (DBS-383).

### DBS-374 Convert simple table to database

- **Parent / sub-features:** DBS-090. Children: DBS-375, DBS-376, BLK-048.
- **What it does:** an in-page simple table becomes a real database inline in the same spot.
- **Rules and edge cases:**
  1. Trigger: the table block's menu offers "Turn into database" (proposal; one click, no wizard).
  2. The header row becomes properties; the first column becomes the title property; remaining rows become rows (proposal; pinned mapping).
  3. Property types come from DBS-375's guessing; the guess report shows immediately after conversion with one-click fixes (proposal).
  4. The original table block moves to trash (30 days per DBS-090, pinned) so conversion is recoverable beyond undo.
  5. The new database lives at the table's position as an inline database view block (BLK-074 family, pinned) pointing at a new source database (proposal).
  6. Conversion inside a synced block, a template or a locked page is refused with the matching hint (proposal; BLK-061 and DBS-191 family rules).
- **Data:** new migration, number assigned at implementation: none beyond the standard database and row tables (the conversion creates ordinary rows).
- **API and events:** `convertTableToDatabase(blockId)` (proposal, core); standard creation events.
- **UI:** menu item, guess report, result view.
- **Repo placement:** core `packages/core/src/databases/convert.ts` (new), web menu (new), tests (new).
- **Dependencies:** BLK-048, BLK-061, BLK-074, DBS-001, DBS-090, DBS-191, DBS-226, DBS-375, DBS-383.
- **Acceptance:**
  - [ ] Header-to-properties mapping test.
  - [ ] Trash retention and restore test.
  - [ ] Refusal contexts test.
- **Test plan:** unit; UI.
- **Sources:** conversion concept per `appflowy-inventory-02-databases-views.md` (verified as concept); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic headers become property names unchanged; the report localizes.

### DBS-375 Type guessing on conversion and import

- **Parent / sub-features:** DBS-374. Children: DBS-180 (import cousin).
- **What it does:** each column's cell values vote on the property type.
- **Rules and edge cases:**
  1. Detection order: checkbox (exact "true/false/checked" set), number (all parseable, one decimal style), date (the DBS-117 family formats), select (20 or fewer distinct values and all under 30 characters, proposal thresholds), URL (all valid URLs), else text (proposal; first match wins, thresholds pinned as fixtures).
  2. A column with mixed types (over 20 percent non-matching cells, proposal) falls back to text with the non-matching cells listed in the report (proposal; guessing never drops data).
  3. Guessing never invents relations or formulas (proposal; those are human decisions).
  4. Empty columns become text properties named by their header (proposal).
  5. Arabic content: Arabic numerals (Eastern Arabic digits) parse as numbers; Arabic dates in supported formats parse as dates (proposal fixtures; the digit normalization is shared with the DBS-117 family parsing).
- **Data:** none.
- **API and events:** guess results ride the conversion response.
- **UI:** the guess report with per-column type pickers.
- **Repo placement:** core `packages/core/src/databases/typeGuess.ts` (new), fixtures (new).
- **Dependencies:** DBS-020, DBS-117, DBS-180, DBS-374.
- **Acceptance:**
  - [ ] Detection order fixtures pass.
  - [ ] Mixed-type fallback test with the report listing.
  - [ ] Eastern Arabic digit fixture.
- **Test plan:** fixture-based unit tests.
- **Sources:** type guessing concept per `notion-inventory-01-databases.md` (ideas); thresholds proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** rule 5 is the Arabic fixture.

### DBS-376 Reverse: database view to simple table snapshot

- **Parent / sub-features:** DBS-090. Children: DBS-374, BLK-048.
- **What it does:** freeze a database view's current contents as a plain in-page table.
- **Rules and edge cases:**
  1. The snapshot copies visible rows and visible properties in the current sort and filter state (proposal; what you see is what freezes).
  2. Values flatten to text per the property display pipeline (DBS-357 rule 1 pattern); relations render as comma-separated titles; rollups as their current values (proposal; pinned flattening rules).
  3. The snapshot is dead: no live link back to the database remains (proposal; the name "snapshot" is deliberate and the confirm dialog says so).
  4. The database itself is untouched (proposal; this is export-to-page, not deletion).
  5. Row cap: over 200 rows the dialog warns and offers CSV export instead (proposal; BLK-048's simple-table size posture).
- **Data:** none.
- **API and events:** `snapshotViewToTable(viewId)` (proposal, core).
- **UI:** view menu item, confirm dialog.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-048, DBS-090, DBS-357.
- **Acceptance:**
  - [ ] Flattening rules per property type tested.
  - [ ] Dead-link test (later database edits do not touch the table).
  - [ ] 200-row warning test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the snapshot table carries the page's direction.

### DBS-377 Convert database row to page

- **Parent / sub-features:** DBS-090. Children: DBS-306 (row page cousin).
- **What it does:** a row becomes a standalone page; the database keeps a link.
- **Rules and edge cases:**
  1. The row's title becomes the page title; the row page's body content (DBS-306 family) becomes the page body (proposal).
  2. The original row stays in the database with its property values intact and gains a "converted to page" marker linking the new page (proposal; no data loss, no silent row deletion).
  3. Property values do NOT copy onto the page (proposal; pages have no properties; the marker preserves the database-side record).
  4. Comments on the row page move with the content (BLK-317 family, proposal).
  5. Undo reverses the split: the page goes to trash, the marker clears (proposal).
- **Data:** the marker on the row (a link property value or a system field, proposal; decided at implementation, recorded).
- **API and events:** `convertRowToPage(rowId)` (proposal, core).
- **UI:** row menu item, marker chip.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-317, DBS-090, DBS-306.
- **Acceptance:**
  - [ ] Marker and link test.
  - [ ] Undo reversal test.
  - [ ] Comment migration test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** marker text localizes.

### DBS-378 Convert page to database row

- **Parent / sub-features:** DBS-090. Children: DBS-377.
- **What it does:** a standalone page becomes a row in a chosen database.
- **Rules and edge cases:**
  1. The user picks the target database; the page title becomes the title property; the page body becomes the row page body (proposal; inverse of DBS-377, pinned symmetry).
  2. Other properties start empty and the conversion report says so (proposal; no guessing from page content).
  3. The original page moves to trash (30 days, DBS-226 rules, pinned); links to the page redirect to the row page (proposal; the redirect map lives with trash handling, verify at implementation).
  4. A page with sub-pages refuses conversion until the sub-pages move (proposal; rows have no sub-pages in the page sense; sub-items per DBS-263 are a separate concept).
  5. Permissions: converting into a locked database (DBS-251) requires structure-admin (proposal; DBS-254's family).
- **Data:** redirect map entry (verify storage at implementation, `unknown`).
- **API and events:** `convertPageToRow(pageId, databaseId)` (proposal, core).
- **UI:** page menu item, database picker, report.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-090, DBS-226, DBS-251, DBS-254, DBS-263, DBS-306.
- **Acceptance:**
  - [ ] Redirect test.
  - [ ] Sub-page refusal test.
  - [ ] Locked-database permission test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none beyond standard localization.

### DBS-379 Move rows between databases

- **Parent / sub-features:** DBS-090. Children: DBS-380 (copy cousin).
- **What it does:** selected rows move to another database with property mapping.
- **Rules and edge cases:**
  1. The mapping dialog pairs source properties to target properties by name and type; unmatched source values either drop (listed in the report) or map to a new text property (user choice per unmatched property, proposal).
  2. Type mismatches convert where lossless (text to title, number to text); lossy mismatches (select to number) require the user's explicit per-property confirmation (proposal; the report shows what will change).
  3. Relations to the source database rewire only when the target has a matching relation property; otherwise they flatten to text titles with a report entry (proposal).
  4. The move is one transaction per row batch (100 rows, proposal) and undoable as one step; the source rows leave no tombstones beyond the undo record and trash entry (DBS-226 family).
  5. Moving rows into a database with required properties (DBS-223 family) fills empties with the property default or flags them in the report when no default exists (proposal).
- **Data:** none beyond rows.
- **API and events:** `moveRows(rowIds, targetDatabaseId, mapping)` (proposal, core).
- **UI:** the mapping dialog, progress (DBS-176 family), report.
- **Repo placement:** core (new), web dialog (new), tests (new).
- **Dependencies:** DBS-090, DBS-176, DBS-223, DBS-226, DBS-380, DBS-383.
- **Acceptance:**
  - [ ] Lossless versus lossy mapping tests.
  - [ ] Relation rewiring and flattening tests.
  - [ ] Single undo step test for a 250-row move.
- **Test plan:** unit; UI.
- **Sources:** move concepts per `notion-inventory-01-databases.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the mapping dialog mirrors; property names match in both languages.

### DBS-380 Copy rows across databases

- **Parent / sub-features:** DBS-379. Children: DBS-078 (duplication cousin).
- **What it does:** like DBS-379 but the source rows stay.
- **Rules and edge cases:**
  1. Same mapping dialog and rules as DBS-379 (pinned); the difference is the source rows remain untouched.
  2. Copied rows get new ids and fresh created/updated timestamps (DBS-078 rule family, pinned).
  3. Row page bodies copy with their comments stripped (DBS-078 comment rule cousin, proposal; comments belong to the original context).
  4. Sub-items copy only when their parents are also in the selection; otherwise they stay behind and the report lists the separation (proposal; DBS-369's family).
  5. Blocked-by relations (DBS-364) copy only within the selection for the same reason (proposal).
- **Data:** none.
- **API and events:** `copyRows(...)` with the same mapping payload (proposal).
- **UI:** the same dialog with a Move or Copy choice.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-078, DBS-090, DBS-364, DBS-369, DBS-379.
- **Acceptance:**
  - [ ] Source-untouched test.
  - [ ] Sub-item separation report test.
  - [ ] New-id freshness test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none beyond standard localization.

### DBS-381 Bulk conversion of rows to cards (deck interop)

- **Parent / sub-features:** DBS-090. Children: LRN lane (decks and cards live there, coordinate).
- **What it does:** database rows become flashcards in a deck.
- **Rules and edge cases:**
  1. The user picks two properties as front and back; each selected row becomes a card (proposal; the LRN lane owns the card model, this entry owns the row-side mapping).
  2. The card links back to its row (proposal; editing the row updates the card content on next sync of the LRN lane's derivation, coordinate).
  3. Rows with empty front or back properties are skipped and listed in the report (proposal).
  4. The operation is a batch with the DBS-176 progress family; over 500 rows requires confirmation (proposal).
  5. Deleting the source rows later does not delete the cards (proposal; cards decouple after creation, the link is informational).
- **Data:** the card-to-row link (LRN lane schema, unknown there).
- **API and events:** the LRN lane's card creation API (coordinate; `unknown` exact path).
- **UI:** row selection action, property pickers, report.
- **Repo placement:** core mapping (new), LRN lane for card storage (coordinate), tests (new).
- **Dependencies:** DBS-090, DBS-176, LRN lane, BLK-080.
- **Acceptance:**
  - [ ] Mapping and skip-listing tests.
  - [ ] Decoupling test (row deletion leaves cards).
- **Test plan:** unit; integration with the LRN lane contract.
- **Sources:** flashcard concepts per `brilliant-inventory-01-assessment.md` (ideas only, proprietary source); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic fronts and backs render per the LRN lane's card rules.

### DBS-382 Conversion undo and trash retention

- **Parent / sub-features:** DBS-090. Children: DBS-226, DBS-374 to DBS-381.
- **What it does:** every conversion in this file shares one undo and retention contract.
- **Rules and edge cases:**
  1. Every conversion is one undo step regardless of row count (proposal; pinned across DBS-374 to DBS-381).
  2. Originals land in trash for 30 days where the conversion replaces something (table, page, rows); restoration returns the original AND removes the converted artifact, with a confirm naming both (proposal).
  3. Restoring over a since-modified artifact (the database gained rows after conversion) keeps both and warns (proposal; the BLK-333 conflict posture: never silent loss).
  4. Undo and trash are independent paths: undo works in-session; trash works across sessions (proposal; both tested per conversion).
  5. Conversions record in the database activity log (DBS-259) where a database is involved (proposal).
- **Data:** none beyond trash records.
- **API and events:** standard undo and trash events.
- **UI:** the restore confirm variants.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-090, DBS-226, DBS-259, DBS-374 to DBS-381, BLK-333.
- **Acceptance:**
  - [ ] One-step undo per conversion type.
  - [ ] Restore-versus-modified test.
  - [ ] Activity log entries test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** dialogs localize and mirror.

### DBS-383 The conversion report

- **Parent / sub-features:** DBS-090. Children: DBS-374 to DBS-381 (producers), BLK-322 (report cousin).
- **What it does:** every conversion ends with a structured account of what happened.
- **Rules and edge cases:**
  1. Shape: `{ mapped: [...], guessed: [...], dropped: [...], skipped: [...], warnings: [...] }` with per-item detail and counts (proposal; one shape for all conversions, aligned with BLK-322's import/export report).
  2. The report shows as a dismissible panel after the conversion with jump links to affected rows or blocks (proposal).
  3. Dropped and skipped items always list individually, never only as counts (proposal; loss is always enumerable).
  4. The report copies to clipboard as text for support (BLK-322 rule 4 pattern, pinned).
  5. Reports are not stored (proposal; recomputed only at conversion time, same as BLK-322 rule 5).
- **Data:** the report shape (in core).
- **API and events:** report in every conversion response.
- **UI:** the report panel.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-090, DBS-374 to DBS-381, BLK-322.
- **Acceptance:**
  - [ ] Per-kind enumeration test.
  - [ ] Jump links test.
  - [ ] Clipboard form test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the panel localizes and mirrors.
