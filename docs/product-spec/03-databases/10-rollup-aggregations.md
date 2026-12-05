# 03.10 Rollup aggregation reference (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (rollup concept verified), `../research/appflowy-inventory-02-databases-views.md` (relation and rollup concepts verified).

Every entry refines DBS-021 (rollup). A rollup picks a relation property, a target property and an aggregation. The entries below are the aggregation registry: each aggregation is one entry with distinct empty-handling, type rules and error rules. Shared rules: a rollup over zero related rows is empty (DBS-121 rule 3); junk values are excluded from numeric aggregations and raise the data issue badge on their row (DBS-124 rule 4); rollup of rollup is limited in DBS-163; caching is DBS-164.

### DBS-150 Aggregations: count all and count values

- **Parent / sub-features:** DBS-021. Children: DBS-151 unique, DBS-152 empty counts.
- **What it does:** `count_all` counts related rows; `count_values` counts related rows where the target property is not empty.
- **Rules and edge cases:**
  1. `count_all` counts every related row id, including dangling references to deleted rows (they are still references; the badge rule is DBS-120 rule 3 on the relation, not on the rollup).
  2. `count_values` skips empty and missing values per DBS-124; junk values count as empty and are skipped.
  3. A row related to itself counts itself once.
  4. Zero related rows yields empty (DBS-121 rule 3), not 0; `count_all` on zero rows is the only count that returns 0 instead of empty, because 0 references is itself the answer (proposal, pinned here so both counts stay distinct).
- **Data:** rollup config `{ relationId, propertyId, aggregation: 'count_all' | 'count_values' }` in the property config JSON (DBS-001).
- **API and events:** computed by the query engine; result type number.
- **UI:** aggregation picker in the rollup property settings.
- **Repo placement:** core `packages/core/src/databases/rollup-count.ts` (new), tests `packages/core/tests/rollup-count.test.ts` (new).
- **Dependencies:** DBS-003, DBS-020, DBS-021, DBS-121, DBS-124.
- **Acceptance:**
  - [ ] Dangling, self-reference and junk cases tested.
  - [ ] The zero-rows distinction between the two counts tested and documented.
- **Test plan:** unit fixtures.
- **Sources:** count aggregations exist in similar products per `notion-inventory-01-databases.md` (verified as concept); the zero-rows rule is our proposal.
- **Baseline:** [x] `count_all` and `count_values` are in `ROLLUP_AGGREGATIONS` (`packages/core/src/databases/types.ts:57`) and computed by `aggregate` in `packages/core/src/databases/aggregates.ts`; covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** counts display in the user's numerals (LAN-006).

### DBS-151 Aggregation: count unique

- **Parent / sub-features:** DBS-150. Children: none.
- **What it does:** `count_unique` counts distinct non-empty values across the related rows.
- **Rules and edge cases:**
  1. Distinctness uses the type's equality: text after NFC and case folding (DBS-100 rules), numbers by stored value, options by id, people by id, dates by instant.
  2. Multi-valued target properties (multi-select, people lists, file lists) contribute each value separately (proposal; a row with 3 options contributes up to 3 uniques).
  3. Empty and junk values are skipped (DBS-124).
  4. Zero related rows yields empty (DBS-121 rule 3).
