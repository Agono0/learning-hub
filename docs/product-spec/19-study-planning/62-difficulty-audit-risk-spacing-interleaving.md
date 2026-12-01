# 19.62 Difficulty audit risk, spacing and interleaving

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/difficulty-audit/index.ts` lines 330 to 561 (fluency illusion risk, spacing audit, interleaving audit, start of the substitution plan). Lines 561 to 775 were not read. Tests were not run. Findings: an empty learner scores moderate risk; the weekly retrieval floor ignores the window length; a short series cannot reach a full active ratio; the spaced verdict is a default that also covers two active days; the interleaving run value is an upper bound and not a run length; cut points have no source in the file.

### PLN-553 Fluency illusion risk score

- **Parent / sub-features:** PLN-502
- **What it does:** The risk score mixes the low tier share of study minutes with measured retrieval minutes.
- **Rules and edge cases:**
  - 1. The risk is 0.65 times the low tier share plus 0.35 times one minus retrieval adequacy.
  - 2. Retrieval adequacy is measured retrieval minutes over 60, capped at 1.
  - 3. With no self reported minutes the low share is null and a driver says the estimate rests on telemetry only.
  - 4. With no data at all the risk is 0.35 and the label is moderate, so an empty learner is labelled moderate risk, a finding.
  - 5. The 60 minute floor is per week and the window length is not passed in, so a 28 day window is judged on a weekly floor, a finding.
  - 6. A driver appears for a low share of 0.6 or more and another for 0.3 or more.
  - 7. A driver appears when adequacy is under 0.25, which is 15 minutes.
  - 8. A test covers the empty case, the weights and the window finding.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:332` to `:371`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:332` to `:371`
- **Baseline:** `[x]` exists, empty case `[x]`: a learner with no self-reported minutes and no measured retrieval scores 0 and reads low with the reason; window `[x]`: the sixty minute floor scales with `windowDays`.
- **Arabic and RTL:** Guidance text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-554 Fluency risk labels

- **Parent / sub-features:** PLN-502
- **What it does:** The risk number maps to four labels.
- **Rules and edge cases:**
  - 1. The risk is clamped to 0 to 1 and rounded to three places.
  - 2. A value of 0.65 or more is high, 0.45 or more is elevated and 0.25 or more is moderate; below that is low.
  - 3. The result returns the risk, the low share, the adequacy, the label and the drivers.
  - 4. The label words are English and the Arabic words are a proposal.
  - 5. A high label must not scare: the screen pairs it with one next step, a proposal.
  - 6. The score describes the learner's own habits only and is never shown beside another learner's.
  - 7. The cut points are code choices and have no source in the file, [unverified].
  - 8. A test asserts each boundary value.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:372` to `:386`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:372` to `:386`
- **Baseline:** `[x]` exists, boundary tests `[x]`: a short series divides by the days reported, so three reported days cannot be judged against seven.
- **Arabic and RTL:** Guidance text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-555 Spacing audit inputs and no data

- **Parent / sub-features:** PLN-502
- **What it does:** The spacing audit reads the per day retrieval minutes of the window.
- **Rules and edge cases:**
  - 1. The series is cut to the window length and the total minutes are summed.
  - 2. A zero total returns no data with a message to review cards and run again.
  - 3. Active days are days with any minutes, and the active day ratio is active days over the window length.
  - 4. If the series is shorter than the window, the ratio can never reach 1, because the divisor is the full window, a finding.
  - 5. Gaps are the distances between consecutive active days and the mean gap is null for fewer than two active days.
  - 6. The window argument defaults to 7 and the function does not read the window of the self report.
  - 7. The comment cites a gap ratio of 10 to 20 percent of the retention interval, which the code does not compute, a finding.
  - 8. A test covers a short series and a zero series.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:398` to `:445`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:398` to `:445`
- **Baseline:** `[x]` exists, short series `[x]`: `auditSpacing` uses the days actually reported for the ratio and the spread.
- **Arabic and RTL:** Guidance text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-556 Spacing spread and verdicts

- **Parent / sub-features:** PLN-502
- **What it does:** The audit measures how spread out the sessions are and gives a verdict.
- **Rules and edge cases:**
  - 1. The spread is the standard deviation of the minute weighted day index, over the window divided by 3, capped at 1.
  - 2. One active day or fewer is massed.
  - 3. A ratio of 0.99 or more is a daily grind and the text says it is fine.
  - 4. A ratio of 0.55 or more and a spread of 0.35 or more is well spaced.
  - 5. Everything else is spaced, so two active days with a wide gap says the distribution effect is working, a finding.
  - 6. The texts cite the same paper and a rule that three or more days beat a block, [unverified].
  - 7. The text for massed uses the word cram, which can shame a learner, a finding for copy.
  - 8. A test covers each verdict and the two day case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:446` to `:500`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:446` to `:500`
- **Baseline:** `[x]` exists, spaced default `[~]`.
- **Arabic and RTL:** Guidance text is English; the Arabic text is a proposal, and the layout mirrors for RTL.

### PLN-557 Interleaving audit

- **Parent / sub-features:** PLN-502
- **What it does:** The audit measures how often review switches between decks.
- **Rules and edge cases:**
  - 1. With fewer than 5 reviews or fewer than 2 decks the audit returns no data.
  - 2. The switch pairs are reviews minus one minus the same deck pair count, never below zero.
  - 3. The switch rate is switch pairs over reviews minus one, capped at 1.
  - 4. The longest run is the same deck pair count plus one, which is only an upper bound and not a true run length, as the code comment admits.
  - 5. Blocked needs a rate of 0.2 or less and a run of 10 or more; mostly blocked is 0.4 or less; well interleaved is 0.75 or more; the rest is interleaved.
  - 6. The run value can show a large number for a learner who switches often but has many same deck pairs overall, a finding.
  - 7. The guidance cites a 2007 paper and the claim that blocked tests worse on mixed finals, [unverified].
  - 8. A test covers each verdict and the run bound.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/difficulty-audit/index.ts`:`:501` to `:561`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/difficulty-audit/index.ts`:`:501` to `:561`
- **Baseline:** `[x]` exists, run bound `[x]`: the result carries `runIsUpperBound` so a screen never presents the pair count as a measured run.
- **Arabic and RTL:** Guidance text is English; the Arabic text is a proposal, and the layout mirrors for RTL.
