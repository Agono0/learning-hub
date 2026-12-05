# 15.60 Exporting the charges ledger

**Status:** reachable - `packages/core/src/billing/ledger-export.ts` exists and the import graph reaches it; `packages/core/tests/billing-ledger-export.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `1476745b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the money timeline as data: every charge, refund and credit in one export, for the owner whose bookkeeping wants rows, not documents. Invoice documents are BIL-001's family and `54-downloading-all-invoices-at-once.md` (BIX-001's family); the member-list export is `42-exporting-the-member-list.md` (MEX-001's family); export jobs are XAR-003's family.

Read in the tree before writing:

- BIX-001's archive is documents; this file is rows: one line per money event, and the screen distinguishes the two so nobody downloads a year of documents to make a spreadsheet.
- The ledger reads from the same provider facts BIL-001 shows, with provenance stated, because a ledger the app invents is a ledger the bank will not match.
- MEX-001's export discipline applies: billing-role access, the export recorded, and the period stated in the file.

### CEX-001 The owner can export every money event in a period as rows, with the provider's facts and our references

- **Parent / sub-features:** root of 15.60. Children CEX-002 (the row's shape), CEX-003 (the honesty rules).
- **What it does:** The owner or billing contact picks a period and exports the charges ledger: one row per charge, refund, credit or fee, with the provider's identifiers and the app's own references.
- **Rules and edge cases:**
  - 1. Access follows the billing roles (INR-003's family), and the export request is recorded with actor and time, per MEX-001's discipline, because the money timeline is the second most sensitive list the workspace has, after the members.
  - 2. Each row carries the event's kind (charge, refund, credit, fee), its amount and currency, its time in the billing timezone (BIL-003), the provider's identifier and the app's own invoice or credit reference where one exists, because a row with only our references cannot be matched to the bank, and a row with only the provider's cannot be matched to our documents.
  - 3. The export states its period and its generation time in the file itself, per MEX-001's stated-period rule, because a ledger file without its window is a puzzle for next year's accountant.
  - 4. The export runs as a job when the period is large, per XAR-003's family, with the link expiry stated, because a decade of charges does not fit in a request and an eternal link is a breach on a timer.
  - 5. Events the provider has not finalized are excluded with a stated note, never estimated, because a ledger that guesses at pending money is a ledger that will not match the bank and will be blamed for it.
  - 6. A test exports a period and asserts the rows, the references and the stated window.
  - 7. A test asserts pending events are excluded with the note.
  - 8. A test asserts the access record.
- **Data:** no new tables; the ledger reads the billing records (BIL-001's tables) and the provider's events.
- **API and events:** `POST /api/billing/ledger/export` (`new`) returning a job. Events `billing.ledger_exported`.
- **UI:** the ledger export action on the billing screen, beside BIX-001's document archive.
- **Repo placement:** core `packages/core/src/billing/ledger-export.ts` (`new`), tests (`new`).
- **Dependencies:** BIL-001, BIL-003, INR-003, MEX-001, XAR-003.
- **Acceptance:**
  - [ ] Billing roles, recorded requests.
  - [ ] Provider and app references on every row.
  - [ ] The window is stated in the file.
  - [ ] Pending events are excluded, noted.
- **Test plan:** a row test; a pending test; an access test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ledger export exists.
- **Arabic and RTL:** The screen is translated; the file's labels are in the export's documented language rule (XAR-002's family).

### CEX-002 The columns are fixed and documented: kind, time, amount, currency, provider id, app reference, note

- **Parent / sub-features:** CEX-001. Children CEX-002.1 (the layout), CEX-002.2 (the money formatting).
- **What it does:** The ledger file has a fixed, documented column layout; amounts are written as numbers with the currency code separate, and every kind has a stated rendering.
- **Rules and edge cases:**
  - 1. The columns are fixed and listed in the file's own header notes: kind, time, amount, currency, provider id, app reference, note, because a money file whose columns drift between exports breaks the bookkeeper's tools silently.
  - 2. Amounts are plain numbers in the currency's minor units or a stated decimal rule, with the currency code in its own column, because "$1,234.56" is a string a spreadsheet must untangle and 1234.56 with USD is a fact.
  - 3. Refunds and credits are negative amounts with their kind saying so, never positive amounts in a "refund" column, because a sign convention hidden in a column name is a convention one reader will miss.
  - 4. Times are ISO in the billing timezone with the offset written, per BIL-003, because a charge at midnight lives on different days in different zones and the file must say which one it means.
  - 5. The note column carries the app's own short label (plan name, seat change, credit reason), never member names or personal data, per the minimization rule MEX-001's family follows, because a money ledger needs what was bought, not who ate lunch.
  - 6. A test asserts the layout, the sign convention and the timezone writing.
  - 7. A test asserts no personal data in the note column.
- **Data:** none.
- **API and events:** none.
- **UI:** the layout documentation on the export screen.
- **Repo placement:** core `packages/core/src/billing/ledger-export.ts` (`new`), tests (`new`).
- **Dependencies:** CEX-001, BIL-003, MEX-001.
- **Acceptance:**
  - [ ] A fixed, documented layout.
  - [ ] Numeric amounts, separate currency.
  - [ ] Negative-by-sign refunds and credits.
  - [ ] No personal data in notes.
- **Test plan:** a layout test; a minimization test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ledger layout exists.
- **Arabic and RTL:** The documentation is translated.

### CEX-003 The ledger never becomes an accounting tool: no balances carried, no categories invented, and the screen says so

- **Parent / sub-features:** CEX-001. Children CEX-003.1 (the boundaries), CEX-003.2 (the stated purpose).
- **What it does:** The ledger is a list of events, not a book: it carries no running balance, no invented categories and no tax treatment; the export screen states its purpose and its limits in two lines.
- **Rules and edge cases:**
  - 1. No running balance column: each row is an event, because a balance we compute from events the provider finalizes at its own pace is a number that will disagree with the bank on the worst possible day.
  - 2. No categories or tax codes are invented: the note column carries our label and BCT-002's tax details appear only where the invoice itself carries them, because an accounting category we guess is a category the accountant must un-guess.
  - 3. The export screen states the file's purpose (a record of money events for the owner's own books) and its limit (not an accounting system, not a tax document) in two lines, per the honesty discipline of 32's checklist, because a ledger-shaped file invites ledger-shaped trust.
  - 4. The invoice documents remain the tax documents (BIL-001, BIX-001's family), and the screen links them, because the rows and the documents answer different questions and the owner deserves the signpost.
  - 5. A test asserts no balance column and no invented categories exist.
  - 6. A test asserts the two-line statement and the documents link.
- **Data:** none.
- **API and events:** none.
- **UI:** the statement and the link.
- **Repo placement:** core `packages/core/src/billing/ledger-export.ts` (`new`), tests (`new`).
- **Dependencies:** CEX-001, BCT-002, BIX-001.
- **Acceptance:**
  - [ ] No running balance.
  - [ ] No invented categories.
  - [ ] The purpose and limit are stated.
  - [ ] The documents are signposted.
- **Test plan:** a boundary test; a statement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ledger boundaries exist.
- **Arabic and RTL:** The statement is translated.
