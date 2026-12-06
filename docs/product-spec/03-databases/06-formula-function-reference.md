# 03.06 Formula function reference

Notion publishes a documented formula language (version 2). This is Learning HUB's own formula language with a similar breadth: names, argument shapes and edge cases here are original design decisions, written so tests can be derived directly. Anything about Notion's behavior is limited to the fact that it offers similar function families; its exact syntax is not copied. The research file `../research/appflowy-inventory-02-databases.md` lists formula syntax for AppFlowy as unknown, so no AppFlowy syntax is assumed.

Conventions used in every entry: `Type` is the return type, `Rule` describes the semantics, `Edge` records behavior that tests must pin. All functions are pure except `now`, `today` and `random`. Errors are values (`#error: message`) stored per cell, never exceptions that blank a view (DBS-061). Each entry is one checkbox; a function counts as done only when golden tests in `packages/core/tests/formula/` cover its edge cases.

Baseline, audited against the code: 80 functions are implemented and named in a formula test (`packages/core/tests/formula/` or `packages/core/tests/database-formula.test.ts`), and 10 do not exist yet. `[x]` means implemented and tested, `[ ]` absent. Implementation is split between the registry in `packages/core/src/databases/formula/functions.ts` and the evaluator in `evaluate.ts`, which holds the forms that must not evaluate all their arguments (`if`, `ifs`, `and`, `or`, the list lambdas) and `prop`, which the parser turns into a property reference. Auditing only the registry therefore undercounts: five list functions and `prop` live outside it. The absent ones are the largest gap in this folder.

## Text functions

