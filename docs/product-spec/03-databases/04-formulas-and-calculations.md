# 03.04 Calculations and formulas

**Status:** reachable - `packages/core/src/fsrs.ts` exists and the import graph reaches it; `packages/core/tests/fsrs-optimizer.test.ts` imports it; not driven in a browser.

Research: AppFlowy documents formulas with property reads, arithmetic, comparisons, `if`, `ifs`, `today`, `empty`, `format`, `toNumber` and list functions, and states that a formula cannot read a related row's properties directly (use a rollup). See `../research/appflowy-inventory-02-databases-views.md` section 2.4. This spec defines Learning HUB's own language and does not reuse any product's grammar or code.

### DBS-050 [~] Column calculations

Source: Notion (calculate), AppFlowy (count all, values, unique, empty, not empty, percents, earliest, latest, range, sum, average, median, min, max; verified)
Priority: P1 Effort: M Depends on: DBS-003
Existing code: `components/tasks/TaskSummaryTable.tsx` totals a fixed set.
Summary: Per-column footer aggregate in table views, and the same function set for rollups, group headers and charts.
Acceptance:

- Sum equals manual addition on a fixture, empty cells are skipped, not zero.
- Percent calculations divide by visible (filtered) rows.
- Median of an even count averages the two middle values.
  Sub-features:
- [ ] DBS-050.1 Aggregation library in core with table-driven tests.
- [ ] DBS-050.2 Footer UI with a per-type menu.
- [ ] DBS-050.3 Shared use by rollups, groups and charts.
- **Baseline:** [~] the calculation engine exists (`aggregate` and `aggregationsFor` in `packages/core/src/databases/aggregates.ts`, `columnValues` in `query.ts`) and rollup footers render in `apps/web/src/components/databases/DatabaseTable.tsx`, but the table has no per-column footer control, so a reader cannot choose a calculation for a column.

### DBS-060 [x] Formula language and parser

Source: Notion (formula language), AppFlowy (formula syntax, verified as a source for ideas only)
Priority: P1 Effort: L Depends on: DBS-010
Existing code: none
Summary: Expression grammar: literals (number, string, boolean, date), `prop("Name")`, operators (`+ - * / % ^`, `== != < <= > >=`, `and or not`), conditionals `if(c, a, b)`, `ifs(c1, a1, c2, a2, else)`, function calls, method calls on lists and strings (`list.map(x => ...)`), and comments. Properties are referenced by id internally and by name in the text, so renames update formulas.
Acceptance:

- The parser returns positioned errors (line, column, message) and never throws.
- Renaming a property rewrites formulas that reference it.
- Strings use straight or curly quotes (curly quotes are normalized, because users type from phones and word processors).
- Parsing a 10 KB formula takes under 5 ms.
  Sub-features:
- [ ] DBS-060.1 Lexer and parser to an AST.
- [ ] DBS-060.2 Name to id resolution and rename rewrite.
- [ ] DBS-060.3 Static type checker with the inferred result type shown in the editor.
- [ ] DBS-060.4 Arabic identifiers and Arabic-Indic digit literals.
- **Baseline:** [x] `packages/core/src/databases/formula/lexer.ts` and `parser.ts` (`parseFormula`, `inferType`, `referencesOf`) implement the language, with Arabic and Eastern-Arabic digit normalization in the lexer. Tests `packages/core/tests/database-formula.test.ts` and `database-formula-fuzz.test.ts`.

### DBS-061 [x] Core function library

Source: Notion, AppFlowy
Priority: P1 Effort: L Depends on: DBS-060
Existing code: none
Summary: Functions by group. Text: `concat, join, length, lower, upper, contains, replace, replaceAll, slice, split, trim, format, toNumber, test`. Number: `abs, ceil, floor, round, sqrt, pow, min, max, sum, mean, median`. Date: `now, today, dateAdd, dateSubtract, dateBetween, year, month, day, weekday, formatDate, parseDate, startOf, endOf`. Logic: `if, ifs, empty, not`. List: `length, first, last, at, map, filter, find, some, every, sort, unique, flat, sum`. Relation helpers: `titles()`.
Acceptance:

- One test per function with normal, empty and wrong-type input.
- Empty input returns empty, not an error, unless the function is documented to error.
- All date functions respect the user's timezone and week start.
  Sub-features:
- [ ] DBS-061.1 Text functions.
- [ ] DBS-061.2 Number functions.
- [ ] DBS-061.3 Date functions with timezone tests.
- [ ] DBS-061.4 List functions with lambdas.
- [ ] DBS-061.5 Hijri conversion functions (`toHijri`, `fromHijri`).
- **Baseline:** [x] `REGISTRY` in `packages/core/src/databases/formula/functions.ts` holds 53 functions with arity checks, `CANONICAL_NAMES` for camelCase spellings and `functionNames()` for a catalogue. Tests `packages/core/tests/database-formula.test.ts`.

