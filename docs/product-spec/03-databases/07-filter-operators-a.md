# 03.07 Filter operator reference A: text, number, select, multi-select (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (filter concepts), `../research/appflowy-inventory-02-databases-views.md` (filters with AND/OR, verified), `../research/obsidian-inventory-07-bases.md` (Bases filter syntax, docs only).

Every entry here refines DBS-031 (filters) and runs inside the query engine (DBS-003). Shared semantics live once in DBS-124 (empty versus missing) and DBS-125 (locale-aware matching); per-operator entries state only what is distinct for that operator. Operator ids are stable strings (`text.contains`, `number.between`, and so on) because saved views and API filters store them.

### DBS-100 Text equality operators (is, is not)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `text.is` keeps rows whose text value equals the operand exactly after normalization; `text.is_not` is its complement over non-empty values.
- **Rules and edge cases:**
  1. Comparison trims leading and trailing whitespace on both sides before comparing.
  2. Comparison is case-folded (Unicode simple case folding) by default; a view option `caseSensitive` turns folding off per filter (proposal).
  3. `is_not` never matches empty values; empty handling is global (DBS-124) so `is not "x"` does not surface blank rows.
  4. The operand may be empty only through the dedicated empty operators (DBS-103); an empty operand on `is` is a validation error in the view config, shown as "choose a value".
  5. Normalization is NFC on both sides, so visually equal text with different code point sequences compares equal.
- **Data:** filter clause `{ op: 'text.is' | 'text.is_not', value: string, caseSensitive?: boolean }` inside the view config JSON (DBS-002). No migration.
- **API and events:** evaluated in the query engine (DBS-003); appears in view config API payloads.
- **UI:** filter row with operator dropdown and a text field; the case sensitivity toggle appears as an option menu on the filter row (proposal).
- **Repo placement:** core `packages/core/src/databases/filter-text.ts` (new), tests `packages/core/tests/filter-text.test.ts` (new).
- **Dependencies:** DBS-003, DBS-011, DBS-124, DBS-125.
- **Acceptance:**
  - [ ] Trimming, folding and NFC normalization each have a test.
  - [ ] `is_not` on an empty cell returns no row (test).
  - [ ] Empty operand fails view config validation (test).
- **Test plan:** unit table of pairs (value, operand, expected); fuzz test with random Unicode strings asserting no throw.
- **Sources:** AppFlowy filter list in `appflowy-inventory-02-databases-views.md` (verified that AND/OR filters exist; operator semantics here are our design, proposal).
- **Baseline:** [x] operator specs `text.is`, `text.is_not` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** case folding does not affect Arabic; hamza and alef variants are distinct characters here (diacritic-insensitive matching is opt-in per DBS-125, not default).

### DBS-101 Text containment operators (contains, does not contain)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `text.contains` keeps rows whose text includes the operand as a substring; `text.does_not_contain` is its complement over non-empty values.
- **Rules and edge cases:**
  1. Matching is substring-based after NFC normalization, not token- or word-based; a word-boundary option is a separate operator family (proposal, not in this entry).
  2. Case folding applies as in DBS-100 with the same per-filter override.
  3. An empty operand is a validation error ("choose a value"), never a match-all.
  4. `does_not_contain` never matches empty values (DBS-124).
  5. On values over 10,000 characters the match still completes; no truncation (proposal guard against silent partial matching).
  6. SQL pushdown uses `LIKE` with escaping of `%`, `_` and the escape character itself; a test proves SQL and in-memory results agree (DBS-003 rule).
- **Data:** clause `{ op: 'text.contains' | 'text.does_not_contain', value: string, caseSensitive?: boolean }`.
- **API and events:** as DBS-100.
- **UI:** as DBS-100; the operand field shows match count live while typing (proposal).
- **Repo placement:** core `packages/core/src/databases/filter-text.ts` (new), pushdown in `packages/db/src/repos/db-rows.ts` (new), tests `packages/core/tests/filter-text.test.ts` (new).
- **Dependencies:** DBS-003, DBS-011, DBS-124, DBS-125.
- **Acceptance:**
  - [ ] Substring, folding, NFC and escaping rules each have a test.
  - [ ] SQL and in-memory agreement test on random data passes.
  - [ ] Empty operand validation error tested.
