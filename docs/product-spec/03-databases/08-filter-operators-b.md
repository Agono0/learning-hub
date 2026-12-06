# 03.08 Filter operator reference B: date, checkbox, contact, people, files, relation, computed (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (date and filter concepts), `../research/appflowy-inventory-02-databases-views.md` (verified filters exist; semantics here are our design).

Continues `07-filter-operators-a.md`. Same shared rules: operator ids are stable strings, empty handling lives in DBS-124, locale matching in DBS-125, and the query engine is DBS-003.

### DBS-113 Date absolute operators (is, before, after, on or before, on or after)

- **Parent / sub-features:** DBS-031. Children: DBS-114 relative dates, DBS-115 date ranges.
- **What it does:** compares a date property against a fixed calendar day the user picks.
- **Rules and edge cases:**
  1. Granularity is a day. A datetime value belongs to its day in the view's time zone (CAL-004), so "is 2027-03-05" matches every time inside that local day.
  2. Boundary inclusivity is part of the operator: `on or before` includes the day, `before` does not. Tests pin all four boundaries at midnight and 23:59.
  3. Empty values never match (DBS-124).
  4. The operand is a calendar day, not a timestamp; changing the view time zone can move a value across the boundary, and the filter result follows the zone (test with a zone change).
  5. A datetime stored with seconds compares at day granularity; seconds never leak into the comparison (test with 23:59:59).
  6. Daylight change days are 23 or 25 hours; day membership still follows the local wall clock (test on one zone's spring-forward day).
- **Data:** clause `{ op: 'date.is' | 'date.before' | 'date.after' | 'date.on_or_before' | 'date.on_or_after', day: 'YYYY-MM-DD' }`.
- **API and events:** as DBS-100; the view's time zone id is part of the query context, not the clause.
- **UI:** date picker following the calendar settings (week start, optional Hijri display, CAL-003); the operand shows in the user's numerals.
- **Repo placement:** core `packages/core/src/databases/operators.ts` (the `date.overlaps` entry in `specs`, with `dayWindow`, `rowDayRange` and `dateRangeMode`), tests `packages/core/tests/database-view-operators.test.ts`.
- **Dependencies:** DBS-003, DBS-014, DBS-124, CAL-003, CAL-004.
- **Acceptance:**
  - [ ] All boundary tests pass, including the two daylight change days.
  - [ ] Zone-change result test passes.
  - [ ] Seconds-leak test passes.
- **Test plan:** unit table over a zone with daylight changes and one without; handler test carrying the zone context.
- **Sources:** date filter concepts in `notion-inventory-01-databases.md` (verified as concept); zone and daylight rules are our design (proposal).
- **Baseline:** [x] existing in `packages/core/src/databases/operators.ts` - the `date.is`, `date.before`, `date.after`, `date.on_or_before` and `date.on_or_after` entries in `specs`, all matched through `dayCompare`; tests in `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** day operands can display in Hijri when the user enables it (CAL-003); comparison always uses the Gregorian stored value.

### DBS-114 Date relative operators (today, within past N, within next N, this week, this month, this year)

- **Parent / sub-features:** DBS-113. Children: none.
- **What it does:** compares against a window computed from "now" at query time.
- **Rules and edge cases:**
  1. "Now" resolves in the view's time zone at evaluation time; two users in different zones can see different results for the same saved view, and this is documented in the view editor.
  2. `within past N days` means the N completed days before today plus today (proposal); N must be 1 to 3650, validated.
  3. `within next N days` means today plus the next N days.
  4. `this week` follows the user's week-start setting (CAL-003); `this month` and `this year` are calendar-based, not 30 or 365 days.
  5. Relative filters re-evaluate when the day rolls over while the view is open (test with a fake clock); results do not go stale until reload.
  6. Empty values never match (DBS-124).
- **Data:** clause `{ op: 'date.today' | 'date.within_past' | 'date.within_next' | 'date.this_week' | 'date.this_month' | 'date.this_year', days?: number }`.
- **API and events:** as DBS-100; query context carries the evaluation instant for reproducible tests.
- **UI:** operand picker with an N field only for the two windowed operators.
- **Repo placement:** core `packages/core/src/databases/filter-date.ts` (new), tests `packages/core/tests/filter-date.test.ts` (new).
- **Dependencies:** DBS-003, DBS-014, DBS-113, DBS-124, CAL-003, CAL-004.
- **Acceptance:**
  - [ ] Window definitions pinned with fixed-clock tests.
  - [ ] Day-rollover re-evaluation test passes.
  - [ ] N range validation tested.
- **Test plan:** unit with injected clock; UI test for rollover using a fake timer.
- **Sources:** proposal; relative filters exist as a concept in similar products per `notion-inventory-01-databases.md` (not verified operator-by-operator).
- **Baseline:** [x] existing in `packages/core/src/databases/operators.ts` - the `date.today`, `date.within_past`, `date.within_next`, `date.this_week`, `date.this_month` and `date.this_year` entries in `specs`, with `shiftDay`, `startOfWeek`, `endOfMonth`, `windowMatch` and `windowDays`; tests in `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** week start follows the regional setting (many Arabic users start Saturday); the operand labels are translated.

### DBS-115 Date range property filtering (overlap semantics)

- **Parent / sub-features:** DBS-113. Children: none.
- **What it does:** filters a date-range property (DBS-014) by how its range relates to the operand day or window.
- **Rules and edge cases:**
  1. Match modes: `overlaps` (any shared day), `starts within`, `ends within`, `contains` (the row's range fully covers the operand window). Mode is part of the clause and defaults to `overlaps` when it is absent, so a clause saved before the modes existed matches as it did.
  2. A range with an open end (start only) is treated as that single day, for every mode. Treating it as unbounded for `contains` stays a proposal: the built behaviour reads an open end as one day, so `contains` on a start-only row matches only a one-day window on that day.
  3. A range whose end is before its start is a data issue (badge), matches nothing, and is not a filter error (proposal).
  4. Boundary inclusivity follows DBS-113 rule 2 per operator.
  5. Empty ranges never match (DBS-124).
- **Data:** clause `{ op: 'date.overlaps', value: 'YYYY-MM-DD', value2?: 'YYYY-MM-DD', mode?: 'overlaps' | 'starts_within' | 'ends_within' | 'contains' }`. `value` is the operand window's first day, `value2` its last, so a single day is a one-day window; `mode` is `DateRangeMode` in `packages/core/src/databases/types.ts`.
- **API and events:** as DBS-100.
- **UI:** mode dropdown beside the operand; helper text for the `contains` mode.
- **Repo placement:** core `packages/core/src/databases/filter-date.ts` (new), tests `packages/core/tests/filter-date.test.ts` (new).
- **Dependencies:** DBS-003, DBS-014, DBS-113, DBS-124.
- **Acceptance:**
  - [x] Each mode has an overlap-matrix test: ten row ranges against one window, per mode, in `packages/core/tests/database-view-operators.test.ts`.
  - [x] Open-end and inverted-range rules tested and documented.
- **Test plan:** unit overlap matrices; manual with a project-plan fixture.
- **Sources:** proposal; date ranges as a property in `notion-inventory-01-databases.md` (verified as concept).
- **Baseline:** [x] existing in `packages/core/src/databases/operators.ts` - the `date.overlaps` entry in `specs`, with `dayWindow` for the operand window and `rowDayRange` for the row's own range; the second operand is `FilterCondition.value2` in `packages/core/src/databases/types.ts`. The four modes are in that same match through `dateRangeMode`, with both ends of the operand window inclusive (a range starting on the window's last day starts within it, and one ending on its first day ends within it); an unknown mode is an `invalid_filter` error rather than a clause that matches nothing. Tests in `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** ranges render with the start on the right in RTL; comparison logic is direction-neutral.

### DBS-116 Checkbox operators (is checked, is unchecked)

- **Parent / sub-features:** DBS-031, DBS-124. Children: none.
- **What it does:** `checkbox.is_checked` keeps checked rows; `checkbox.is_unchecked` keeps unchecked rows.
- **Rules and edge cases:**
  1. A missing cell counts as unchecked (checkboxes have no empty state, DBS-124 exception, documented there).
  2. Stored junk that is not a boolean counts as unchecked and raises the data issue badge (proposal).
  3. No operand.
- **Data:** clause `{ op: 'checkbox.is' , value: boolean }`; the two menu entries map to `value: true` and `value: false`.
- **API and events:** as DBS-100.
- **UI:** two menu entries, no value field.
- **Repo placement:** core `packages/core/src/databases/filter-checkbox.ts` (new), tests `packages/core/tests/filter-checkbox.test.ts` (new).
- **Dependencies:** DBS-003, DBS-015, DBS-124.
- **Acceptance:**
  - [ ] Missing-equals-unchecked tested.
  - [ ] Junk classification and badge independence tested.
- **Test plan:** unit table.
- **Sources:** proposal.
- **Baseline:** [x] existing in `packages/core/src/databases/operators.ts` - the `checkbox.is` entry in `specs`, where a missing cell counts as unchecked.
- **Arabic and RTL:** checkbox glyph alignment follows the block direction; filtering is direction-neutral.

### DBS-117 Contact operators (URL, email, phone)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** URL, email and phone properties share the text operator set with type-specific normalization before comparison.
- **Rules and edge cases:**
  1. URL normalization for comparison: scheme lowercased, host lowercased, default ports removed, trailing slash on the bare path ignored. Display keeps the original string (proposal).
  2. Email comparison lowercases the domain part only; the local part keeps its case (proposal, because some systems treat it as case-sensitive).
  3. Phone comparison strips spaces, dashes and parentheses and keeps a leading plus; it does not guess country codes (proposal).
  4. `contains` on these types uses the normalized stored form, so "example.com" matches a URL stored with scheme and path.
  5. Invalid stored values (import junk) are matched as raw text and raise the data issue badge.
  6. Empty handling follows DBS-124; the same emptiness operators as DBS-103 apply.
- **Data:** clauses reuse the text operator ids with a type marker: `{ op: 'contact.<text-op>', ... }` so saved views stay valid if a property changes from text to URL (proposal).
- **API and events:** as DBS-100.
- **UI:** as DBS-100; operand placeholder hints the normalized form ("example.com/page").
- **Repo placement:** core `packages/core/src/databases/filter-contact.ts` (new), tests `packages/core/tests/filter-contact.test.ts` (new).
- **Dependencies:** DBS-003, DBS-016, DBS-100, DBS-124.
- **Acceptance:**
  - [ ] Each normalization rule has a fixture test.
  - [ ] Type-change clause compatibility tested.
- **Test plan:** unit fixture tables per type.
- **Sources:** proposal.
- **Baseline:** [ ] partial - url and email properties are already served by the text operators, because both are in `TEXT_TYPES` in `packages/core/src/databases/operators.ts`, but nothing normalizes them: there is no `contact.*` id in `specs` and no URL, email or phone normalizer anywhere in `packages/core/src/databases`. Every normalization rule above is a proposal, so none of it is built.
- **Arabic and RTL:** phone and URL strings are LTR runs inside RTL text and render per BLK-108; comparison is direction-neutral.

### DBS-118 People operators (is, is not, is any of, is empty)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** filters people properties (DBS-017) by person id.
- **Rules and edge cases:**
  1. Comparison is by stable person id, never by display name, so renames never break saved filters.
  2. `is` on a multi-person property means membership (the person is among the chosen), matching DBS-111 semantics; single-person properties use equality.
  3. A removed workspace member keeps their id; filters on them show "former member" and still match historical rows (proposal).
  4. `is_not` never matches empty values (DBS-124).
  5. `is empty` and `is not empty` classify presence; a dangling id counts as not empty with a data issue badge (as DBS-110 rule 1).
  6. "Me" is a dynamic operand resolved at query time per viewer; saved views store `me`, not a resolved id, so one view serves everyone (proposal).
- **Data:** clause `{ op: 'people.is' | 'people.is_not' | 'people.is_any_of', personIds: string[] | ['me'] }` and `{ op: 'people.is_empty' | 'people.is_not_empty' }`.
- **API and events:** as DBS-100; the query context carries the viewer id.
- **UI:** people picker with a "Me" shortcut; former members shown with a muted style.
- **Repo placement:** core `packages/core/src/databases/filter-people.ts` (new), tests `packages/core/tests/filter-people.test.ts` (new).
- **Dependencies:** DBS-003, DBS-017, DBS-124, PRM entries.
- **Acceptance:**
  - [ ] Membership versus equality by property cardinality tested.
  - [ ] "Me" resolution test with two viewer ids.
  - [ ] Former member matching tested.
- **Test plan:** unit; handler test carrying viewer context.
- **Sources:** proposal.
- **Baseline:** [ ] new - nothing implements it, and nothing can yet: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts` has no person type, and `operatorsFor` in `packages/core/src/databases/operators.ts` builds the menu from the property type, so a `people.*` operator would be offered on no property.
- **Arabic and RTL:** person names render with `dir="auto"`; comparison is by id.

### DBS-119 Files operators (has files, file count comparisons)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** filters files-and-media properties (DBS-018) by presence and count.
- **Rules and edge cases:**
  1. `files.is_empty` and `files.is_not_empty` classify presence; a stored reference to a deleted asset counts as present and raises the data issue badge (proposal).
  2. Count operators `files.count_eq`, `files.count_lt`, `files.count_gt` compare the number of stored references, including dangling ones (proposal; filtering by valid-only counts needs asset lookup and is a separate later operator).
  3. No content-based filtering (no "contains a PDF") in this entry; a later `files.has_type` entry may add it with its own rules.
- **Data:** clause `{ op: 'files.is_empty' | 'files.is_not_empty' }` or `{ op: 'files.count_eq' | 'files.count_lt' | 'files.count_gt', count: number }` with count 0 to 10000 validated.
- **API and events:** as DBS-100.
- **UI:** count field for the comparison operators.
- **Repo placement:** core `packages/core/src/databases/filter-files.ts` (new), tests `packages/core/tests/filter-files.test.ts` (new).
- **Dependencies:** DBS-003, DBS-018, DBS-124, BLK-056.
- **Acceptance:**
  - [ ] Dangling reference classification tested.
  - [ ] Count boundaries (0, 1, N) tested.
- **Test plan:** unit table.
- **Sources:** proposal.
- **Baseline:** [ ] new - nothing implements it, and nothing can yet: `PROPERTY_TYPES` in `packages/core/src/databases/types.ts` has no files-and-media type, and `operatorsFor` in `packages/core/src/databases/operators.ts` builds the menu from the property type, so a `files.*` operator would be offered on no property.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-120 Relation operators (contains, does not contain, count comparisons)

- **Parent / sub-features:** DBS-031. Children: DBS-121 rollup filtering.
- **What it does:** filters rows by which rows they relate to and by how many.
- **Rules and edge cases:**
  1. `relation.contains` takes a target row id and matches rows whose relation set includes it; the picker searches the target database by title.
  2. `relation.does_not_contain` never matches empty relations (DBS-124).
  3. Count operators `relation.count_eq`, `relation.count_lt`, `relation.count_gt` compare the stored reference count; dangling ids to deleted rows count and raise the data issue badge (proposal).
  4. Self-relations are allowed; a row can match `contains` itself only if it actually references itself (test).
  5. Filters on a relation follow renames and reorders of the target database because they store row ids, not titles.
- **Data:** clause `{ op: 'relation.contains' | 'relation.does_not_contain', rowId: string }` or `{ op: 'relation.count_eq' | 'relation.count_lt' | 'relation.count_gt', count: number }`.
- **API and events:** as DBS-100; the picker uses the windowed row API (DBS-001).
- **UI:** row picker with search; count field for comparisons.
- **Repo placement:** core `packages/core/src/databases/filter-relation.ts` (new), tests `packages/core/tests/filter-relation.test.ts` (new).
- **Dependencies:** DBS-003, DBS-020, DBS-124.
- **Acceptance:**
  - [ ] Self-reference test.
  - [ ] Dangling id count and badge test.
  - [ ] Rename-stability test.
- **Test plan:** unit; handler test with two linked databases.
- **Sources:** proposal; relations as a concept in `notion-inventory-01-databases.md` and `appflowy-inventory-02-databases-views.md` (verified as concept).
- **Baseline:** [x] existing in `packages/core/src/databases/operators.ts` - the `relation.contains`, `relation.does_not_contain`, `relation.count_eq`, `relation.count_lt`, `relation.count_gt`, `relation.is_empty` and `relation.is_not_empty` entries in `specs`.
- **Arabic and RTL:** row titles in the picker render with `dir="auto"`; comparison is by id.

### DBS-121 Rollup filtering (by computed value)

- **Parent / sub-features:** DBS-120. Children: none.
- **What it does:** filters on a rollup's computed value (DBS-021) using the operator set of the aggregation's result type.
- **Rules and edge cases:**
  1. The aggregation determines the operator set: a count rollup uses number operators (DBS-104 to DBS-107), a date rollup (earliest, latest) uses date operators (DBS-113, DBS-114), a list-valued rollup (show values) offers only emptiness operators (proposal).
  2. Rollup filters never push down to SQL; the query plan marks them in-memory, and the plan test asserts this (proposal).
  3. A rollup over zero related rows is empty, not zero; emptiness follows DBS-124 and `count_eq 0` matches it (documented, because "no rows" and "zero" differ).
  4. A broken rollup (deleted relation property) shows "missing source" in the view editor and matches nothing, mirroring DBS-108 rule 2.
  5. Filtering by a rollup does not recompute it per row at render time; the query engine computes once per view refresh (DBS-064 caching).
- **Data:** clause `{ op: 'rollup.filter', inner: <typed clause> }` where the inner clause follows the result type.
- **API and events:** as DBS-100; plan flag `pushdown: none`.
- **UI:** operator dropdown limited to the result-type set; broken-source warning inline.
- **Repo placement:** core `packages/core/src/databases/filter-rollup.ts` (new), tests `packages/core/tests/filter-rollup.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-064, DBS-104, DBS-113, DBS-124.
- **Acceptance:**
  - [ ] Result-type operator mapping tested for every aggregation.
  - [ ] Zero-rows-versus-zero documented case tested.
  - [ ] Plan flag test.
- **Test plan:** unit; plan test; benchmark for the compute-once rule.
- **Sources:** proposal; rollups verified as a concept in `notion-inventory-01-databases.md`.
- **Baseline:** [x] existing in `packages/core/src/databases/operators.ts` - `operatorsFor` and `resultOperators` route a rollup to the operator family of its result type, and `NUMBER_TYPES` carries `rollup`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-122 Formula result filtering (type-aware)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** filters on a formula property (DBS-022) using the operator set of the formula's declared result type (DBS-063).
- **Rules and edge cases:**
  1. The result type comes from the formula's type inference; a formula whose type is `any` offers only emptiness operators until the user pins a result type (proposal).
  2. Error values (`#error: message`, DBS-061) never match any value operator; a dedicated `formula.has_error` operator matches them (proposal).
  3. Boolean results use the checkbox operators; text results the text operators; numbers the number operators; dates the date operators; lists only emptiness operators.
  4. Changing the formula so the result type changes invalidates saved filters on the old type at view save, with a migration prompt listing the affected views (proposal).
  5. Formula filters never push down to SQL (plan test asserts), and they respect the recompute cache (DBS-064).
- **Data:** clause `{ op: 'formula.filter', inner: <typed clause> }`; `formula.has_error` takes no operand.
- **API and events:** as DBS-100; view validation reports type-change conflicts.
- **UI:** operator dropdown per result type; type-change prompt dialog.
- **Repo placement:** core `packages/core/src/databases/filter-formula.ts` (new), tests `packages/core/tests/filter-formula.test.ts` (new).
- **Dependencies:** DBS-003, DBS-022, DBS-061, DBS-063, DBS-064, DBS-124.
- **Acceptance:**
  - [ ] Result-type mapping tested for every declared type.
  - [ ] Error exclusion and `has_error` tested.
  - [ ] Type-change invalidation prompt tested.
- **Test plan:** unit; handler test for the invalidation prompt.
- **Sources:** proposal.
- **Baseline:** [x] existing - `formula.has_error` in `packages/core/src/databases/operators.ts`; the erroring-formula rule is in `matchesFilter` in `packages/core/src/databases/filters.ts`; the result type a formula filters as comes from `computedResultTypes` in `packages/core/src/databases/views.ts`.
- **Arabic and RTL:** error messages shown in filters are localized strings; matching is on error presence, not message text.

### DBS-123 Created and edited time operators

- **Parent / sub-features:** DBS-113. Children: none.
- **What it does:** the system time properties (created time, last edited time, DBS-019) accept the full date operator set.
- **Rules and edge cases:**
  1. All DBS-113 and DBS-114 operators apply, with day granularity as defined there.
  2. Created time never changes, so relative windows are stable per row; last edited time moves on every edit, so a row can leave a "within past 1 days" result while the view is open after the rollover re-evaluation (DBS-114 rule 5).
  3. Bulk imports set created time from the source when available; otherwise import time, and filters treat both identically (documented for the import entry DBS-007).
  4. These properties are never empty, so emptiness operators are not offered (validated at view save).
- **Data:** clauses reuse the `date.*` operator ids; the property id selects the system property.
- **API and events:** as DBS-100.
- **UI:** as DBS-113.
- **Repo placement:** core `packages/core/src/databases/filter-date.ts` (new), tests `packages/core/tests/filter-date.test.ts` (new).
- **Dependencies:** DBS-003, DBS-019, DBS-113, DBS-114.
- **Acceptance:**
  - [ ] Emptiness operators rejected for these properties (validation test).
  - [ ] Rollover re-evaluation on last edited time tested.
- **Test plan:** unit with injected clock.
- **Sources:** proposal.
- **Baseline:** [x] existing in `packages/core/src/databases/operators.ts` - `DATE_TYPES` carries `created_time` and `edited_time`, so every date operator serves them; the value a clause compares is chosen in `filterCellValue` in `packages/core/src/databases/filters.ts`.
- **Arabic and RTL:** display follows numeral and calendar settings; comparison is Gregorian and zone-aware as DBS-113.

### DBS-124 Empty versus missing: global filter semantics

- **Parent / sub-features:** DBS-031. Children: all per-type emptiness entries.
- **What it does:** defines once how every filter treats a cell that was never written (missing) versus a written empty value, so per-type entries stay consistent.
- **Rules and edge cases:**
  1. Missing equals empty for every type except checkbox, where missing equals unchecked (DBS-116 rule 1). This is the single exception and any new one is added here first.
  2. Negative operators (`is not`, `does not contain`, `not between`, and their peers) never match empty or missing values. A user who wants blanks uses an explicit `or is empty` group.
  3. Positive value operators never match empty or missing values either; only emptiness operators classify them.
  4. Junk values (wrong type from import) count as empty for filtering and independently raise the data issue badge; the badge is not a filter result.
  5. Computed types: a rollup over zero rows and an erroring formula both count as empty (DBS-121 rule 3, DBS-122 rule 2).
  6. The view editor links to a help line stating rules 1 to 3 in plain words.
- **Data:** no fields; this is the shared contract the query engine implements once.
- **API and events:** as DBS-100.
- **UI:** help link in the filter editor.
- **Repo placement:** core `packages/core/src/databases/filter-empty.ts` (new) used by every per-type filter module; conformance tests `packages/core/tests/filter-empty-conformance.test.ts` (new) iterate the operator registry.
- **Dependencies:** DBS-003, DBS-031.
- **Acceptance:**
  - [ ] A conformance test iterates every registered operator and asserts rules 1 to 3 hold on missing, empty and junk fixtures.
  - [ ] The checkbox exception is asserted in the same conformance run.
- **Test plan:** conformance suite over the operator registry; this is the guard that keeps future operators honest.
- **Sources:** proposal; consistency goal stated in the AppFlowy filters research as AND/OR composition `appflowy-inventory-02-databases-views.md` (verified), semantics ours.
- **Baseline:** [x] existing - `isEmptyValue` and `isJunkValue` in `packages/core/src/databases/operators.ts`, applied once per cell in `matchClause` there; `emptyCell` in `packages/core/src/databases/filters.ts` is the same rule for sorts and groups.
- **Arabic and RTL:** the help text is translated; no matching behavior differs by language except where DBS-125 opts in.

### DBS-125 Locale-aware text matching options

- **Parent / sub-features:** DBS-031, DBS-100. Children: none.
- **What it does:** per-filter options change how text operators match: case sensitivity, and an Arabic mode that ignores diacritics, tatweel and alef/hamza forms.
- **Rules and edge cases:**
  1. Default matching: NFC, trimmed, case-folded (DBS-100 rules 1, 2, 5).
  2. Option `arabicLoose: true` additionally strips Arabic diacritics (harakat) and tatweel, and folds alef with hamza above and below and bare alef to one letter, and taa marbuta to haa only in `ends_with` (proposal; the last rule mirrors common Arabic search practice and is documented as a choice).
  3. `arabicLoose` applies to text and contact operators only; never to select, people or relation ids.
  4. The option is stored per filter clause, so one view can mix strict and loose filters.
  5. Highlighting in filtered results highlights the matched span in the original text, not the normalized form, so marks stay visible (proposal).
  6. SQL pushdown with `arabicLoose` is disabled (marked `pushdown: none` in the plan) unless a normalized index column exists; index columns are a later DBS-006 decision `[unverified]`.
- **Data:** clause option `{ caseSensitive?: boolean, arabicLoose?: boolean }` on text and contact clauses.
- **API and events:** as DBS-100; plan flag as in DBS-102.
- **UI:** option menu on the filter row; the loose option appears only when the workspace language list includes Arabic or the value contains Arabic characters (proposal).
- **Repo placement:** core `packages/core/src/databases/filter-text-normalize.ts` (new), tests `packages/core/tests/filter-arabic.test.ts` (new) with a fixture file of Arabic word pairs.
- **Dependencies:** DBS-003, DBS-100, DBS-101, DBS-102, LAN-001, LAN-006.
- **Acceptance:**
  - [ ] Each folding rule has fixture pairs (with and without diacritics, tatweel, alef forms, taa marbuta at the end).
  - [ ] Per-clause storage tested: one view, strict and loose filters side by side.
  - [ ] Pushdown flag test.
- **Test plan:** unit fixtures; plan test; manual review of the fixture list by an Arabic speaker (owner or Ahmed).
- **Sources:** Arabic search normalization need appears in `../research/arabic-dictionaries-*` files; specific folding choices here are proposals and marked as such. Mishkal is ideas-only per the lane rules and is not cited as support.
- **Baseline:** [x] existing - `normalizeText` and `textMatch` in `packages/core/src/databases/operators.ts`, driven by the `caseSensitive` and `arabicLoose` fields of `FilterCondition` in `packages/core/src/databases/types.ts`.
- **Arabic and RTL:** this entry is the Arabic text-matching contract; the fixture list is the product decision and must be reviewed by a native reader before the `[unverified]` marks clear.
