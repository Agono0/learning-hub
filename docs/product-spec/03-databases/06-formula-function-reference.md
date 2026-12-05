# 03.06 Formula function reference

Notion publishes a documented formula language (version 2). This is Learning HUB's own formula language with a similar breadth: names, argument shapes and edge cases here are original design decisions, written so tests can be derived directly. Anything about Notion's behavior is limited to the fact that it offers similar function families; its exact syntax is not copied. The research file `../research/appflowy-inventory-02-databases.md` lists formula syntax for AppFlowy as unknown, so no AppFlowy syntax is assumed.

Conventions used in every entry: `Type` is the return type, `Rule` describes the semantics, `Edge` records behavior that tests must pin. All functions are pure except `now`, `today` and `random`. Errors are values (`#error: message`) stored per cell, never exceptions that blank a view (DBS-061). Each entry is one checkbox; a function counts as done only when golden tests in `packages/core/tests/formula/` cover its edge cases.

## Text functions

### FN-001 [ ] `concat(a, b, ...)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Joins values as text. Numbers use the locale-independent canonical form (no thousands separator), dates ISO 8601.
Edge cases and acceptance: Empty arguments are skipped, not rendered as 'null'. Zero arguments returns ''.

### FN-002 [ ] `join(list, separator)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Joins list items with the separator after converting each to text.
Edge cases and acceptance: An empty list returns ''. A single item returns it with no separator. Null items are dropped.

### FN-003 [ ] `length(text|list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Code point count for text (not UTF-16 units) and item count for lists.
Edge cases and acceptance: An emoji with a skin-tone modifier counts as 2 code points; document this and offer graphemes() for display length.

