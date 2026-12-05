# 38.02 Correlation maths and guards

**Status:** reachable - `packages/core/src/index.ts` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file owns the numeric core: pairing, Pearson r and the guards that return null. Strength bands and direction are LSI-203.

### LSI-201 Pearson correlation over paired samples

- **Parent / sub-features:** root of 38.02. Children: LSI-202, LSI-203.
- **What it does:** For each insight the engine computes a Pearson correlation coefficient between two daily series, using only days where both values exist. It returns the coefficient `r` and the pair count `n`. When a coefficient would be meaningless it returns `r: null` and still reports `n`.
- **Rules and edge cases:**
  - 1. `pearson(a, b)` walks to `Math.min(a.length, b.length)` and keeps a pair only when both entries are non-null. Unequal array lengths are tolerated, the tail of the longer one is ignored.
  - 2. `MIN_N` is 3. With fewer than 3 pairs the result is `{ r: null, n }`. Two points always give r of exactly 1 or -1, which is why they are refused.
  - 3. If the variance of either side is zero (all sleep values equal, for example) the result is `{ r: null, n }`. Dividing by zero is never attempted.
  - 4. The result is clamped to the range -1 to 1 with `Math.max(-1, Math.min(1, r))` so floating point drift cannot produce 1.0000000002.
  - 5. A `0` value is a real value. Only `null` removes a pair, so a day with 0 exercise minutes is kept when exercise was logged as 0.
  - 6. Three pairs pass the guard but are labelled as a hint by LSI-301; passing the maths guard does not make a result trustworthy.
  - 7. There is no significance test, confidence interval, outlier handling or rank-based variant. One extreme day can dominate r at small n. See LSI-803.
  - 8. The function is pure and synchronous, with no I/O and no clock reads.