- **Data:** config `aggregation: 'count_unique'`.
- **API and events:** result type number.
- **UI:** as DBS-150.
- **Repo placement:** core `packages/core/src/databases/rollup-count.ts` (new), tests `packages/core/tests/rollup-count.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-124.
- **Acceptance:**
  - [ ] Per-type equality fixtures tested, including text folding.
  - [ ] Multi-valued contribution rule tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `count_unique` is in `ROLLUP_AGGREGATIONS` and computed by `aggregate` (`packages/core/src/databases/aggregates.ts`); covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** text uniqueness with Arabic values follows DBS-100 folding only; DBS-125 loose matching is a filter feature and never affects rollups.

### DBS-152 Aggregations: count empty and count not empty

- **Parent / sub-features:** DBS-150. Children: none.
- **What it does:** `count_empty` counts related rows where the target is empty; `count_not_empty` is its mirror over the same rows.
- **Rules and edge cases:**
  1. `count_empty` plus `count_not_empty` always equals `count_all` for the same relation; a conformance test asserts this identity on random data.
  2. Junk values count as empty (DBS-124 rule 4) and raise the badge on their own row.
  3. Dangling references count in neither, because there is no row to classify; they appear only in `count_all` (DBS-150 rule 1). The identity in rule 1 therefore excludes them, and the test uses references that resolve (proposal, documented because it is subtle).
  4. Zero related rows yields empty (DBS-121 rule 3) for both.
- **Data:** config `aggregation: 'count_empty' | 'count_not_empty'`.
- **API and events:** result type number.
- **UI:** as DBS-150.
- **Repo placement:** core `packages/core/src/databases/rollup-count.ts` (new), tests `packages/core/tests/rollup-count.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-124, DBS-150.
- **Acceptance:**
  - [ ] The identity conformance test passes on random data.
  - [ ] Dangling exclusion tested and documented.
- **Test plan:** unit; property test for the identity.
- **Sources:** proposal.
- **Baseline:** [x] `count_empty` and `count_not_empty` are in `ROLLUP_AGGREGATIONS` and computed by `aggregate` (`packages/core/src/databases/aggregates.ts`); covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-153 Aggregations: percent empty, percent not empty, percent per option

- **Parent / sub-features:** DBS-150. Children: none.
- **What it does:** percentage variants of the counts; `percent_per_option` shows each select option's share (proposal family).
- **Rules and edge cases:**
  1. The denominator is `count_all` of resolvable rows (dangling excluded, matching DBS-152 rule 3).
  2. When the denominator is 0 the result is empty, not 0 percent and not an error (DBS-121 rule 3).
  3. Results round to one decimal for display; the stored value keeps full precision (proposal).
  4. `percent_per_option` returns a list of (option id, percent) pairs and is displayable only as a stacked bar, not as text (proposal); its filter operator set is emptiness only (DBS-121 rule 1).
  5. The percentages of all options plus empty sum to 100 within rounding; a test asserts the sum is in [99.9, 100.1].
- **Data:** config `aggregation: 'percent_empty' | 'percent_not_empty' | 'percent_per_option'`.
- **API and events:** result type number for the first two, list for the third.
- **UI:** stacked bar cell for `percent_per_option`; percent text for the others.
- **Repo placement:** core `packages/core/src/databases/rollup-percent.ts` (new), tests `packages/core/tests/rollup-percent.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-121, DBS-150, DBS-152.
- **Acceptance:**
  - [ ] Denominator-zero case tested.
  - [ ] Sum-within-rounding test.
  - [ ] Display rounding versus stored precision test.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [~] `percent_empty` and `percent_not_empty` exist in `ROLLUP_AGGREGATIONS` (`packages/core/src/databases/types.ts:57`); percent per option does not, and `aggregationsFor` returns no such entry.
- **Arabic and RTL:** percent sign placement follows the locale (٪ after the number in Arabic), numerals per LAN-006.

### DBS-154 Aggregation: sum

- **Parent / sub-features:** DBS-021. Children: none.
- **What it does:** `sum` adds the numeric values of the target property across related rows.
- **Rules and edge cases:**
  1. Only number, percent and currency targets are summable; other types refuse the aggregation at config validation with "not summable".
  2. Junk values are excluded and badged (DBS-124 rule 4).
  3. All-empty inputs yield empty, not 0 (DBS-121 rule 3); a sum that includes real zeros returns 0, and the two cases are distinct in tests.
  4. Currency sums require one currency across all values; mixed currencies produce `#error: mixed currencies` per DBS-061, never a silent sum (proposal until DBS-012's conversion rule lands, then `[unverified]`).
  5. Overflow beyond the safe integer range produces `#error: number too large` instead of wrapping (proposal).
