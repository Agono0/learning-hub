# 22.31 Safe exports and spreadsheet formulas

**Status:** reachable - `packages/core/src/arena/export.ts` exists and the import graph reaches it; `packages/core/tests/arena-export.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/arena/export.ts` (122 lines; header, columns and CSV functions read): pure serialization of settled arena runs; the CSV follows RFC 4180 quoting plus spreadsheet formula neutralization, where a text cell starting with = + - @ tab or CR is prefixed with an apostrophe unless it is a number (`csvCell` at line 51); the JSON form carries a schema version (`ARENA_EXPORT_VERSION` 1) and an explicit `selfReported` marker; 15 columns from `run_id` to `deck_ids`; rows end with CRLF; accuracy is shown as a percent with one decimal; `buildArenaExport` at line 100. The same rules apply to every export the product makes, and this file states them as release tests.

### REL-2643 Formulas in cells cannot run

- **Parent / sub-features:** REL-2501 area 22.
- **What it does:** A text cell that starts like a formula is neutralised so a spreadsheet will not run it.
- **Rules and edge cases:**
  - 1. A cell starting with =, +, -, @, tab or CR gets an apostrophe in front.
  - 2. A real negative number is not changed.
  - 3. Quoting follows RFC 4180: a cell with a comma, a quote, CR or LF is wrapped in quotes and inner quotes are doubled.
  - 4. The check runs on every text cell of every export, not only on arena runs.
  - 5. A user-entered deck or card name is a text cell and is neutralised the same way.
  - 6. The file never contains a live formula from user data.
  - 7. A release check opens each export format in a test parser and asserts no cell starts with a formula character unless numeric.
  - 8. A test passes the cells =1+1, @SUM, -5, +cmd and a plain word and asserts the outputs.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/arena/export.ts:51`.
- **Dependencies:** REL-2501.
- **Acceptance:**
  - [ ] Formula starts are neutralised.
  - [ ] Numbers are not changed.
- **Test plan:** a five-cell test; a quoting test; an all-exports scan.
- **Sources:** `packages/core/src/arena/export.ts:1` to `:10` and `:51`.
- **Baseline:** `[x]` exists for arena, other exports `[unverified]`.
- **Arabic and RTL:** Arabic text cells are not changed and stay UTF-8.

### REL-2644 CRLF and a header row

- **Parent / sub-features:** REL-2643.
- **What it does:** The CSV is shaped so common tools open it.
- **Rules and edge cases:**
  - 1. The first line is the 15 column names joined by commas.
  - 2. Rows end with CRLF and the file ends with CRLF.
  - 3. An empty run list gives the header row only.
  - 4. Accuracy is a percent with one decimal.
  - 5. Duration is whole seconds.
  - 6. Deck ids are joined by a space inside one cell.
  - 7. A boss flag is yes or no.
  - 8. A test exports two runs and asserts three lines, the CRLF endings and the percent format.
- **Data:** none.
- **API and events:** none.
- **UI:** an export button.
- **Repo placement:** `packages/core/src/arena/export.ts:57`.
- **Dependencies:** REL-2643.
- **Acceptance:**
  - [ ] The header is stable.
  - [ ] Endings are CRLF.
- **Test plan:** a header test; a CRLF test; a format test.
- **Sources:** `packages/core/src/arena/export.ts:30` to `:82`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** UTF-8 with a note on the byte order mark for Arabic text in spreadsheets, `[unverified]` whether present.

### REL-2645 A schema version and a self-reported marker

- **Parent / sub-features:** REL-2643.
- **What it does:** A JSON export says what it is and which version it is.
- **Rules and edge cases:**
  - 1. The document carries `ARENA_EXPORT_VERSION`, 1.
  - 2. It carries `selfReported` set to true.
  - 3. The marker says the file is a personal practice log, not a verified record.
  - 4. A change to the document shape raises the version.
  - 5. An importer checks the version and refuses a newer one with a plain message.
  - 6. The export holds no account id or device id.
  - 7. The version constant is imported by tests.
  - 8. A test builds an export and asserts version 1 and selfReported true.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/arena/export.ts:30` and `:82`.