### DBS-062 [x] Safe evaluation

Source: general engineering
Priority: P0 Effort: M Depends on: DBS-060
Existing code: none
Summary: Formulas are untrusted input, especially from shared databases and the marketplace. Evaluation is bounded.
Acceptance:

- A step budget (default 100,000) and a depth limit stop runaway or recursive expressions with a clear error cell.
- No function reaches the network, storage or the DOM.
- A circular dependency between formula properties is detected on save and refused.
- A fuzz test runs 100,000 random ASTs without a crash or a hang.
  Sub-features:
- [ ] DBS-062.1 Step and depth budgets.
- [ ] DBS-062.2 Dependency graph and cycle detection.
- [ ] DBS-062.3 Fuzz test in CI with a fixed seed.
- **Baseline:** [x] `evaluateFormula` in `packages/core/src/databases/formula/evaluate.ts` runs on an AST with `DEFAULT_STEP_BUDGET`, `DEFAULT_DEPTH_LIMIT` and `MAX_FORMULA_BYTES` from `formula/types.ts`, refusing long regex patterns and unknown functions. Tests `packages/core/tests/database-formula-edges.test.ts` and `database-formula-fuzz.test.ts`.

### DBS-063 [x] Formula result types and formatting

Source: AppFlowy (return types: number, text, boolean, date, list, empty; number format on a formula; verified)
Priority: P1 Effort: S Depends on: DBS-060
Existing code: none
Summary: A formula's type decides its editor config (number format, date format, checkbox display).
Acceptance: a formula returning a number can be formatted as currency and still sorts and sums numerically.
Sub-features:

- [ ] DBS-063.1 Type inference to display config mapping.
- [ ] DBS-063.2 Mixed-type results show a warning.
- **Baseline:** [x] `packages/core/src/databases/formula/result-display.ts` (`NUMBER_FORMATS`, `displayConfigFor`, `mixedTypeWarning`, `resultDisplayOf`) and the error labels in `formula/types.ts`. Tests `packages/core/tests/database-formula-result-display.test.ts` and `apps/web/tests/database-formula-display.test.ts`.

### DBS-064 [x] Caching and recompute

Source: general engineering
Priority: P1 Effort: M Depends on: DBS-062
Existing code: none
Summary: Computed values are cached per row and invalidated by dependency edges (properties a formula reads, rollups it reads).
Acceptance: editing one cell recomputes only dependent formulas of that row; benchmark with 50,000 rows and 5 formulas stays under 200 ms for the initial pass.
Sub-features:

- [ ] DBS-064.1 Dependency-driven invalidation.
- [ ] DBS-064.2 Background recompute with a progress chip for big databases.
- **Baseline:** [x] `packages/core/src/databases/formula/recompute.ts` (`formulaOrder`, `computeRowFormulas`, `ParseCache`) and `formula/deps.ts` (cycle detection, `rewritePropertyReference`). Tests `packages/core/tests/database-formula-recompute.test.ts`.

### DBS-065 [ ] Formula editor

Source: AppFlowy (property and function catalogues, type label, preview-with-row picker; verified)
Priority: P1 Effort: M Depends on: DBS-060
Existing code: none
Summary: Code-style editor with autocomplete for properties and functions, inline error markers, hover docs and a live preview using a chosen row.
Acceptance: autocomplete lists properties first; an error shows under the field with the position highlighted; the preview updates as typed with a 150 ms debounce.
Sub-features:

- [ ] DBS-065.1 Editor with autocomplete.
- [ ] DBS-065.2 Function reference panel generated from the library metadata.
- [ ] DBS-065.3 Preview row picker.
- **Baseline:** [ ] no formula editor: `apps/web/src/components/databases/DatabaseCellEditor.tsx` returns null for a formula cell, and `functionNames()` in `formula/functions.ts:838` is a catalogue helper with no UI. A formula is written as JSON in the property config.

### DBS-066 [ ] Learning formulas

Source: Learning HUB original
Priority: P2 Effort: M Depends on: DBS-061, review service
Existing code: `packages/core/src/fsrs.ts`, `retention-planner`
Summary: Extra functions that connect the database to the review engine: `dueIn(cardId)`, `retention(cardId)`, `masteryOf(skillId)`, `studyMinutes(range)`. They read local data only.
Acceptance: values match the review service for fixtures; they return empty when the card or skill is unknown.
Sub-features:

- [ ] DBS-066.1 Review functions.
- [ ] DBS-066.2 Focus and worklog functions.
- **Baseline:** [ ] no learning formulas: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no retention, FSRS or review function, and nothing in `packages/core/src/databases` imports `packages/core/src/fsrs.ts`.