- **Data:** config `aggregation: 'sum'`.
- **API and events:** result type number; error states as values (DBS-061).
- **UI:** as DBS-150; result formatted with the target property's format.
- **Repo placement:** core `packages/core/src/databases/rollup-numeric.ts` (new), tests `packages/core/tests/rollup-numeric.test.ts` (new).
- **Dependencies:** DBS-003, DBS-012, DBS-021, DBS-061, DBS-124.
- **Acceptance:**
  - [ ] Empty-versus-zero distinction tested.
  - [ ] Mixed currency error tested.
  - [ ] Overflow error tested.
- **Test plan:** unit fixtures; property test that sum of parts equals total.
- **Sources:** proposal.
- **Baseline:** [~] sum runs: `aggregate` handles it at `packages/core/src/databases/aggregates.ts:118` and rollup columns are computed by `computeRollupTable` (`packages/core/src/databases/rollup.ts:81`). The `rollup-numeric.ts` named above does not exist; the numeric aggregations live in `aggregates.ts`, a consolidation, so the absent path is a docs problem and not a set of missing files. Rule 1 is not built: config validation accepts any aggregation in `ROLLUP_AGGREGATIONS` whatever the target type (`packages/core/src/databases/properties.ts:227`) and `validateRollup` (`packages/core/src/databases/rollup.ts:50`) does not check the type, so `sum` on a text target is accepted and the cell comes out empty instead of refusing with "not summable". The per-type menu exists at `packages/core/src/databases/aggregates.ts:185` and nothing calls it. The decision is to refuse, and #1107 carries it: `aggregationsFor` is wired into the rollup write paths, so creating or re-editing into a type-inappropriate aggregation is refused while a config already stored keeps loading and computes as before. This line records the pre-fix state until #1107 lands, then loses this sentence.
- **Arabic and RTL:** result formatting follows the target property format and numerals (LAN-006).

### DBS-155 Aggregation: average

- **Parent / sub-features:** DBS-154. Children: none.
- **What it does:** `average` divides the sum by the count of non-empty numeric values.
- **Rules and edge cases:**
  1. Junk values are excluded from both sum and count (DBS-124 rule 4).
  2. All-empty inputs yield empty, not 0 and not an error.
  3. The divisor counts values, not rows: a related row with an empty target contributes nothing to either side (test with 3 rows, 1 empty).
  4. Mixed currencies error as in DBS-154 rule 4.
  5. Display rounding follows the target property format; stored value keeps full precision.
- **Data:** config `aggregation: 'average'`.
- **API and events:** result type number.
- **UI:** as DBS-154.
- **Repo placement:** core `packages/core/src/databases/rollup-numeric.ts` (new), tests `packages/core/tests/rollup-numeric.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-061, DBS-124, DBS-154.
- **Acceptance:**
  - [ ] Divisor-counts-values test.
  - [ ] All-empty case tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `mean` is in `ROLLUP_AGGREGATIONS` and computed by `aggregate` (`packages/core/src/databases/aggregates.ts`); covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-156 Aggregation: median

- **Parent / sub-features:** DBS-154. Children: none.
- **What it does:** `median` returns the middle value of the sorted non-empty numeric values.
- **Rules and edge cases:**
  1. An even count averages the two middle values.
  2. Junk values are excluded before sorting (DBS-124 rule 4).
  3. All-empty inputs yield empty.
  4. Mixed currencies error as in DBS-154 rule 4.
  5. Median is computed in memory and never pushed to SQL (plan flag, as DBS-121 rule 2).
- **Data:** config `aggregation: 'median'`.
- **API and events:** result type number.
- **UI:** as DBS-154.
- **Repo placement:** core `packages/core/src/databases/rollup-numeric.ts` (new), tests `packages/core/tests/rollup-numeric.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-124, DBS-154.
- **Acceptance:**
  - [ ] Odd and even counts tested.
  - [ ] All-empty case tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `median` is in `ROLLUP_AGGREGATIONS` and computed by `aggregate` (`packages/core/src/databases/aggregates.ts`); covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-157 Aggregations: min and max