- **Dependencies:** REL-2643.
- **Acceptance:**
  - [ ] Version and marker are present.
  - [ ] No identity is in the file.
- **Test plan:** a version test; a marker test; a no-identity test.
- **Sources:** `packages/core/src/arena/export.ts:1` to `:10` and `:82`.
- **Baseline:** `[x]` described in the header, the field names `[unverified]`.
- **Arabic and RTL:** Not applicable.

### REL-2646 Exports are local and complete

- **Parent / sub-features:** REL-2643.
- **What it does:** An export is made on the device and covers what the learner chose.
- **Rules and edge cases:**
  - 1. The file is built on the device and not uploaded.
  - 2. The learner picks the range of runs.
  - 3. The count of runs in the file is shown before saving.
  - 4. A failed save is reported with the reason.
  - 5. An export never includes other learners' data.
  - 6. A very large export of 100000 runs is built in chunks so memory stays flat, `proposal`.
  - 7. The file name has the date and no personal name.
  - 8. A test exports 100000 runs and asserts completion within 10 seconds.
- **Data:** none.
- **API and events:** none.
- **UI:** a range and a count line.
- **Repo placement:** `packages/core/src/arena/export.ts:100`.
- **Dependencies:** REL-2643.
- **Acceptance:**
  - [ ] The count is shown first.
  - [ ] A large export completes.
- **Test plan:** a count test; a 100000-run test; a name test.
- **Sources:** `packages/core/src/arena/export.ts:100`.
- **Baseline:** `[~]` the builder exists, chunking is a proposal.
- **Arabic and RTL:** The count line uses the user's numerals.

### REL-2647 Coins in an export

- **Parent / sub-features:** REL-2643.
- **What it does:** The export carries game coin counts and the spec states they have no money value.
- **Rules and edge cases:**
  - 1. The columns include coins and xp.
  - 2. Coins and xp are game numbers.
  - 3. The help says so in one line.
  - 4. A spreadsheet total of coins means nothing outside the game.
  - 5. No export field is a price, a payout or a currency.
  - 6. A field called coins is not shown with a currency sign.
  - 7. A new column is a spec change.
  - 8. A test lists the 15 columns and asserts none is a price field.
- **Data:** none.
- **API and events:** none.
- **UI:** a help line.
- **Repo placement:** `packages/core/src/arena/export.ts:32`.
- **Dependencies:** REL-2643.
- **Acceptance:**
  - [ ] The help line exists.
  - [ ] No price column exists.
- **Test plan:** a column-list test; a help test; a sign test.
- **Sources:** `packages/core/src/arena/export.ts:32` to `:48`.
- **Baseline:** `[x]` columns exist, the help is `[ ]`.
- **Arabic and RTL:** The help line is bilingual.

### REL-2648 A round trip of an export

- **Parent / sub-features:** REL-2643.
- **What it does:** What is exported can be read back and compared.
- **Rules and edge cases:**
  - 1. A test exports runs to CSV and parses them back.
  - 2. Parsed values equal the originals, except accuracy rounding to one decimal.
  - 3. Neutralised cells parse back with an apostrophe, and the test documents that.
  - 4. Quoted cells with commas and quotes parse back equal.
  - 5. Line breaks inside a cell parse back equal.
  - 6. A CRLF inside a cell is kept.
  - 7. Unicode text is kept.
  - 8. A test uses a guardian name with a comma, a quote, a line break and Arabic letters and asserts equality.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/arena-export.test.ts` `[unverified]`.
- **Dependencies:** REL-2643.
- **Acceptance:**
  - [ ] A round trip passes.
  - [ ] Arabic text survives.
- **Test plan:** a comma test; a quote test; an Arabic test.
- **Sources:** `packages/core/src/arena/export.ts:51` and `:57`.
- **Baseline:** `[~]` a test may exist, not opened.
- **Arabic and RTL:** An Arabic fixture is required.