- **Test plan:** unit table; SQL/in-memory property test; fuzz.
- **Sources:** AppFlowy filters verified in `appflowy-inventory-02-databases-views.md`; semantics proposal.
- **Baseline:** [x] operator specs `text.contains`, `text.does_not_contain` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** substring matching works on Arabic text without segmentation; tatweel is a real character, so "a word with tatweel" does not match the same word without it unless DBS-125's Arabic option is on.

### DBS-102 Text affix operators (starts with, ends with)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `text.starts_with` and `text.ends_with` match a prefix or suffix of the value.
- **Rules and edge cases:**
  1. Leading whitespace is trimmed for `starts_with`; trailing for `ends_with`; inner whitespace is significant.
  2. Case folding and NFC as in DBS-100.
  3. Empty operand is a validation error.
  4. Empty values never match either operator (DBS-124).
  5. `starts_with` pushes down to SQL as a range scan when collation allows, otherwise as `LIKE 'x%'`; `ends_with` never pushes down and is marked in the query plan as in-memory (proposal).
  6. Combining marks at the boundary stay attached to their base character; a prefix that would split a grapheme cluster still matches by code points, and this is documented for Arabic text with diacritics (proposal).
- **Data:** clause `{ op: 'text.starts_with' | 'text.ends_with', value: string, caseSensitive?: boolean }`.
- **API and events:** as DBS-100; query plan flag `pushdown: full | none` exposed for tests.
- **UI:** as DBS-100.
- **Repo placement:** core `packages/core/src/databases/filter-text.ts` (new), tests `packages/core/tests/filter-text.test.ts` (new).
- **Dependencies:** DBS-003, DBS-011, DBS-124, DBS-125.
- **Acceptance:**
  - [ ] Trimming sides differ per operator and are tested.
  - [ ] Pushdown flags asserted in plan tests.
  - [ ] Grapheme boundary case documented and tested with an Arabic diacritic fixture.
- **Test plan:** unit table; plan test; fixture with Arabic diacritics.
- **Sources:** proposal; operator existence in similar products per `notion-inventory-01-databases.md` (verified as concept).
- **Baseline:** [x] operator specs `text.starts_with`, `text.ends_with` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** prefix and suffix are logical, not visual; `starts_with` means the first characters in reading order, which renders on the right in RTL.

### DBS-103 Text emptiness operators (is empty, is not empty)

- **Parent / sub-features:** DBS-031, DBS-124. Children: none.
- **What it does:** `text.is_empty` keeps rows with no meaningful text; `text.is_not_empty` keeps the rest.
- **Rules and edge cases:**
  1. Empty means: no value, empty string, or whitespace-only string. All three match `is_empty`.
  2. A string of only zero-width characters (zero-width space, joiner) counts as empty (proposal).
  3. A string of only tatweel counts as not empty, because tatweel is visible (proposal, Arabic-specific).
  4. These operators take no operand; a stored operand is ignored and dropped on the next view save.
  5. Missing cell (property never written) equals empty (DBS-124).
- **Data:** clause `{ op: 'text.is_empty' | 'text.is_not_empty' }`.
- **API and events:** as DBS-100.
- **UI:** operator row with no value field.
- **Repo placement:** core `packages/core/src/databases/filter-text.ts` (new), tests `packages/core/tests/filter-text.test.ts` (new).
- **Dependencies:** DBS-003, DBS-011, DBS-124.
- **Acceptance:**
  - [ ] The three empty shapes and the zero-width and tatweel cases each have a test.
  - [ ] Missing cell matches `is_empty` (test).
- **Test plan:** unit table over the empty-shape fixtures.
- **Sources:** proposal.
- **Baseline:** [x] operator specs `text.is_empty`, `text.is_not_empty` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** the tatweel and zero-width rules exist for Arabic text correctness.

### DBS-104 Number equality operators (equals, does not equal)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `number.eq` and `number.neq` compare numeric values exactly as stored.
- **Rules and edge cases:**
  1. Comparison is on the stored number, not the formatted text; 1000 equals 1,000 regardless of display format.
  2. Percent properties store a fraction (0.42) and the operand is interpreted in the property's unit: the user types 42 and the filter compares 0.42 (proposal).
  3. Currency compares the numeric amount only; mixed currencies in one property are converted at the stored rate or flagged per DBS-012, and this entry inherits that decision `[unverified]` until DBS-012 is upgraded.
  4. `neq` never matches empty values (DBS-124).
  5. Non-numeric stored junk (from an import) never matches `eq` and surfaces in the row as a data issue badge, not a filter error (proposal).
  6. NaN and Infinity are rejected at validation and can never be stored or used as operands.