- **Parent / sub-features:** DBS-154. Children: none.
- **What it does:** `min` and `max` return the extreme value of the target property; defined for numbers, dates and durations.
- **Rules and edge cases:**
  1. For dates, min is the earliest and max the latest instant; display follows the target format (ties with DBS-159 for dates, which exists for naming familiarity; both map to the same code, tested).
  2. Junk values are excluded (DBS-124 rule 4).
  3. All-empty inputs yield empty.
  4. Mixed currencies error as in DBS-154 rule 4.
  5. Range date targets compare by start instant; equal starts by end instant (DBS-133 rule 3).
- **Data:** config `aggregation: 'min' | 'max'`.
- **API and events:** result type follows the target (number or date).
- **UI:** as DBS-154.
- **Repo placement:** core `packages/core/src/databases/rollup-numeric.ts` (new), tests `packages/core/tests/rollup-numeric.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-124, DBS-154, DBS-159.
- **Acceptance:**
  - [ ] Number and date targets tested, including the min/earliest equivalence.
  - [ ] Range tie-break tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `min` and `max` are in `ROLLUP_AGGREGATIONS` and computed by `aggregate` (`packages/core/src/databases/aggregates.ts`); covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** date display follows calendar settings (CAL-003).

### DBS-158 Aggregation: range (max minus min)

- **Parent / sub-features:** DBS-157. Children: none.
- **What it does:** `range` returns max minus min for numeric targets, and the span for date targets.
- **Rules and edge cases:**
  1. Numeric range is a number in the target's unit.
  2. Date range is a duration in days; display "12 days" localized (proposal).
  3. Fewer than 2 non-empty values yields empty (a single value has no range, proposal).
  4. Junk exclusion and currency rules as in DBS-154.
- **Data:** config `aggregation: 'range'`.
- **API and events:** result type number (or duration for dates).
- **UI:** as DBS-154.
- **Repo placement:** core `packages/core/src/databases/rollup-numeric.ts` (new), tests `packages/core/tests/rollup-numeric.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-124, DBS-157.
- **Acceptance:**
  - [ ] Single-value-empty rule tested.
  - [ ] Date span day count tested across a daylight change (span is in days, not 24-hour units; pinned).
- **Test plan:** unit fixtures including a daylight change span.
- **Sources:** proposal.
- **Baseline:** [x] `range` is in `ROLLUP_AGGREGATIONS` and computed by `aggregate` (`packages/core/src/databases/aggregates.ts`); covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** duration labels localize ("١٢ يومًا" with proper Arabic plural forms, LAN plural rules).

### DBS-159 Aggregations: earliest and latest date

- **Parent / sub-features:** DBS-157. Children: none.
- **What it does:** named date extremes for readability in the aggregation picker; implemented as min and max on date targets.
- **Rules and edge cases:**
  1. `earliest_date` equals `min` on a date target; `latest_date` equals `max`; a test pins the equivalence so the two names never drift.
  2. Date-only values resolve at day start in the view's zone for comparison display but store the instant (DBS-133 rule 2).
  3. Range targets compare by start instant (DBS-157 rule 5).
  4. All-empty inputs yield empty.
