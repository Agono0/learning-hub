# 19.47 Successive relearning audit and cards

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/successive-relearning/successive-relearning-engine.ts` lines 451 to 707: `generateRelearningAudit` builds mean savings, cohort retention, days to next session, high attrition hints, a savings curve whose later points are projected from fixed constants (the lesser of 85 and 45 plus 9.5 per session) when no history exists, and per item FSRS values; `synthesizeFSRSDeckCards` maps items to cards with interval from stability; a savings input schema sits at the end. Findings: predicted retention is reset to 1 so cohort retention is nearly always 1, and projected curve points are not marked as projected. The starter suites at 591 to 697 were not read in full.

### PLN-457 The audit report

- **Parent / sub-features:** PLN-451.
- **What it does:** An audit summarises a plan for the learner.
- **Rules and edge cases:**
  - 1. The report holds plan id, title, item count, current session, whether all sessions are done, mean savings, estimated cohort retention, days to next session, high attrition items, the savings curve and per item FSRS values.
  - 2. All sessions done means the current session index has reached the schedule length.
  - 3. Mean savings averages the history sessions after session 0, 0 when none.
  - 4. Days to next session is the first item's due time minus now, rounded to days, at least 0, null when all done.
  - 5. Cohort retention is the mean predicted retention, two decimals, 1 when no items.
  - 6. Finding: predicted retention is reset to 1 after each trial and not recomputed, so the cohort figure is nearly always 1.
  - 7. The report is private to the learner.
  - 8. A test with one session in history asserts the mean savings and the days to next.
- **Data:** the relearning plan.
- **API and events:** none.
- **UI:** a relearning report.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:451` to `:504`.
- **Dependencies:** PLN-457.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:451` to `:504`.
- **Baseline:** `[x]` exists, the retention finding open.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-458 Savings curve with projected points

- **Parent / sub-features:** PLN-457.
- **What it does:** The curve mixes real sessions with projected ones, and the screen must tell them apart.
- **Rules and edge cases:**
  - 1. Session 0 is the baseline with 0 savings and the history average trials, else 2.8.
  - 2. Each later session uses the history entry when it exists.
  - 3. A missing session is projected as the smaller of 85 and 45 plus 9.5 times the session index, one decimal.
  - 4. Projected trials are the baseline times one minus projected savings, at least 1.1.
  - 5. Finding: nothing in the report marks a point as projected.
  - 6. The screen shows projected points dashed and labelled projected.
  - 7. The projection constants are the engine's own and are `[unverified]` against the cited study.
  - 8. A test with no history asserts every later point is projected and the 85 cap applies at index 5.
- **Data:** the relearning plan.
- **API and events:** none.
- **UI:** a relearning report.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:506` to `:546`.
- **Dependencies:** PLN-457.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:506` to `:546`.
- **Baseline:** `[x]` the numbers exist, the label `[ ]`.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-459 Remediation hints for hard items

- **Parent / sub-features:** PLN-457.
- **What it does:** Hard items get a plain suggestion.
- **Rules and edge cases:**
  - 1. Items listed are flagged or have initial trials of 4 or more.
  - 2. Trials shown are initial trials, else this session's trials.
  - 3. Baseline ratio is initial trials, default 2, over 2, one decimal.
  - 4. Initial trials of 5 or more suggest a diagram plus a worked example.
  - 5. Otherwise the hint is an elaboration anchor and a memory cue.
  - 6. A hint is a suggestion the learner can ignore.
  - 7. No hint is shown as a score or a grade.
  - 8. A test asserts 5 trials gives the diagram hint and 4 gives the cue hint.
- **Data:** the relearning plan.
- **API and events:** none.
- **UI:** a relearning report.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:489` to `:504`.
- **Dependencies:** PLN-457.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:489` to `:504`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-460 Turning items into review cards

- **Parent / sub-features:** PLN-457.
- **What it does:** Relearning items can become cards in the review deck.
- **Rules and edge cases:**
  - 1. Each item gives one card with id sr-card plus the item id.
  - 2. The card keeps prompt, answer and concept cluster.
  - 3. Stability and difficulty come from the item.
  - 4. Recommended interval is stability rounded, at least 1 day.
  - 5. Creating cards is a learner action and never automatic.
  - 6. Cards are marked as from a relearning plan.
  - 7. Re-creating does not duplicate a card with the same id.
  - 8. A test with stability 0.9 asserts interval 1 and stability 4.6 asserts 5.
- **Data:** the relearning plan.
- **API and events:** none.
- **UI:** a relearning report.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:569` to `:589`.
- **Dependencies:** PLN-457.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:569` to `:589`.
- **Baseline:** `[x]` the mapper exists, the dedupe `[unverified]`.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-461 Savings input checked at the route

- **Parent / sub-features:** PLN-457.
- **What it does:** A savings request is validated before it is computed.
- **Rules and edge cases:**
  - 1. Initial learning seconds and relearning seconds must be 0 or more.
  - 2. Days elapsed is 0 or more and defaults to 7.
  - 3. Initial trials count is a whole number of 0 or more and defaults to 3.
  - 4. A bad value is refused with the field named.
  - 5. The request holds no personal text.
  - 6. The same input gives the same output.
  - 7. The calculator tells the learner that savings is a personal measure.
  - 8. A test asserts negative seconds are refused and defaults fill in.
- **Data:** the relearning plan.
- **API and events:** none.
- **UI:** a relearning report.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:699` to `:707`.
- **Dependencies:** PLN-457.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:699` to `:707`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numerals and dates follow the user's locale.

### PLN-462 Starter cohorts

- **Parent / sub-features:** PLN-457.
- **What it does:** Sample plans give a learner something to start with.
- **Rules and edge cases:**
  - 1. Starter suites are fixed data in the engine under a record keyed by name.
  - 2. Each suite holds items with prompt, answer and cluster.
  - 3. The learner can copy one into their own plan.
  - 4. A copied plan is independent of the suite.
  - 5. Suite text is English, so Arabic starter suites are a gap.
  - 6. No suite makes a claim about results.
  - 7. Suites are small and free of paid content.
  - 8. A test asserts every suite item has non empty prompt, answer and cluster.
- **Data:** the relearning plan.
- **API and events:** none.
- **UI:** a relearning report.
- **Repo placement:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:591` to `:697`.
- **Dependencies:** PLN-457.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/successive-relearning/successive-relearning-engine.ts`:`:591` to `:697`.
- **Baseline:** `[~]` data exists, the contents were not read in full, `[unverified]`.
- **Arabic and RTL:** Arabic suites are needed.
