# 14.79 A duration field

Header: repo read at branch head `c49e4ecc` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the "how long" answer type: a length of time, not a point in it. Date and time fields are FFM-002.3's family; number fields are FFM-002.3's cousins; responses are FRS-001's family.

Read in the tree before writing:

- A duration is not a time of day and not a plain number: "90" is ambiguous, "1:30" is a duration, and "1.5 hours" is a formatting choice. Nothing in FFM-002's list owns it.

### DUR-001 A duration field captures a length of time in stated units and stores exact minutes or seconds

- **Parent / sub-features:** root of 14.79, in FFM-002's field-picker family. Children DUR-002 (display and totals), DUR-003 (limits and export).
- **What it does:** The owner picks the capture style (hours and minutes, or a stated single unit); the respondent enters the parts; the field stores an exact integer count of the base unit.
- **Rules and edge cases:**
  - 1. The stored value is an integer count of the stated base unit (minutes or seconds), never a float and never a formatted string, because "1.5" invites locale disasters and "1h 30m" invites parsers, and both are bugs we can refuse to have.
  - 2. The capture style is stated on the field: separate hour and minute inputs, or one input in a named unit, with the unit visible beside it, because a bare box labeled "duration" collects days from one respondent and minutes from the next.
  - 3. Rollover input normalizes with an echo: 90 minutes shows back as "1h 30m" in the stated style, because the respondent should see what the field understood, per the money field's echo discipline (MON-001's family).
  - 4. Negative durations are rejected; zero is allowed unless the owner sets a minimum, because "how long did it take - zero" is a real answer and "minus twenty minutes" is not.
  - 5. A test enters rollover values and asserts the normalized stored count and the echo.
  - 6. A test enters a negative and asserts the refusal.
- **Data:** the response value stores the integer count and the base unit in the existing payload; no new table.
- **API and events:** the response submit path with the field's error codes.
- **UI:** the inputs with their unit labels and the echo.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FRS-001.
- **Acceptance:**
  - [ ] Integer base-unit storage.
  - [ ] Stated capture style with visible units.
  - [ ] Rollover echo; no negatives.
- **Test plan:** a rollover test; a negative test.
- **Sources:** our design.
- **Baseline:** `[ ]` no duration type exists in FFM-002's list.
- **Arabic and RTL:** Unit labels are translated, the echo uses the respondent's numerals, and the input order mirrors.

### DUR-002 Durations display in the stated style and total like money: exact arithmetic, no silent rounding

- **Parent / sub-features:** DUR-001. Children DUR-002.1 (display), DUR-002.2 (totals).
- **What it does:** The inbox and tables render the stored count in the field's stated style; summary totals sum the exact counts and render the sum, never averaging formats.
- **Rules and edge cases:**
  - 1. Display derives from the stored count at render time, per the derive-never-store discipline, because a stored display string re-parses badly and double-storing drifts.
  - 2. A summary total over responses sums the integer counts exactly and renders in the field's style, because duration math in floats is how "37.999999 hours" ends up in a report.
  - 3. Sorting orders by the stored count, never by the display string, because "9 hours" sorting after "10 hours" is a lexical bug the owner will read as carelessness.
  - 4. Mixed base units inside one field are impossible by construction (DUR-001 rule 2), and the summary says the unit it totals in, because a silent seconds-plus-minutes sum is a nonsense number with confident formatting.
  - 5. A test totals and sorts a set and asserts the exact figures and order.
- **Data:** no new storage.
- **API and events:** the responses read path.
- **UI:** the inbox column and the total line.
- **Repo placement:** the response views beside FRS-002's family, tests (`new`).
- **Dependencies:** DUR-001, FRS-002.
- **Acceptance:**
  - [ ] Derived display.
  - [ ] Exact totals, unit stated.
  - [ ] Numeric sort.
- **Test plan:** a totals-and-sort test.
- **Sources:** our design.
- **Baseline:** `[ ]` no duration display behavior exists.
- **Arabic and RTL:** The display localizes units and numerals, mirroring the cell.

### DUR-003 Limits and export follow the field family's rules: stated bounds, plain columns, one unit named

- **Parent / sub-features:** DUR-001. Children DUR-003.1 (limits), DUR-003.2 (the export shape).
- **What it does:** The owner can set a minimum and maximum in the field's capture style; export writes the count and the unit as two stated columns.
- **Rules and edge cases:**
  - 1. Limits are entered in the capture style and enforced on the exact count, per FFM-003's server rule, with the error naming the bound in the stated style, because "too big" without the number is a guessing game.
  - 2. Export writes the integer count and the base unit as separate columns, per the export family's plain-values rule (FRS-007), because a pre-formatted "1h 30m" column forces every downstream tool to parse our formatting choices.
  - 3. The column headers name the unit, stable across locales per the export family's header rule, because a header that translates itself breaks every saved spreadsheet formula.
  - 4. A test crosses the bounds and asserts the named-figure error.
  - 5. A test exports and asserts the two columns and their headers.
- **Data:** field settings on the form schema.
- **API and events:** the submit and export paths.
- **UI:** the limits settings, the error and the export columns.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), export shaping beside FRS-007, tests (`new`).
- **Dependencies:** DUR-001, FFM-003, FRS-007.
- **Acceptance:**
  - [ ] Bounds in the capture style, server-enforced.
  - [ ] Count plus unit columns.
  - [ ] Stable headers.
- **Test plan:** a bounds test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no duration limits or export shape exist.
- **Arabic and RTL:** The error and settings are translated; headers stay stable.
