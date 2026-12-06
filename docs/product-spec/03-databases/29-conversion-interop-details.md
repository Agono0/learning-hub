# 03.29 Conversion and interop details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-02-databases-views.md` (database concepts, ideas), `../research/notion-inventory-01-databases.md` (turn-into concepts, ideas).

These entries expand DBS-090 (convert in-page table to database, short entry) into the full conversion family. Every conversion is one undoable step, keeps the original in trash per DBS-226, and reports what mapped and what was lost (DBS-383).

### DBS-374 Convert simple table to database: triggers and guardrails

- **Parent / sub-features:** DBS-338 (owns the conversion mechanics, pinned). Children: DBS-375, BLK-048.
- **What it does:** where the action lives and when it refuses; the conversion itself follows DBS-338.
- **Rules and edge cases:**
  1. Trigger: the table block's menu offers "Turn into database" (proposal; one click, no wizard, per DBS-338's one-action rule).
  2. The result replaces the table block with a linked view to the new database (DBS-338 rule 3, pinned; the page keeps showing a grid in place).
  3. One undo step; the original table rests in trash 30 days (DBS-338 rule 4, pinned; DBS-382 owns the shared contract).
  4. Conversion inside a synced block, a template or a locked page is refused with the matching hint (proposal; BLK-061 and DBS-191 family rules; DBS-338 does not cover these contexts).
  5. After conversion the guess report (DBS-383) opens automatically, including the Conversion-notes listing when DBS-338 rule 5 fired (proposal).
- **Data:** none beyond DBS-338's.
- **API and events:** per DBS-338.
- **UI:** menu item, refusal hints, the auto-opened report.
- **Repo placement:** web menu (new), tests (new); mechanics per DBS-338.
- **Dependencies:** BLK-048, BLK-061, DBS-090, DBS-191, DBS-338, DBS-375, DBS-382, DBS-383.
- **Acceptance:**
  - [ ] Refusal contexts tested (synced block, template, locked page).
  - [ ] Auto-opened report test.
- **Test plan:** UI tests; mechanics tested in DBS-338.
- **Sources:** conversion concept per `appflowy-inventory-02-databases-views.md` (verified as concept); rules proposal.
- **Baseline:** [ ] no simple-table-to-database conversion: `packages/core/src/databases/convert.ts` converts a property type, and `apps/web/src/components/databases/DatabasePropertyConvert.tsx` is that flow.
- **Arabic and RTL:** Arabic headers become property names unchanged; the report localizes.

### DBS-375 Type guessing detail for conversion

- **Parent / sub-features:** DBS-374. Children: DBS-170 (owns the inference engine, pinned), DBS-180.
- **What it does:** the pinned thresholds and fixtures behind column type inference when there is no interactive mapping screen.
- **Rules and edge cases:**
  1. The inference engine is DBS-170's (pinned; one implementation). This entry pins the parts DBS-170 leaves open, because one-click conversion (DBS-338) has no mapping screen for the user to confirm in.
  2. Detection order per column: checkbox, number, date, select, url, email, phone, else text (proposal; first match wins).
  3. Thresholds: select requires 20 or fewer distinct values each under 30 characters; number requires all cells parseable with one decimal style; dates per the DBS-117 family formats (proposal; pinned as fixtures).
  4. Unconvertible cells in a guessed-typed column move to the Conversion notes text property with their original text (DBS-338 rule 5, pinned); the DBS-383 report lists them individually.
  5. Guessing never invents relations or formulas (proposal; those are human decisions).
  6. Arabic content: Eastern Arabic digits parse as numbers; Arabic dates in supported formats parse as dates (proposal fixtures; digit normalization shared with the DBS-117 family parsing).
- **Data:** none.
- **API and events:** guess results ride the conversion response.
- **UI:** none itself (the report is DBS-383).
- **Repo placement:** core `packages/core/src/databases/typeGuess.ts` (new, shared with DBS-170), fixtures (new).
- **Dependencies:** DBS-020, DBS-117, DBS-170, DBS-180, DBS-338, DBS-374, DBS-383.
- **Acceptance:**
  - [ ] Detection order and threshold fixtures pass.
  - [ ] Conversion-notes listing test.
  - [ ] Eastern Arabic digit fixture.
- **Test plan:** fixture-based unit tests.
- **Sources:** type guessing concept per `notion-inventory-01-databases.md` (ideas); thresholds proposal.
- **Baseline:** [ ] no type guessing for a table conversion: there is no table conversion.
- **Arabic and RTL:** rule 6 is the Arabic fixture.

### DBS-376 Reverse conversion: snapshot flattening detail

- **Parent / sub-features:** DBS-339 (owns the snapshot mechanics, pinned). Children: BLK-048.
- **What it does:** the per-property flattening rules and dialog behavior behind DBS-339's snapshot.
- **Rules and edge cases:**
  1. The snapshot copies the current view's visible columns and filtered, sorted rows (DBS-339 rule 1, pinned).
  2. Flattening per property type: text and title as-is; numbers with their property format; dates per the locale format; select as the option name; multi-select comma-separated; relations as comma-separated titles; rollups as their current values; formulas as their current displayed values (proposal; aligned with the DBS-176 export serialization, one shared serializer).
  3. The caption line "snapshot of <view> on <date>" with the live-view link is required (DBS-339 rule 3, pinned).
  4. Over 200 rows the action refuses with the export suggestion (DBS-339 rule 4, pinned; not a warning, a refusal).
  5. The snapshot is dead by construction: no live link back (DBS-339 title rule, pinned); later database edits never touch the table, and this is a tested invariant.
- **Data:** none.
- **API and events:** per DBS-339.
- **UI:** the confirm dialog names the frozen state.
- **Repo placement:** core serializer shared with DBS-176 (new), tests (new).
- **Dependencies:** BLK-048, DBS-090, DBS-176, DBS-339.
- **Acceptance:**
  - [ ] Per-type flattening fixtures.
  - [ ] Dead-link invariant test.
  - [ ] 200-row refusal test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] no reverse snapshot conversion: nothing renders a database as a simple table block.
- **Arabic and RTL:** the snapshot table carries the page's direction; the caption localizes.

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
- **Baseline:** [~] a row already has a page (`db_rows.page_id` in `packages/db/src/migrations/047-databases.ts`), so nothing needs converting; there is no action that opens it as a page.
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
- **Baseline:** [ ] no page-to-row conversion: nothing creates a database row from an existing page.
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
- **Baseline:** [~] rows can be exported from one database and imported into another (`exportDatabaseJson` and `planTransfer` in `packages/core/src/databases/json-transfer.ts`); there is no in-place move.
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
- **Baseline:** [~] `packages/core/src/databases/duplicates.ts` copies rows inside one database, and `planTransfer` copies a whole database; copying selected rows across databases was not found.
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
- **Baseline:** [ ] no bulk conversion of rows to cards: there is no deck adapter.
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
- **Baseline:** [x] `CONVERSION_UNDO_MS` is 30 days, and `undoConversion` plus `ConversionUndo` in `packages/core/src/databases/convert.ts` restore the previous values; covered by `apps/web/tests/database-convert-api.test.ts`.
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
- **Baseline:** [x] `ConversionPlan` and `ConversionSample` in `packages/core/src/databases/convert.ts` report what a conversion will change, and `CONVERSION_REFUSAL_MESSAGES` explains a refusal; covered by `apps/web/tests/database-convert-api.test.ts`.
- **Arabic and RTL:** the panel localizes and mirrors.