- **Data:** clause `{ op: 'number.eq' | 'number.neq', value: number }`.
- **API and events:** as DBS-100.
- **UI:** numeric input that follows the property's format hints (percent sign, currency code shown, not editable).
- **Repo placement:** core `packages/core/src/databases/filter-number.ts` (new), tests `packages/core/tests/filter-number.test.ts` (new).
- **Dependencies:** DBS-003, DBS-012, DBS-124.
- **Acceptance:**
  - [ ] Format-independent equality tested (1000 vs "1,000").
  - [ ] Percent unit interpretation tested.
  - [ ] NaN and Infinity rejection tested.
- **Test plan:** unit table; import-junk fixture test.
- **Sources:** proposal; number formats per `notion-inventory-01-databases.md` (concept only).
- **Baseline:** [x] operator specs `number.eq`, `number.neq` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** the operand input accepts both Western and Arabic-Indic digits and normalizes to the stored number (LAN-006).

### DBS-105 Number comparison operators (lt, lte, gt, gte)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `number.lt`, `number.lte`, `number.gt`, `number.gte` compare magnitudes.
- **Rules and edge cases:**
  1. Boundary inclusivity is part of the operator: `lte` includes the boundary, `lt` does not; tests pin all four boundaries.
  2. Percent and currency unit handling follows DBS-104 rules 2 and 3.
  3. Empty values never match any comparison (DBS-124).
  4. Non-numeric stored junk never matches and shows the data issue badge (DBS-104 rule 5).
  5. Comparisons push down to SQL with a numeric index on the value column where the property is indexed (proposal; index list decided in DBS-006).
  6. Equal values from mixed units (percent typed as 42 versus 0.42) compare after unit normalization only (DBS-104 rule 2).
- **Data:** clause `{ op: 'number.lt' | 'number.lte' | 'number.gt' | 'number.gte', value: number }`.
- **API and events:** as DBS-100; plan flag for index use exposed for tests.
- **UI:** as DBS-104.
- **Repo placement:** core `packages/core/src/databases/filter-number.ts` (new), tests `packages/core/tests/filter-number.test.ts` (new).
- **Dependencies:** DBS-003, DBS-006, DBS-012, DBS-124.
- **Acceptance:**
  - [ ] All four boundary tests pass.
  - [ ] Pushdown plan test asserts the index path when indexed.
  - [ ] Empty and junk cases tested.
- **Test plan:** unit boundary table; plan test; fuzz with random floats asserting no throw and total order.
- **Sources:** proposal.
- **Baseline:** [x] operator specs `number.lt`, `number.lte`, `number.gt`, `number.gte` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** digit normalization as in DBS-104; comparison is on value, not display, so numeral display choice never changes results.

### DBS-106 Number range operators (between, not between)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `number.between` keeps values inside an inclusive range; `number.not_between` keeps non-empty values outside it.
- **Rules and edge cases:**
  1. Both bounds are inclusive: between(1, 3) matches 1, 2 and 3.
  2. Bounds may be equal; between(2, 2) matches exactly 2.
  3. A lower bound above the upper bound is a validation error at view save time, not a silent empty result.
  4. `not_between` never matches empty values (DBS-124).
  5. Unit handling follows DBS-104 rules 2 and 3 for percent and currency.
  6. The operator decomposes to `gte` and `lte` in the query plan, so index use matches DBS-105.
- **Data:** clause `{ op: 'number.between' | 'number.not_between', min: number, max: number }`.
- **API and events:** as DBS-100.
- **UI:** two inputs labeled from and to; the validation error shows inline under the fields.
- **Repo placement:** core `packages/core/src/databases/filter-number.ts` (new), tests `packages/core/tests/filter-number.test.ts` (new).
- **Dependencies:** DBS-003, DBS-012, DBS-105, DBS-124.
- **Acceptance:**
  - [ ] Inclusive bounds, equal bounds and inverted bounds each tested.
  - [ ] Decomposition to gte/lte asserted in plan tests.