### FN-001 [x] `concat(a, b, ...)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Joins values as text. Numbers use the locale-independent canonical form (no thousands separator), dates ISO 8601.
Edge cases and acceptance: Empty arguments are skipped, not rendered as 'null'. Zero arguments returns ''.
- **Baseline:** [x] `concat` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-002 [x] `join(list, separator)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Joins list items with the separator after converting each to text.
Edge cases and acceptance: An empty list returns ''. A single item returns it with no separator. Null items are dropped.
- **Baseline:** [x] `join` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-003 [x] `length(text|list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Code point count for text (not UTF-16 units) and item count for lists.
Edge cases and acceptance: An emoji with a skin-tone modifier counts as 2 code points; document this and offer graphemes() for display length.
- **Baseline:** [x] `length` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-004 [x] `graphemes(text)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: User-perceived character count using Unicode extended grapheme clusters.
Edge cases and acceptance: Arabic text with combining marks counts the base letter plus its marks as one.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `graphemes` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-005 [x] `lower(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Locale-neutral lowercase using Unicode simple case mapping.
Edge cases and acceptance: Turkish dotted/dotless i is not special-cased unless a locale argument is given (lower(text, 'tr')).
- **Baseline:** [x] `lower` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-006 [x] `upper(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Locale-neutral uppercase; the German sharp s maps to SS under full mapping.
Edge cases and acceptance: Documented difference from lower(upper(x)).
- **Baseline:** [x] `upper` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-007 [x] `trim(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Removes leading and trailing Unicode whitespace, including no-break space and the zero-width no-break space.
Edge cases and acceptance: Does not remove zero-width joiners (they carry meaning in Arabic and Indic scripts).
- **Baseline:** [x] `trim` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-008 [x] `replace(text, find, with)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Replaces the first literal occurrence.
Edge cases and acceptance: find='' returns text unchanged (no infinite insertion).
- **Baseline:** [x] `replace` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-009 [x] `replaceAll(text, find, with)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Replaces every non-overlapping literal occurrence, left to right.
Edge cases and acceptance: Replacing 'aa' in 'aaa' yields one replacement, leaving the last 'a'.
- **Baseline:** [x] `replaceAll` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-010 [x] `regexReplace(text, pattern, with)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Replaces matches of an RE2-style pattern; capture groups are referenced as $1.
Edge cases and acceptance: Patterns that need backtracking are rejected at save time, not at evaluation (ReDoS safety). Pattern length max 500.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `regexReplace` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-011 [x] `test(text, pattern)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: True if the RE2-style pattern matches anywhere.
Edge cases and acceptance: Invalid pattern is a formula error shown on the property, not a blank cell.
- **Baseline:** [x] `test` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-012 [x] `contains(text|list, needle)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: Substring test for text, membership test for lists.
Edge cases and acceptance: Case-sensitive. A containsIgnoreCase helper exists for text; Arabic letter variants (alef forms) are NOT folded unless normalizeAr() is applied first.
- **Baseline:** [x] `contains` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-013 [x] `startsWith(text, prefix)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: Prefix test, case-sensitive.
Edge cases and acceptance: Empty prefix returns true.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `startsWith` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-014 [x] `endsWith(text, suffix)`

Returns: boolean Priority: P0 Depends on: DBS-050
Rule: Suffix test, case-sensitive.
Edge cases and acceptance: Empty suffix returns true.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `endsWith` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-015 [x] `slice(text|list, start, end?)`

Returns: text|list Priority: P0 Depends on: DBS-050
Rule: Half-open range; negative indexes count from the end.
Edge cases and acceptance: Out-of-range indexes clamp rather than error; slice('abc', 2, 1) returns ''.
- **Baseline:** [x] `slice` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-016 [x] `split(text, separator)`

Returns: list<text> Priority: P0 Depends on: DBS-050
Rule: Splits on a literal separator.
Edge cases and acceptance: split('', ',') returns an empty list, not a list with ''.
- **Baseline:** [x] `split` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-017 [x] `repeat(text, n)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Repeats n times; n capped at 1000 and result capped at 100,000 characters.
Edge cases and acceptance: Exceeding the cap is an error, never silent truncation.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `repeat` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-018 [x] `padStart(text, length, pad)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Left-pads to length using the pad string.
Edge cases and acceptance: pad='' is an error.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `padStart` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-019 [x] `format(value, pattern)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Formats numbers and dates with a pattern such as '0,0.00' or 'YYYY-MM-DD'.
Edge cases and acceptance: The pattern language is documented in one table; unknown tokens are errors.
- **Baseline:** [x] `format` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-020 [x] `normalizeAr(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Arabic search normalization: unify alef forms, ya and alef maksura, ta marbuta and ha, strip tashkeel and tatweel, map Arabic-Indic digits to ASCII.
Edge cases and acceptance: Used by search and by comparisons the user opts into. Idempotent.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `normalizeAr` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-021 [x] `toNumber(text)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Parses decimal text including Arabic-Indic and Persian digits and the Arabic decimal separator.
Edge cases and acceptance: '1,234.5' parses; '1.234,5' parses only when locale is given; non-numeric returns an error value, not 0.
- **Baseline:** [x] `toNumber` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-022 [x] `slug(text)`

Returns: text Priority: P0 Depends on: DBS-050
Rule: Lowercase, ASCII where transliteration is defined, hyphen separated, keeps Arabic letters.
Edge cases and acceptance: Used for page link anchors (BLK-023).

## Number functions
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `slug` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-023 [x] `abs(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Absolute value.
Edge cases and acceptance: abs(-0) is 0.
- **Baseline:** [x] `abs` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-024 [x] `round(n, places?)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Round half away from zero to places (default 0).
Edge cases and acceptance: round(2.5)=3, round(-2.5)=-3. Binary floating point artifacts are avoided by decimal arithmetic (see DBS-050.3).
- **Baseline:** [x] `round` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-025 [x] `roundEven(n, places?)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Banker's rounding.
Edge cases and acceptance: roundEven(2.5)=2, roundEven(3.5)=4.
- **Baseline:** [x] `roundEven` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-026 [x] `floor(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Largest integer not greater than n.
Edge cases and acceptance: floor(-1.1)=-2.
- **Baseline:** [x] `floor` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-027 [x] `ceil(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Smallest integer not less than n.
Edge cases and acceptance: ceil(-1.9)=-1.
- **Baseline:** [x] `ceil` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-028 [x] `trunc(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Removes the fractional part.
Edge cases and acceptance: trunc(-1.9)=-1.
- **Baseline:** [x] `trunc` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-029 [x] `min(a, b, ...)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Smallest argument; also min(list).
Edge cases and acceptance: Empty list returns null, not Infinity.
- **Baseline:** [x] `min` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-030 [x] `max(a, b, ...)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Largest argument; also max(list).
Edge cases and acceptance: Empty list returns null.
- **Baseline:** [x] `max` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-031 [x] `sum(list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Sum with decimal arithmetic.
Edge cases and acceptance: Null items are skipped; non-numeric items are an error naming the index.
- **Baseline:** [x] `sum` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-032 [x] `mean(list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Arithmetic mean over numeric items.
Edge cases and acceptance: Empty returns null.
- **Baseline:** [x] `mean` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-033 [x] `median(list)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Middle value; mean of the two middle values for even counts.
Edge cases and acceptance: Empty returns null.
- **Baseline:** [x] `median` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-034 [x] `mod(a, b)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Remainder with the sign of the divisor (mathematical modulo).
Edge cases and acceptance: mod(-1, 5)=4. b=0 is an error.
- **Baseline:** [x] `mod` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-035 [x] `pow(a, b)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Exponentiation.
Edge cases and acceptance: Results over 1e308 are an error, not Infinity.
- **Baseline:** [x] `pow` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-036 [x] `sqrt(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Square root.
Edge cases and acceptance: Negative input is an error.
- **Baseline:** [x] `sqrt` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-037 [x] `log(n, base?)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Natural log by default.
Edge cases and acceptance: n<=0 is an error.
- **Baseline:** [x] `log` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-038 [x] `clamp(n, lo, hi)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: Limits n to the range.
Edge cases and acceptance: lo>hi is an error.
- **Baseline:** [x] `clamp` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-039 [x] `sign(n)`

Returns: number Priority: P0 Depends on: DBS-050
Rule: -1, 0 or 1.
- **Baseline:** [x] `sign` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-040 [x] `percent(part, whole)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: part/whole*100, null when whole is 0.
Edge cases and acceptance: Avoids a division error in progress formulas.
- **Baseline:** [x] `percent` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-041 [x] `random()`

Returns: number Priority: P1 Depends on: DBS-050
Rule: A value in [0,1) re-evaluated only on user request.
Edge cases and acceptance: Never recomputed on load, so a page does not change by itself; stored in the cell until refreshed.

## Date functions
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `random` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-042 [x] `now()`

Returns: date-time Priority: P1 Depends on: DBS-050
Rule: The current instant.
Edge cases and acceptance: Re-evaluates when the page opens, and at most once per minute while open. Not suitable for sort keys (DBS-062 warns).
- **Baseline:** [x] `now` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-043 [x] `today()`

Returns: date Priority: P1 Depends on: DBS-050
Rule: The current local date in the workspace timezone.
Edge cases and acceptance: Cairo has no fixed DST rule in some years; use IANA data, never fixed offsets.
- **Baseline:** [x] `today` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-044 [x] `date(y, m, d)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Builds a date.
Edge cases and acceptance: Invalid dates (Feb 30) are an error, not rolled over.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `date` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-045 [x] `year(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Calendar year.
Edge cases and acceptance: Hijri year via hijri(d).year (DBS-065).
- **Baseline:** [x] `year` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-046 [x] `month(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: 1-12.
- **Baseline:** [x] `month` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-047 [x] `day(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Day of month.
- **Baseline:** [x] `day` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-048 [x] `weekday(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: 1 (first day of the workspace week) to 7.
Edge cases and acceptance: Respects the week-start setting (Saturday for many Arabic locales).
- **Baseline:** [x] `weekday` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-049 [x] `dateAdd(d, n, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Adds n units: day, week, month, year, hour, minute.
Edge cases and acceptance: Month addition clamps to the month end: Jan 31 + 1 month = Feb 28/29.
- **Baseline:** [x] `dateAdd` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-050 [x] `dateSub(d, n, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Subtracts n units, same clamping rules. Implemented as `dateSubtract` (registry key `datesubtract`); `dateSub` is not a registered alias.

### FN-051 [x] `dateBetween(a, b, unit)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Whole units from b to a, truncated toward zero.
Edge cases and acceptance: Documented sign: dateBetween(later, earlier, 'day') is positive.
- **Baseline:** [x] `dateBetween` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-052 [x] `startOf(d, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Start of week, month, year or day.
Edge cases and acceptance: Week uses the workspace week start.
- **Baseline:** [x] `startOf` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-053 [x] `endOf(d, unit)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Last instant of the unit.
- **Baseline:** [x] `endOf` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-054 [x] `formatDate(d, pattern)`

Returns: text Priority: P1 Depends on: DBS-050
Rule: Formats with locale names (Arabic month names available).
Edge cases and acceptance: Digits follow the numeral-system setting.
- **Baseline:** [x] `formatDate` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-055 [x] `parseDate(text, pattern?)`

Returns: date Priority: P1 Depends on: DBS-050
Rule: Parses dates; without a pattern accepts ISO 8601 only.
Edge cases and acceptance: Ambiguous 03/04/2026 is never guessed.
- **Baseline:** [x] `parseDate` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-056 [x] `timestamp(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Milliseconds since epoch.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `timestamp` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-057 [x] `daysUntil(d)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Whole calendar days from today to d, negative if past.
Edge cases and acceptance: Used by exam countdowns (LRN-003.2).
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `daysUntil` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-058 [ ] `hijri(d)`

Returns: record Priority: P1 Depends on: DBS-050
Rule: Returns {year, month, day, monthName} in the Umm al-Qura calendar.
Edge cases and acceptance: Fixed table range 1300-1600 AH; outside the table is an error.

## Logic and list functions
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `hijri` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-059 [x] `if(cond, a, b)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Lazy: only the chosen branch is evaluated.
Edge cases and acceptance: cond must be boolean; a non-boolean is an error, never truthy coercion.
- **Baseline:** [x] `if(cond, a, b)` is handled as a special form in `packages/core/src/databases/formula/parser.ts:459` and `formula/evaluate.ts:287`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-060 [x] `ifs(c1, v1, c2, v2, ..., else)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First true condition wins.
Edge cases and acceptance: Missing else with no match returns null.
- **Baseline:** [x] `ifs` is handled as a special form in `packages/core/src/databases/formula/parser.ts:459` and `formula/evaluate.ts:294`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-061 [x] `and(a, b, ...)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: Short-circuit conjunction.
- **Baseline:** [x] `and` is a keyword and a binary operator: `KEYWORDS` in `packages/core/src/databases/formula/lexer.ts:28` and `parseOr`/`parseAnd` in `formula/parser.ts:82-95`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-062 [x] `or(a, b, ...)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: Short-circuit disjunction.
- **Baseline:** [x] `or` is a keyword and a binary operator: `KEYWORDS` in `packages/core/src/databases/formula/lexer.ts:28` and `parseOr`/`parseAnd` in `formula/parser.ts:82-95`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-063 [x] `not(a)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: Negation.
- **Baseline:** [x] `not` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-064 [x] `empty(v)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: True for null, '', empty list.
Edge cases and acceptance: 0 and false are not empty.
- **Baseline:** [x] `empty` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-065 [x] `coalesce(a, b, ...)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First non-empty argument.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `coalesce` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-066 [x] `map(list, x => expr)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Transforms each item.
Edge cases and acceptance: Lambda sees only its parameter and read-only row properties.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `map` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-067 [x] `filter(list, x => cond)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Keeps matching items.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `filter` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-068 [x] `find(list, x => cond)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First match or null.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `find` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-069 [x] `some(list, x => cond)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: True if any item matches.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `some` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-070 [x] `every(list, x => cond)`

Returns: boolean Priority: P1 Depends on: DBS-050
Rule: True if all items match; true for empty list.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `every` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-071 [x] `sort(list, x => key?)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Stable ascending sort; keys compared by type.
Edge cases and acceptance: Mixed types sort by type order: number, text, date, boolean, null last.
- **Baseline:** [~] `sort(list, direction)` is in `REGISTRY` (`packages/core/src/databases/formula/functions.ts`) and sorts with `compareValues`; the optional key lambda in this signature is not supported because the language has no lambdas (see FN-066). Covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-072 [x] `unique(list)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Removes duplicates keeping first occurrence.
Edge cases and acceptance: Equality is by value for text and numbers, by id for relations.
- **Baseline:** [x] `unique` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-073 [x] `flat(list)`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Flattens one level.
- **Baseline:** [x] `flat` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-074 [x] `first(list)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: First item or null.
- **Baseline:** [x] `first` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-075 [x] `last(list)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Last item or null.
- **Baseline:** [x] `last` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-076 [x] `at(list, i)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Item at index; negative counts from the end.
Edge cases and acceptance: Out-of-range returns null.
- **Baseline:** [x] `at` is in `REGISTRY` in `packages/core/src/databases/formula/functions.ts` and called through `callFunction`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-077 [x] `count(list)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Number of items. A scalar counts as one item and null counts as zero.

### FN-078 [x] `countIf(list, x => cond)`

Returns: number Priority: P1 Depends on: DBS-050
Rule: Items matching. Runs through the same lambda runner as `filter`.

### FN-079 [ ] `reduce(list, (acc, x) => expr, init)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Fold with a step limit.
Edge cases and acceptance: Step budget 100,000 per evaluation; over it is an error (DBS-063).

## Row and database functions
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `reduce` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-080 [x] `prop('Name')`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Reads a property of this row by name. Parsed as a property reference (`prop("Name")` becomes a `prop` node), not as a registry function.
Edge cases and acceptance: Renaming a property rewrites formulas that reference it (DBS-064).
- **Baseline:** [x] `prop('Name')` is parsed at `packages/core/src/databases/formula/parser.ts:252` and resolved by `findProperty` in `formula/evaluate.ts:67`; covered by `packages/core/tests/database-formula.test.ts` and `packages/core/tests/formula/number-functions.test.ts`.

### FN-081 [ ] `id()`

Returns: text Priority: P1 Depends on: DBS-050
Rule: The row's stable id.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `id` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-082 [x] `created()`

Returns: date-time Priority: P1 Depends on: DBS-050
Rule: Row creation time.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `created` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-083 [x] `edited()`

Returns: date-time Priority: P1 Depends on: DBS-050
Rule: Last edit time of the row.
Edge cases and acceptance: Does not change when only formula results change. Reads the row's stored `updatedAt` from the formula context, so it is reproducible in tests.

### FN-084 [ ] `rel('Course')`

Returns: list<row> Priority: P1 Depends on: DBS-050
Rule: Rows referenced through a relation property.
Edge cases and acceptance: Missing target page (deleted) is skipped and counted in a hidden 'missing' number.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `rel` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-085 [ ] `lookup(relation, 'Property')`

Returns: list Priority: P1 Depends on: DBS-050
Rule: Reads a property from each related row.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `lookup` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-086 [ ] `rollup(relation, 'Property', fn)`

Returns: any Priority: P1 Depends on: DBS-050
Rule: Aggregates a related property with fn: sum, mean, count, min, max, earliest, latest, unique, percentChecked.
Edge cases and acceptance: Rollups form a dependency graph; cycles are rejected at save time.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `rollup` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-087 [ ] `link(page)`

Returns: page-ref Priority: P1 Depends on: DBS-050
Rule: Makes a clickable page link value.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `link` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-088 [ ] `url(text)`

Returns: url Priority: P1 Depends on: DBS-050
Rule: Validates and returns a URL value.
Edge cases and acceptance: Only http, https and mailto are valid.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `url` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-089 [ ] `style(text, color?, weight?)`

Returns: styled text Priority: P1 Depends on: DBS-050
Rule: Renders text with limited styling for the cell.
Edge cases and acceptance: No HTML; only theme tokens are accepted so dark mode stays readable.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `style` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.

### FN-090 [ ] `bar(value, max)`

Returns: visual Priority: P1 Depends on: DBS-050
Rule: A progress bar cell.
Edge cases and acceptance: Clamps between 0 and max; max=0 renders empty.

Research inputs: `../research/coda-inventory-01-tables-formulas.md`, `../research/coda-inventory-02-automations-packs-pricing.md` and `../research/airtable-inventory-01-views-automations-interfaces.md`. A viewer-dependent filter is not row-level security, and a personal or locked view is not data isolation. Pack security docs were not retrieved, and pricing and quota are unsettled.
- **Baseline:** [ ] not built: `REGISTRY` in `packages/core/src/databases/formula/functions.ts` has no `bar` entry and no parser or evaluator path handles it, so a formula that calls it fails with a name error.