- **Data:** config `aggregation: 'earliest_date' | 'latest_date'`.
- **API and events:** result type date.
- **UI:** picker labels "Earliest date" and "Latest date" localized.
- **Repo placement:** core `packages/core/src/databases/rollup-numeric.ts` (new), tests `packages/core/tests/rollup-numeric.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-124, DBS-157.
- **Acceptance:**
  - [ ] Equivalence test with min and max.
  - [ ] All-empty case tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal; naming familiarity from similar products per `notion-inventory-01-databases.md` (concept only).
- **Baseline:** [x] `earliest` and `latest` are in `ROLLUP_AGGREGATIONS` and computed by `aggregate` (`packages/core/src/databases/aggregates.ts`); covered by `packages/core/tests/database-rollup-validation.test.ts`.
- **Arabic and RTL:** display per CAL-003 and LAN-006.

### DBS-160 Aggregations: checked, unchecked and percent checked

- **Parent / sub-features:** DBS-150. Children: none.
- **What it does:** checkbox-target aggregations for progress tracking across related rows.
- **Rules and edge cases:**
  1. `checked` counts true values; `unchecked` counts false and missing values together, because checkbox has no empty state (DBS-116 rule 1). Dangling references count in neither (DBS-152 rule 3).
  2. `percent_checked` divides checked by resolvable rows; denominator zero yields empty (DBS-153 rule 2).
  3. Display of `percent_checked` offers a progress bar cell style (proposal).
  4. These aggregations are offered only for checkbox targets; config validation refuses others.
- **Data:** config `aggregation: 'checked' | 'unchecked' | 'percent_checked'`.
- **API and events:** result type number.
- **UI:** progress bar option in cell display settings.
- **Repo placement:** core `packages/core/src/databases/rollup-checkbox.ts` (new), tests `packages/core/tests/rollup-checkbox.test.ts` (new).
- **Dependencies:** DBS-003, DBS-015, DBS-021, DBS-124, DBS-150.
- **Acceptance:**
  - [ ] Missing-counts-as-unchecked tested.
  - [ ] Target-type validation tested.
  - [ ] Denominator-zero case tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [~] `percent_checked` exists in `ROLLUP_AGGREGATIONS` (`packages/core/src/databases/types.ts:57`); a checked count and an unchecked count are not defined.
- **Arabic and RTL:** progress bars fill from the right in RTL (mirrored), a visual detail pinned by a visual test.

### DBS-161 Aggregations: show values and show unique

- **Parent / sub-features:** DBS-021. Children: none.
- **What it does:** `show_values` lists the target values of related rows as chips or text; `show_unique` deduplicates them.
- **Rules and edge cases:**
  1. List order follows the relation's stored order for `show_values`; `show_unique` keeps first-occurrence order (proposal).
  2. A display cap of 10 items shows "+N more" with the overflow in a popover (proposal); the cap is a constant, not a setting.
  3. Empty and junk values are skipped (DBS-124).
  4. The result is list-typed: filter and sort treat it per DBS-121 rule 1 and DBS-135 rule 4 (emptiness only, not sortable).
  5. Values render with the target property's formatting (dates formatted, options with colors, people with avatars).
- **Data:** config `aggregation: 'show_values' | 'show_unique'`.
- **API and events:** result type list.
- **UI:** chip list with overflow popover.
- **Repo placement:** core `packages/core/src/databases/rollup-list.ts` (new), tests `packages/core/tests/rollup-list.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-121, DBS-124.
- **Acceptance:**
  - [ ] Order rules for both aggregations tested.
  - [ ] Cap and overflow popover tested.
  - [ ] Type-specific rendering tested for option, person and date targets.
- **Test plan:** unit and UI tests.
- **Sources:** proposal.
- **Baseline:** [~] `show_values` exists in `ROLLUP_AGGREGATIONS`; `show_unique` is not defined.
- **Arabic and RTL:** chips lay out in RTL; "+N more" localizes numerals.

### DBS-162 Aggregation: concatenate text

- **Parent / sub-features:** DBS-161. Children: none.
- **What it does:** `concat_text` joins text target values into one string with a separator (proposal aggregation).
- **Rules and edge cases:**
  1. Default separator is ", "; a custom separator up to 10 characters can be set in the config.
  2. Empty and junk values are skipped (DBS-124).
  3. Result length is capped at 500 characters with an ellipsis marker; the full value shows in the row detail page (proposal).
  4. Zero related rows yields empty (DBS-121 rule 3).