- **Test plan:** unit boundary table; validation test.
- **Sources:** proposal; range filters as a concept in `notion-inventory-01-databases.md` (not verified as an operator there).
- **Baseline:** [x] operator specs `number.between`, `number.not_between` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** from/to labels are translated; in RTL the from field renders on the right.

### DBS-107 Number emptiness operators (is empty, is not empty)

- **Parent / sub-features:** DBS-031, DBS-124. Children: none.
- **What it does:** `number.is_empty` and `number.is_not_empty` classify presence of a numeric value.
- **Rules and edge cases:**
  1. Zero is a value and never matches `is_empty`.
  2. Non-numeric stored junk (import artifact) counts as empty for filtering and raises the data issue badge (DBS-104 rule 5); the badge and the filter classification are independent, and both are tested.
  3. Missing cell equals empty (DBS-124).
  4. No operand; stored operands are dropped on view save.
- **Data:** clause `{ op: 'number.is_empty' | 'number.is_not_empty' }`.
- **API and events:** as DBS-100.
- **UI:** no value field.
- **Repo placement:** core `packages/core/src/databases/filter-number.ts` (new), tests `packages/core/tests/filter-number.test.ts` (new).
- **Dependencies:** DBS-003, DBS-012, DBS-124.
- **Acceptance:**
  - [ ] Zero-is-a-value test.
  - [ ] Junk-counts-as-empty plus badge independence test.
- **Test plan:** unit table.
- **Sources:** proposal.
- **Baseline:** [x] operator specs `number.is_empty`, `number.is_not_empty` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-108 Select equality operators (is, is not)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `select.is` keeps rows whose chosen option id equals the operand; `select.is_not` is its complement over non-empty values.
- **Rules and edge cases:**
  1. Comparison is by option id, never by label, so renaming an option never breaks a saved filter (DBS-001 rule).
  2. A filter whose option id was deleted shows "missing option" in the view editor and matches nothing until fixed; it is not auto-removed, so restoring the option (30-day soft delete, DBS-001) revives the filter.
  3. `is_not` never matches empty values (DBS-124).
  4. The operand must be exactly one option id; a list operand is a validation error pointing to DBS-109.
- **Data:** clause `{ op: 'select.is' | 'select.is_not', optionId: string }`.
- **API and events:** as DBS-100; the view config validator returns `missing_option` warnings with the option id.
- **UI:** option picker showing colors and labels; deleted operand shown with a warning style.
- **Repo placement:** core `packages/core/src/databases/filter-select.ts` (new), tests `packages/core/tests/filter-select.test.ts` (new).
- **Dependencies:** DBS-003, DBS-013, DBS-124.
- **Acceptance:**
  - [ ] Rename-stability test (filter survives option rename).
  - [ ] Deleted-option warning and no-match behavior tested.
  - [ ] Restore-revives-filter test.
- **Test plan:** unit; lifecycle test across delete and restore.
- **Sources:** AppFlowy select options with stable ids in `appflowy-inventory-02-databases-views.md` (verified as type options exist; id-stability is our design rule).
- **Baseline:** [x] operator specs `select.is`, `select.is_not` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** option labels are user text with `dir="auto"`; no comparison impact.

### DBS-109 Select set operators (is any of, is none of)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `select.is_any_of` matches when the chosen option is in the operand set; `select.is_none_of` is its complement over non-empty values.
- **Rules and edge cases:**
  1. An empty operand set is a validation error ("choose at least one option").
  2. Duplicate ids in the operand set are deduplicated on save.
  3. Deleted ids in the set behave as in DBS-108 rule 2, each shown as missing; a set whose ids are all deleted matches nothing.
  4. `is_none_of` never matches empty values (DBS-124).
  5. The set decomposes to OR-ed `select.is` clauses in the query plan; plan tests assert the decomposition.
- **Data:** clause `{ op: 'select.is_any_of' | 'select.is_none_of', optionIds: string[] }`.
- **API and events:** as DBS-100.
- **UI:** multi-option picker with chips; missing options shown struck through with a warning icon (proposal).
- **Repo placement:** core `packages/core/src/databases/filter-select.ts` (new), tests `packages/core/tests/filter-select.test.ts` (new).
- **Dependencies:** DBS-003, DBS-013, DBS-108, DBS-124.
- **Acceptance:**
  - [ ] Dedup, empty-set validation and all-deleted behavior tested.
  - [ ] Plan decomposition test.