### FN-004 [x] `graphemes(text)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: User-perceived character count using Unicode extended grapheme clusters.
Edge cases and acceptance: Arabic text with combining marks counts the base letter plus its marks as one.
- **Baseline:** [x] `graphemes` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, counting extended grapheme clusters through `Intl.Segmenter` with a combining-mark fallback; Arabic letter-plus-marks counts as one. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-005 [ ] `lower(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Locale-neutral lowercase using Unicode simple case mapping.
Edge cases and acceptance: Turkish dotted/dotless i is not special-cased unless a locale argument is given (lower(text, 'tr')).

### FN-006 [ ] `upper(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Locale-neutral uppercase; the German sharp s maps to SS under full mapping.
Edge cases and acceptance: Documented difference from lower(upper(x)).

### FN-007 [ ] `trim(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Removes leading and trailing Unicode whitespace, including no-break space and the zero-width no-break space.
Edge cases and acceptance: Does not remove zero-width joiners (they carry meaning in Arabic and Indic scripts).

### FN-008 [ ] `replace(text, find, with)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Replaces the first literal occurrence.
Edge cases and acceptance: find='' returns text unchanged (no infinite insertion).

### FN-009 [ ] `replaceAll(text, find, with)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Replaces every non-overlapping literal occurrence, left to right.
Edge cases and acceptance: Replacing 'aa' in 'aaa' yields one replacement, leaving the last 'a'.

### FN-010 [x] `regexReplace(text, pattern, with)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Replaces matches of an RE2-style pattern; capture groups are referenced as $1.
Edge cases and acceptance: Patterns that need backtracking are rejected at save time, not at evaluation (ReDoS safety). Pattern length max 500.
- **Baseline:** [x] `regexReplace` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`; it rejects a pattern over 500 characters, a backreference, a lookbehind or a quantified group, both when the property is saved (`assertFormulaSaveable` in `packages/core/src/databases/formula-bridge.ts`) and before matching, and supports `$1` groups. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-011 [ ] `test(text, pattern)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: True if the RE2-style pattern matches anywhere.
Edge cases and acceptance: Invalid pattern is a formula error shown on the property, not a blank cell.

### FN-012 [ ] `contains(text|list, needle)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: Substring test for text, membership test for lists.
Edge cases and acceptance: Case-sensitive. A containsIgnoreCase helper exists for text; Arabic letter variants (alef forms) are NOT folded unless normalizeAr() is applied first.

### FN-013 [x] `startsWith(text, prefix)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: Prefix test, case-sensitive.
Edge cases and acceptance: Empty prefix returns true.
- **Baseline:** [x] `startsWith` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, case sensitive and true for an empty prefix. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-014 [x] `endsWith(text, suffix)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: Suffix test, case-sensitive.
Edge cases and acceptance: Empty suffix returns true.
- **Baseline:** [x] `endsWith` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, case sensitive and true for an empty suffix. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-015 [ ] `slice(text|list, start, end?)`

Returns: text|list Priority: P0 Depends on: DBS-050
Rule: Half-open range; negative indexes count from the end.
Edge cases and acceptance: Out-of-range indexes clamp rather than error; slice('abc', 2, 1) returns ''.

### FN-016 [ ] `split(text, separator)`

Returns: list<text> Priority: P0 Depends on: DBS-050
Rule: Splits on a literal separator.
Edge cases and acceptance: split('', ',') returns an empty list, not a list with ''.

### FN-017 [x] `repeat(text, n)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Repeats n times; n capped at 1000 and result capped at 100,000 characters.
Edge cases and acceptance: Exceeding the cap is an error, never silent truncation.
- **Baseline:** [x] `repeat` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`: more than 1000 repetitions or more than 100,000 characters is a `#VALUE` error, never a truncated string. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-018 [x] `padStart(text, length, pad)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Left-pads to length using the pad string.
Edge cases and acceptance: pad='' is an error.
- **Baseline:** [x] `padStart` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`; an empty pad string is a `#VALUE` error. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-019 [ ] `format(value, pattern)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Formats numbers and dates with a pattern such as '0,0.00' or 'YYYY-MM-DD'.
Edge cases and acceptance: The pattern language is documented in one table; unknown tokens are errors.

### FN-020 [x] `normalizeAr(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Arabic search normalization: unify alef forms, ya and alef maksura, ta marbuta and ha, strip tashkeel and tatweel, map Arabic-Indic digits to ASCII.
Edge cases and acceptance: Used by search and by comparisons the user opts into. Idempotent.
- **Baseline:** [x] `normalizeAr` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`: unifies alef, ya and ta marbuta, strips tashkeel and tatweel, maps Arabic-Indic digits to ASCII, and is idempotent. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-021 [ ] `toNumber(text)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Parses decimal text including Arabic-Indic and Persian digits and the Arabic decimal separator.
Edge cases and acceptance: '1,234.5' parses; '1.234,5' parses only when locale is given; non-numeric returns an error value, not 0.

### FN-022 [x] `slug(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Lowercase, ASCII where transliteration is defined, hyphen separated, keeps Arabic letters.
Edge cases and acceptance: Used for page link anchors (BLK-023).

## Number functions
- **Baseline:** [x] `slug` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`: lowercases, folds Latin accents through NFKD, hyphen separates and keeps Arabic letters. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-023 [ ] `abs(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Absolute value.
Edge cases and acceptance: abs(-0) is 0.

### FN-024 [ ] `round(n, places?)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Round half away from zero to places (default 0).
Edge cases and acceptance: round(2.5)=3, round(-2.5)=-3. Binary floating point artifacts are avoided by decimal arithmetic (see DBS-050.3).

### FN-025 [ ] `roundEven(n, places?)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Banker's rounding.
Edge cases and acceptance: roundEven(2.5)=2, roundEven(3.5)=4.

### FN-026 [ ] `floor(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Largest integer not greater than n.
Edge cases and acceptance: floor(-1.1)=-2.

### FN-027 [ ] `ceil(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Smallest integer not less than n.
Edge cases and acceptance: ceil(-1.9)=-1.

### FN-028 [ ] `trunc(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Removes the fractional part.
Edge cases and acceptance: trunc(-1.9)=-1.

### FN-029 [ ] `min(a, b, ...)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Smallest argument; also min(list).
Edge cases and acceptance: Empty list returns null, not Infinity.

### FN-030 [ ] `max(a, b, ...)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Largest argument; also max(list).
Edge cases and acceptance: Empty list returns null.

### FN-031 [ ] `sum(list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Sum with decimal arithmetic.
Edge cases and acceptance: Null items are skipped; non-numeric items are an error naming the index.

### FN-032 [ ] `mean(list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Arithmetic mean over numeric items.
Edge cases and acceptance: Empty returns null.

### FN-033 [ ] `median(list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Middle value; mean of the two middle values for even counts.
Edge cases and acceptance: Empty returns null.

### FN-034 [ ] `mod(a, b)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Remainder with the sign of the divisor (mathematical modulo).
Edge cases and acceptance: mod(-1, 5)=4. b=0 is an error.

### FN-035 [ ] `pow(a, b)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Exponentiation.
Edge cases and acceptance: Results over 1e308 are an error, not Infinity.

### FN-036 [ ] `sqrt(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Square root.
Edge cases and acceptance: Negative input is an error.

### FN-037 [ ] `log(n, base?)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Natural log by default.
Edge cases and acceptance: n<=0 is an error.

### FN-038 [ ] `clamp(n, lo, hi)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Limits n to the range.
Edge cases and acceptance: lo>hi is an error.

### FN-039 [ ] `sign(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: -1, 0 or 1.

### FN-040 [ ] `percent(part, whole)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: part/whole*100, null when whole is 0.
Edge cases and acceptance: Avoids a division error in progress formulas.

### FN-041 [x] `random()`

Returns: number Priority: P1 Depends on: DBS-050
Rule: A value in [0,1) re-evaluated only on user request.
Edge cases and acceptance: Never recomputed on load, so a page does not change by itself; stored in the cell until refreshed.

## Date functions
- **Baseline:** [x] `random` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and draws inside [0, 1) on each evaluation; keeping the value a cell shows until a refresh is the recompute cache (DBS-064), not the function. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-042 [ ] `now()`

Returns: date-time Priority: P1 Depends on: DBS-050
Rule: The current instant.
Edge cases and acceptance: Re-evaluates when the page opens, and at most once per minute while open. Not suitable for sort keys (DBS-062 warns).

### FN-043 [ ] `today()`

Returns: date Priority: P1 Depends on: DBS-050
Rule: The current local date in the workspace timezone.
Edge cases and acceptance: Cairo has no fixed DST rule in some years; use IANA data, never fixed offsets.

### FN-044 [x] `date(y, m, d)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Builds a date.
Edge cases and acceptance: Invalid dates (Feb 30) are an error, not rolled over.
- **Baseline:** [x] `date` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and builds a real calendar day: Feb 30 and April 31 are `#VALUE` errors, never rolled over. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-045 [ ] `year(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Calendar year.
Edge cases and acceptance: Hijri year via hijri(d).year (DBS-065).

### FN-046 [ ] `month(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: 1-12.

### FN-047 [ ] `day(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Day of month.

### FN-048 [ ] `weekday(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: 1 (first day of the workspace week) to 7.
Edge cases and acceptance: Respects the week-start setting (Saturday for many Arabic locales).

### FN-049 [ ] `dateAdd(d, n, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Adds n units: day, week, month, year, hour, minute.
Edge cases and acceptance: Month addition clamps to the month end: Jan 31 + 1 month = Feb 28/29.

### FN-050 [ ] `dateSub(d, n, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Subtracts n units, same clamping rules.

### FN-051 [ ] `dateBetween(a, b, unit)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Whole units from b to a, truncated toward zero.
Edge cases and acceptance: Documented sign: dateBetween(later, earlier, 'day') is positive.

### FN-052 [ ] `startOf(d, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Start of week, month, year or day.
Edge cases and acceptance: Week uses the workspace week start.

### FN-053 [ ] `endOf(d, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Last instant of the unit.

### FN-054 [ ] `formatDate(d, pattern)`

Returns: text Priority: P1 Depends on: DBS-050
Rule: Formats with locale names (Arabic month names available).
Edge cases and acceptance: Digits follow the numeral-system setting.

### FN-055 [ ] `parseDate(text, pattern?)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Parses dates; without a pattern accepts ISO 8601 only.
Edge cases and acceptance: Ambiguous 03/04/2026 is never guessed.

### FN-056 [x] `timestamp(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Milliseconds since epoch.
- **Baseline:** [x] `timestamp` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, returning epoch milliseconds. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-057 [x] `daysUntil(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Whole calendar days from today to d, negative if past.
Edge cases and acceptance: Used by exam countdowns (LRN-003.2).
- **Baseline:** [x] `daysUntil` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, counting whole calendar days from today in the evaluation time zone. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-058 [~] `hijri(d)`

Returns: record Priority: P1 Depends on: DBS-050
Rule: Returns {year, month, day, monthName} in the Umm al-Qura calendar.
Edge cases and acceptance: Fixed table range 1300-1600 AH; outside the table is an error.

## Logic and list functions
- **Baseline:** [~] `hijri` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and reads the Umm al-Qura calendar through ICU, refusing a year outside 1300 to 1600 AH. The value model has no record type, so it returns the four fields as a list: year, month, day, month name. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-059 [ ] `if(cond, a, b)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Lazy: only the chosen branch is evaluated.
Edge cases and acceptance: cond must be boolean; a non-boolean is an error, never truthy coercion.

### FN-060 [ ] `ifs(c1, v1, c2, v2, ..., else)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First true condition wins.
Edge cases and acceptance: Missing else with no match returns null.

### FN-061 [ ] `and(a, b, ...)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: Short-circuit conjunction.

### FN-062 [ ] `or(a, b, ...)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: Short-circuit disjunction.

### FN-063 [ ] `not(a)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: Negation.

### FN-064 [ ] `empty(v)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: True for null, '', empty list.
Edge cases and acceptance: 0 and false are not empty.

### FN-065 [x] `coalesce(a, b, ...)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First non-empty argument.
- **Baseline:** [x] `coalesce` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`: the first argument that is not null, not blank text and not an empty list, else null. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-066 [x] `map(list, x => expr)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Transforms each item.
Edge cases and acceptance: Lambda sees only its parameter and read-only row properties.
- **Baseline:** [x] `map` was already implemented in the evaluator in `packages/core/src/databases/formula/evaluate.ts` and is now also in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` so `hasFunction` and the editor catalogue see it; the lambda sees only its parameter and read-only row properties. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-067 [x] `filter(list, x => cond)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Keeps matching items.
- **Baseline:** [x] `filter` was already implemented in the evaluator in `packages/core/src/databases/formula/evaluate.ts` and is now also in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-068 [x] `find(list, x => cond)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First match or null.
- **Baseline:** [x] `find` was already implemented in the evaluator in `packages/core/src/databases/formula/evaluate.ts` and is now also in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, returning the first match or null. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-069 [x] `some(list, x => cond)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: True if any item matches.
- **Baseline:** [x] `some` was already implemented in the evaluator in `packages/core/src/databases/formula/evaluate.ts` and is now also in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-070 [x] `every(list, x => cond)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: True if all items match; true for empty list.
- **Baseline:** [x] `every` was already implemented in the evaluator in `packages/core/src/databases/formula/evaluate.ts` and is now also in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, true for an empty list. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-071 [x] `sort(list, x => key?)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Stable ascending sort; keys compared by type.
Edge cases and acceptance: Mixed types sort by type order: number, text, date, boolean, null last.
- **Baseline:** [x] `sort` keeps its direction form and now also takes a key lambda, `sort(list, x => key)`, in `packages/core/src/databases/formula/evaluate.ts`: stable, keys compared by type through `compareValues`. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-072 [ ] `unique(list)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Removes duplicates keeping first occurrence.
Edge cases and acceptance: Equality is by value for text and numbers, by id for relations.

### FN-073 [ ] `flat(list)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Flattens one level.

### FN-074 [ ] `first(list)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First item or null.

### FN-075 [ ] `last(list)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Last item or null.

### FN-076 [ ] `at(list, i)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Item at index; negative counts from the end.
Edge cases and acceptance: Out-of-range returns null.

### FN-077 [x] `count(list)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Number of items.
- **Baseline:** [x] `count` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, counting list items. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-078 [x] `countIf(list, x => cond)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Items matching.
- **Baseline:** [x] `countIf` runs in the evaluator in `packages/core/src/databases/formula/evaluate.ts` as a lambda over the list, and is registered in `packages/core/src/databases/formula/functions.ts`. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-079 [x] `reduce(list, (acc, x) => expr, init)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Fold with a step limit.
Edge cases and acceptance: Step budget 100,000 per evaluation; over it is an error (DBS-063).

## Row and database functions
- **Baseline:** [x] `reduce` runs in the evaluator in `packages/core/src/databases/formula/evaluate.ts` with a two-parameter lambda and the shared 100,000 step budget, so an expensive fold returns `#BUDGET` rather than hanging. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-080 [ ] `prop('Name')`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Reads a property of this row by name.
Edge cases and acceptance: Renaming a property rewrites formulas that reference it (DBS-064).

### FN-081 [x] `id()`

Returns: text Priority: P1 Depends on: DBS-050
Rule: The row's stable id.
- **Baseline:** [x] `id` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, reading the row id the evaluator passes in `RuntimeOptions.row`. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-082 [x] `created()`

Returns: date-time Priority: P1 Depends on: DBS-050
Rule: Row creation time.
- **Baseline:** [x] `created` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, reading the row creation time. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-083 [x] `edited()`

Returns: date-time Priority: P1 Depends on: DBS-050
Rule: Last edit time of the row.
Edge cases and acceptance: Does not change when only formula results change.
- **Baseline:** [x] `edited` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, reading the row edit time; a formula result changing does not touch it. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-084 [~] `rel('Course')`

Returns: list<row> Priority: P1 Depends on: DBS-050
Rule: Rows referenced through a relation property.
Edge cases and acceptance: Missing target page (deleted) is skipped and counted in a hidden 'missing' number.
- **Baseline:** [~] `rel` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and resolves through the relation resolver `localRelations` in `packages/core/src/databases/formula-bridge.ts`. Deleted targets are skipped; the hidden `missing` count the entry asks for is not exposed, and a row has no value type of its own, so the list holds row ids. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-085 [x] `lookup(relation, 'Property')`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Reads a property from each related row.
- **Baseline:** [x] `lookup` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, reading a property by name from each related row through the same resolver. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-086 [x] `rollup(relation, 'Property', fn)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Aggregates a related property with fn: sum, mean, count, min, max, earliest, latest, unique, percentChecked.
Edge cases and acceptance: Rollups form a dependency graph; cycles are rejected at save time.
- **Baseline:** [x] `rollup` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` with sum, mean, count, min, max, earliest, latest, unique and percentChecked. Relation reads go through the resolver and read stored cells, so a rollup cannot form a cycle; `prop` cycles are still refused at save time by `detectCycles`. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-087 [~] `link(page)`

Returns: page-ref Priority: P1 Depends on: DBS-050
Rule: Makes a clickable page link value.
- **Baseline:** [~] `link` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and returns the page as text. The value model has no page-ref kind, so a cell cannot render it as a clickable link yet. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-088 [x] `url(text)`

Returns: url Priority: P1 Depends on: DBS-050
Rule: Validates and returns a URL value.
Edge cases and acceptance: Only http, https and mailto are valid.
- **Baseline:** [x] `url` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and rejects anything but http, https and mailto as `#VALUE`; it returns the URL as text. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-089 [~] `style(text, color?, weight?)`

Returns: styled text Priority: P1 Depends on: DBS-050
Rule: Renders text with limited styling for the cell.
Edge cases and acceptance: No HTML; only theme tokens are accepted so dark mode stays readable.
- **Baseline:** [~] `style` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and accepts only theme tokens (ten colours, four weights), rejecting a hex colour or an unknown weight. The value model carries no style, so it returns plain text and a cell does not yet render the colour or weight. Covered by `packages/core/tests/database-formula-functions.test.ts`.

### FN-090 [x] `bar(value, max)`

Returns: visual Priority: P1 Depends on: DBS-050
Rule: A progress bar cell.
Edge cases and acceptance: Clamps between 0 and max; max=0 renders empty.
- **Baseline:** [x] `bar` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts`, clamping between 0 and max and rendering an empty bar at max 0 as a ten-cell text bar. Covered by `packages/core/tests/database-formula-functions.test.ts`.

Research inputs: `../research/coda-inventory-01-tables-formulas.md`, `../research/coda-inventory-02-automations-packs-pricing.md` and `../research/airtable-inventory-01-views-automations-interfaces.md`. A viewer-dependent filter is not row-level security, and a personal or locked view is not data isolation. Pack security docs were not retrieved, and pricing and quota are unsettled.