- **Data:** config `aggregation: 'concat_text', separator?: string`.
- **API and events:** result type text.
- **UI:** separator field in the rollup settings.
- **Repo placement:** core `packages/core/src/databases/rollup-list.ts` (new), tests `packages/core/tests/rollup-list.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-124.
- **Acceptance:**
  - [ ] Separator validation and cap behavior tested.
  - [ ] Skip rules tested.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] no concatenate aggregation: `ROLLUP_AGGREGATIONS` in `packages/core/src/databases/types.ts:57` has no text-joining entry and `aggregate` in `aggregates.ts` has no branch for one.
- **Arabic and RTL:** the default separator localizes ("، " with the Arabic comma) unless the user overrides it; joined Arabic text keeps its direction per BLK-108.

### DBS-163 Rollup of rollup: depth limit and cycle guard

- **Parent / sub-features:** DBS-021. Children: DBS-164 caching.
- **What it does:** a rollup may target another rollup, with one level of nesting; deeper chains and cycles are refused.
- **Rules and edge cases:**
  1. Maximum nesting depth is 1: a rollup can aggregate a rollup that aggregates a plain property; a third level is refused at config validation with "rollup depth limit" (proposal).
  2. Cycles at any depth (A rollups B while B rollups A, directly or through a chain) are detected at config save and refused with the cycle path shown.
  3. Deleting a property that another rollup depends on marks the dependent rollup "missing source" (DBS-121 rule 4), not an error value.
  4. The depth and cycle check runs on the property graph, which is derived from config only; it never evaluates row data, so it is fast on large databases (proposal).
- **Data:** no fields; validation over the property graph.
- **API and events:** config validation errors `rollup_depth` and `rollup_cycle` with the path.
- **UI:** inline validation messages in the rollup settings with the cycle path listed.
- **Repo placement:** core `packages/core/src/databases/rollup-graph.ts` (new), tests `packages/core/tests/rollup-graph.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-121.
- **Acceptance:**
  - [ ] Depth-2 refusal, direct cycle and 3-node cycle each tested.
  - [ ] Missing-source behavior tested.
- **Test plan:** unit graph tests.
- **Sources:** proposal.
- **Baseline:** [ ] no rollup depth limit and no cycle guard: `packages/core/src/databases/rollup.ts` has no depth or cycle code, and `formula-bridge.ts` guards formula cycles only.
- **Arabic and RTL:** validation messages are translated.

### DBS-164 Rollup caching and staleness

- **Parent / sub-features:** DBS-163, DBS-064. Children: none.
- **What it does:** rollup results cache and invalidate with the relation's rows, so views stay fast and never show stale numbers without a hint.
- **Rules and edge cases:**
  1. A rollup result invalidates when: a related row's target value changes, the relation set changes, the target property config changes, or the relation property config changes. Each trigger has a test.
  2. During recompute the cell shows the last value with a subtle refreshing marker, never a blank (proposal).
  3. Recompute is incremental where the aggregation allows (sum adjusts by delta; median recomputes fully, proposal).
  4. Cross-database invalidation follows the sync layer: a remote change to a related row invalidates the local cache on merge (DBS-105's merge model, 12-history-sync area).
  5. Cache keys include the view's time zone for date aggregations (CAL-004), because day bucketing differs by zone (proposal).
- **Data:** cache entries in memory and persisted per database (structure in DBS-064); no new tables.
- **API and events:** emits `rollup.recomputed` for tests.
- **UI:** refreshing marker on cells.
- **Repo placement:** core `packages/core/src/databases/rollup-cache.ts` (new), tests `packages/core/tests/rollup-cache.test.ts` (new).
- **Dependencies:** DBS-003, DBS-021, DBS-064, CAL-004.
- **Acceptance:**
  - [ ] Each invalidation trigger has a test.
  - [ ] Zone-keyed cache test.
  - [ ] Merge-invalidation test with a simulated remote change.
- **Test plan:** unit; merge simulation test.
- **Sources:** proposal.
- **Baseline:** [ ] no rollup cache: `computeRollupTable` in `packages/core/src/databases/rollup.ts` recomputes on every call and stores nothing.
- **Arabic and RTL:** no direction-specific behavior.