- **Test plan:** unit table; plan test.
- **Sources:** proposal.
- **Baseline:** [x] operator specs `select.is_any_of`, `select.is_none_of` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** chips lay out in RTL order; no comparison impact.

### DBS-110 Select emptiness operators (is empty, is not empty)

- **Parent / sub-features:** DBS-031, DBS-124. Children: none.
- **What it does:** `select.is_empty` keeps rows with no chosen option; `select.is_not_empty` keeps rows with one.
- **Rules and edge cases:**
  1. A stored option id that no longer exists in the property config counts as not empty (the row still holds a value) and raises the data issue badge (proposal).
  2. Missing cell equals empty (DBS-124).
  3. No operand.
- **Data:** clause `{ op: 'select.is_empty' | 'select.is_not_empty' }`.
- **API and events:** as DBS-100.
- **UI:** no value field.
- **Repo placement:** core `packages/core/src/databases/filter-select.ts` (new), tests `packages/core/tests/filter-select.test.ts` (new).
- **Dependencies:** DBS-003, DBS-013, DBS-124.
- **Acceptance:**
  - [ ] Dangling-id classification and badge independence tested.
  - [ ] Missing cell test.
- **Test plan:** unit table.
- **Sources:** proposal.
- **Baseline:** [x] operator specs `select.is_empty`, `select.is_not_empty` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-111 Multi-select containment operators (contains, does not contain)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `multi_select.contains` keeps rows whose chosen set includes the operand option; `multi_select.does_not_contain` is its complement over non-empty values.
- **Rules and edge cases:**
  1. Comparison is by option id (DBS-108 rule 1).
  2. Deleted operand ids behave as in DBS-108 rule 2.
  3. `does_not_contain` never matches empty selections (DBS-124).
  4. A row with both the operand and other options still matches `contains` (set membership, not equality).
- **Data:** clause `{ op: 'multi_select.contains' | 'multi_select.does_not_contain', optionId: string }`.
- **API and events:** as DBS-100.
- **UI:** option picker as in DBS-108.
- **Repo placement:** core `packages/core/src/databases/filter-select.ts` (new), tests `packages/core/tests/filter-select.test.ts` (new).
- **Dependencies:** DBS-003, DBS-013, DBS-124.
- **Acceptance:**
  - [ ] Membership-versus-equality test.
  - [ ] Deleted id behavior tested.
- **Test plan:** unit table.
- **Sources:** proposal.
- **Baseline:** [x] operator specs `multi_select.contains`, `multi_select.does_not_contain` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-112 Multi-select set operators (contains all, contains any)

- **Parent / sub-features:** DBS-031. Children: none.
- **What it does:** `multi_select.contains_all` keeps rows whose chosen set includes every operand id; `multi_select.contains_any` keeps rows including at least one.
- **Rules and edge cases:**
  1. An empty operand set is a validation error.
  2. Duplicate operand ids are deduplicated on save.
  3. Deleted ids participate as in DBS-108 rule 2; `contains_all` with one deleted id can match nothing until restored.
  4. Empty row selections never match either operator (DBS-124).
  5. `contains_all` decomposes to AND-ed containment checks; `contains_any` to OR-ed; plan tests assert both.
- **Data:** clause `{ op: 'multi_select.contains_all' | 'multi_select.contains_any', optionIds: string[] }`.
- **API and events:** as DBS-100.
- **UI:** multi-option picker with chips as in DBS-109.
- **Repo placement:** core `packages/core/src/databases/filter-select.ts` (new), tests `packages/core/tests/filter-select.test.ts` (new).
- **Dependencies:** DBS-003, DBS-013, DBS-124.
- **Acceptance:**
  - [ ] All-versus-any semantics pinned with a three-option fixture.
  - [ ] Decomposition plan tests.
  - [ ] Deleted id in a contains_all set tested.
- **Test plan:** unit table; plan tests.
- **Sources:** proposal.
- **Baseline:** [x] operator specs `multi_select.contains_all`, `multi_select.contains_any` in `packages/core/src/databases/operators.ts`, matched by `matchClause`; covered by `packages/core/tests/database-filters.test.ts` and `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.
