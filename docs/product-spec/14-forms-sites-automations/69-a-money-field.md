# 14.69 A money field

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the money answer type: one stated currency per field, real decimals, and no conversion, ever. The field model is FFM-001's family; responses are FRS-001's family; export is FRS-007.

Read in the tree before writing:

- FFM-002's number and date family covers plain numbers; money differs: it has a currency, fixed decimals, and formatting rules that vary by locale, and a plain number field invites every one of those bugs.

### MON-001 A money field pairs an amount with one stated currency, chosen by the owner, shown with the input

- **Parent / sub-features:** root of 14.69, in FFM-002's field-picker family. Children MON-002 (validation and ranges), MON-003 (display, totals and export).
- **What it does:** The owner picks the field's currency from the stated list; the respondent enters an amount; the field stores the amount as an exact decimal with its currency.
- **Rules and edge cases:**
  - 1. The currency is set once per field by the owner, shown beside the input as its code, because "50" is not a money answer, and a respondent guessing the currency from context guesses wrong exactly when it matters.
  - 2. The amount stores as an exact decimal string with the currency's stated decimal places, never as a float, because binary floating point and money is the oldest bug in the book and we decline to ship it.
  - 3. The input accepts the respondent's locale separators and normalizes at validation, with the normalized value shown back, because "1.500" means two different amounts in two locales and the field must show which one it heard.
  - 4. No conversion, ever: the field never converts between currencies and no total mixes currencies, stated in the builder, because exchange rates are a paid data feed and a wrong one is a real loss.
  - 5. A negative amount is rejected unless the owner allows it, stated in the settings, because most money questions want zero or more, and a refund-looking answer should be a choice.
  - 6. A test enters amounts with two locales' separators and asserts the normalized stored form.
  - 7. A test stores 0.1 plus 0.2 and asserts the decimal result is exact.
- **Data:** the response value stores the decimal string and currency code in the existing payload; no new table.
- **API and events:** the response submit path with the field's error codes.
- **UI:** the input with its currency marker and the echo of the normalized amount.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-001.
- **Acceptance:**
  - [ ] Owner-set currency, shown.
  - [ ] Exact decimal storage.
  - [ ] Locale parsing with echo-back.
  - [ ] No conversion anywhere.
- **Test plan:** a locale test; an exactness test.
- **Sources:** our design.
- **Baseline:** `[ ]` no money type exists in FFM-002's list.
- **Arabic and RTL:** The currency marker sits at the reading-start side of the input, and the echo formats with the respondent's numerals.

### MON-002 Range limits and free-text guards are stated on the form and enforced on the server

- **Parent / sub-features:** MON-001. Children MON-002.1 (limits), MON-002.2 (error words).
- **What it does:** The owner can set a minimum and maximum; the limits show on the form, and the server enforces them per FFM-003's twice-validated rule.
- **Rules and edge cases:**
  - 1. Limits are stated in the field's currency with its decimals, shown beside the input, because a hidden limit is a rejection the respondent could have avoided.
  - 2. The error names the broken limit with its actual figure, per FFM-002's own-words rule, because "out of range" sends the respondent guessing which end they crossed.
  - 3. The limits validate against the exact decimal, not a parsed float, per MON-001's storage rule, because a boundary that moves with rounding is not a boundary.
  - 4. Zero is allowed unless the minimum says otherwise, stated in the settings, because "how much would you pay - 0" is a real answer, not an error.
  - 5. A test crosses each limit and asserts the named-figure error.
  - 6. A test asserts server enforcement with the client check bypassed.
- **Data:** field settings on the form schema.
- **API and events:** the submit path's error codes.
- **UI:** the limits line on the form and the inline error.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** MON-001, FFM-003.
- **Acceptance:**
  - [ ] Limits shown with figures.
  - [ ] Errors name the figure.
  - [ ] Server-enforced on exact decimals.
- **Test plan:** a boundary test; a bypass test.
- **Sources:** our design.
- **Baseline:** `[ ]` no money limits exist.
- **Arabic and RTL:** The limits line and errors are translated with localized figures.

### MON-003 Money answers display formatted, total only within one currency, and export raw plus formatted

- **Parent / sub-features:** MON-001. Children MON-003.1 (display and totals), MON-003.2 (export).
- **What it does:** The inbox and tables format amounts per the currency's rules; any summary total is per currency and says so; export writes the raw decimal and the currency as separate columns.
- **Rules and edge cases:**
  - 1. Display formatting (grouping, symbol, decimals) derives from the stored decimal and currency at render, because stored formatted text re-parses badly and double-storing invites drift.
  - 2. A summary total over responses exists only when every row shares one currency, and it says the currency, per MON-001's no-conversion rule, because a mixed-currency total is a made-up number wearing a suit.
  - 3. Export writes two columns, the raw decimal and the currency code, per the export family's plain-values rule, because a pre-formatted string forces every downstream tool to unformat what we already knew exactly.
  - 4. Sorting orders numerically by the exact decimal within the same currency, never lexically, because "9" after "10" in a money column is a bug the owner will notice.
  - 5. A test totals same-currency rows and asserts the stated total; mixed currencies refuse with the stated reason.
  - 6. A test exports and asserts the two columns and the sort order.
- **Data:** no new storage.
- **API and events:** the responses and export read paths.
- **UI:** the inbox column, the total line and the export shape.
- **Repo placement:** the response views beside FRS-002's family, export shaping beside FRS-007, tests (`new`).
- **Dependencies:** MON-001, FRS-002, FRS-007.
- **Acceptance:**
  - [ ] Derived formatting.
  - [ ] Same-currency totals only.
  - [ ] Raw plus currency in export.
  - [ ] Numeric sort.
- **Test plan:** a totals test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no money display or export behavior exists.
- **Arabic and RTL:** Amounts format per the viewer's locale with the currency code visible, and the column mirrors.