- **Data:** none. Return shape `{ r: number | null; n: number }`.
- **API and events:** exported from `@learning-hub/core` through `export * from './insights'` in `packages/core/src/index.ts`.
- **UI:** none directly; r is shown as `r=0.xx` on a card (LSI-601).
- **Repo placement:** `packages/core/src/insights.ts` (`pearson`); tests `packages/core/tests/insights.test.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] Perfect positive and perfect inverse lines return r close to 1 and -1.
  - [ ] Fewer than 3 pairs, or zero variance on either side, returns r null.
  - [ ] Null entries are skipped and `n` counts only complete pairs.
- **Test plan:** the existing unit tests in `packages/core/tests/insights.test.ts` cover perfect lines, null pairing and refusals; add a test for unequal array lengths and one for a zero-valued but non-null sample.
- **Sources:** `packages/core/src/insights.ts`, `packages/core/tests/insights.test.ts`; read.
- **Baseline:** [x] `pearson` in `packages/core/src/insights.ts`, tested.
- **Arabic and RTL:** no direction-specific behavior; the maths is numeric.

### LSI-202 The six fixed insight pairs and date alignment

- **Parent / sub-features:** child of LSI-201.
- **What it does:** The report always contains the same six pairings, in a fixed order. Each pairs one behaviour series with one outcome series. The pairs are aligned by date key before correlating, so two series with different missing days still compare like for like.
- **Rules and edge cases:**
  - 1. The ids, in order, are `sleep-retention`, `sleep-quality-retention`, `exercise-retention`, `mood-retention`, `focus-reviews` and `sleep-focus`.
  - 2. Retention is the outcome for the first four. Reviews done is the outcome for `focus-reviews`. Focus minutes is the outcome for `sleep-focus`.
  - 3. `alignByDate(primary, secondary)` iterates the primary series and looks up the secondary value in a map by date. A date that exists only in the secondary series is never visited, so the primary series defines the day set.
  - 4. A missing secondary date maps to null, which `pearson` then drops.
  - 5. The relation is same-day only. Sleep on the night before is matched with that same calendar day's retention, never with the next day's. A lagged pairing is not built (LSI-803).
  - 6. The report always returns six insights, even when every one has `r: null`; an empty report is never an empty array.
  - 7. Each definition also carries a `unit` string (`h`, `/5`, ` min`) that the current statement code does not use. It is dead data today.
  - 8. Adding a seventh pair means adding an entry to `defs`, and the UI needs no change because it renders whatever list it receives.
- **Data:** `Insight { id, label, r, n, direction, statement, caveat }` and `InsightsReport { insights, daysWithRetention }`.
- **API and events:** returned by `GET /api/insights` (LSI-602).
- **UI:** cards and the tracked-pairs fold (LSI-601, LSI-701).
- **Repo placement:** `packages/core/src/insights.ts` (`alignByDate`, `computeLearningInsights`, `defs`).
- **Dependencies:** LSI-201, LSI-101.
- **Acceptance:**
  - [ ] The report has six insights in the stated id order for any input.
  - [ ] A date in only the secondary series does not add a pair.
  - [ ] `sleep-retention` of a synthetic 12 day series with rising sleep and rising retention returns r above 0.9.
- **Test plan:** the existing `detects a strong sleep→retention link` test; add a test that all six ids are present for an all-null input and a test for ordering.
- **Sources:** `packages/core/src/insights.ts`, `packages/core/tests/insights.test.ts`; read.
- **Baseline:** [x] six pairs in `packages/core/src/insights.ts`.
- **Arabic and RTL:** the `label` and `againstLabel` strings are English literals in core, see LSI-501.

### LSI-203 Strength bands and direction

- **Parent / sub-features:** child of LSI-201.
- **What it does:** An r value is turned into a direction and a one word strength. Direction decides whether the sentence says higher or lower; strength says how pronounced the link is. Values very near zero count as no link.
- **Rules and edge cases:**
  - 1. Direction is `positive` when r is above 0.05, `negative` when r is below -0.05, otherwise `none`. The 0.05 dead zone is a constant in `computeLearningInsights`.
  - 2. Strength uses the absolute value: 0.5 or more is `strong`, 0.3 or more is `notable`, anything lower is `weak`.
  - 3. A direction of `none` produces the no-relationship sentence and never mentions a strength word.
  - 4. An r of exactly 0.3 is notable and exactly 0.5 is strong; the boundaries are inclusive and a test should pin them.
  - 5. A weak positive link (r between 0.05 and 0.3) still gets a sentence, but the UI moves it out of the main cards (LSI-701).
  - 6. The band names are not calibrated to sample size. A strong r at n of 3 is labelled strong in the sentence and relies on the caveat for honesty (LSI-301).
  - 7. These cut points are our own and unreferenced; none are taken from a source. Changing them changes every sentence, so they belong in one module.
  - 8. r is shown to two decimals via `toFixed(2)`, so 0.495 displays 0.49 or 0.50 depending on rounding while its band is `notable`. The displayed number and the word can appear to disagree at a boundary.
- **Data:** `direction: 'positive' | 'negative' | 'none'` on `Insight`.
- **API and events:** returned in the `/api/insights` payload.
- **UI:** the arrow icon and tone class per direction (LSI-601).
- **Repo placement:** `packages/core/src/insights.ts` (`strengthOf`, the `direction` expression).
- **Dependencies:** LSI-201.
- **Acceptance:**
  - [x] r of 0.04 gives direction `none`; r of 0.06 gives `positive`.
  - [x] r of 0.3 gives `notable`; r of 0.5 gives `strong`; r of 0.29 gives `weak`.
  - [x] A `none` direction never emits a strength word.
- **Test plan:** table-driven unit test on boundary values; since `strengthOf` is not exported, test through `computeLearningInsights` or export it.
- **Sources:** `packages/core/src/insights.ts`; read.
- **Baseline:** [x] `strengthOf` and direction in `packages/core/src/insights.ts`. Boundary tests added in `packages/core/tests/learning-insights.test.ts` (LSI-203 block): direction is now `directionOf`, exported; the dead-zone and strength cut points are pinned. The entry's test path `insights.test.ts` is stale; the file is `learning-insights.test.ts`.
- **Arabic and RTL:** the strength words are English literals; localization is LSI-501.
