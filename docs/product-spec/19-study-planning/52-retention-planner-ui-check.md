# 19.52 Retention planner UI check

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/ui/retention-planner.spec.ts` (about 272 lines; the header, grid, base result and all 10 test bodies read): a browser test with stubbed routes covering the budget result with assumptions, an incomplete run, a server error, apply with a two step confirm, restore, failed apply and restore, stale run blocks (setting changed, baseline differs, fingerprint changed) and apply off when cards were truncated. The page and route code were not read and the tests were not run here.

### PLN-487 Retention planner UI over stubbed routes

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A page models review load for several retention targets and can apply one.
- **Rules and edge cases:**
  - 1. The API is stubbed, so no account setting is ever read or changed by the test.
  - 2. The grid holds six retention targets, 80, 85, 90, 93, 95 and 97 percent, each with reviews, mean daily reviews, mean and peak daily minutes, lapse share and whether it fits the budget.
  - 3. The fixture budget is 3 minutes a day.
  - 4. A button named Model my cards runs the model.
  - 5. The result block shows the chosen target, a curve and the assumptions.
  - 6. The model is a scenario and not a promise.
  - 7. The test covers the result, an incomplete run, a server error and the apply and restore flow.
  - 8. A new planner state adds a test here first.
- **Data:** the learner's desired retention setting, read and written through the settings route, stubbed in the test.
- **API and events:** the retention planner route and the settings route.
- **UI:** the retention planner page.
- **Repo placement:** `apps/web/tests/ui/retention-planner.spec.ts`:`:1` to `:105`.
- **Dependencies:** PLN-487.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/ui/retention-planner.spec.ts`:`:1` to `:105`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-488 Result with assumptions and counts

- **Parent / sub-features:** PLN-487.
- **What it does:** The result says what it modeled and how sure it is.
- **Rules and edge cases:**
  - 1. The result names 90 percent as the fit in the fixture.
  - 2. The assumptions say 900 of 1800 eligible cards, 250 new, and in sample.
  - 3. They say one scenario and no confidence interval.
  - 4. They say the number is not a learning optimal setting.
  - 5. The message says it is modeled over current Review state cards under the assumptions shown.
  - 6. The run time is shown as the as of time.
  - 7. No wording promises better learning.
  - 8. The test asserts these texts.
- **Data:** the learner's desired retention setting, read and written through the settings route, stubbed in the test.
- **API and events:** the retention planner route and the settings route.
- **UI:** the retention planner page.
- **Repo placement:** `apps/web/tests/ui/retention-planner.spec.ts`:`:106` to `:119`.
- **Dependencies:** PLN-487.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/ui/retention-planner.spec.ts`:`:106` to `:119`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-489 An incomplete run gives no advice

- **Parent / sub-features:** PLN-487.
- **What it does:** If the grid is incomplete the page recommends nothing.
- **Rules and edge cases:**
  - 1. The result says the grid is incomplete.
  - 2. It says no budget recommendation is given.
  - 3. No target is named as the answer.
  - 4. A server error is shown as an alert with try again text and not hidden.
  - 5. Both states leave the setting alone.
  - 6. The learner can run the model again.
  - 7. The error text holds nothing internal.
  - 8. The tests assert the texts and the alert.
- **Data:** the learner's desired retention setting, read and written through the settings route, stubbed in the test.
- **API and events:** the retention planner route and the settings route.
- **UI:** the retention planner page.
- **Repo placement:** `apps/web/tests/ui/retention-planner.spec.ts`:`:120` to `:149`.
- **Dependencies:** PLN-487.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/ui/retention-planner.spec.ts`:`:120` to `:149`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-490 Apply needs a confirm step

- **Parent / sub-features:** PLN-487.
- **What it does:** Changing the setting takes two clicks and nothing is sent before the second.
- **Rules and edge cases:**
  - 1. The apply block states the number of new cards and that only the global setting is changed.
  - 2. The first click on Review change to 90 percent sends nothing.
  - 3. A confirm group shows the current value, 93 percent.
  - 4. Confirm and apply then sends one write of 0.9.
  - 5. The page shows Previous value was 93 percent and a Restore 93 percent button.
  - 6. It says the setting changed because of this apply.
  - 7. Restore sends one write of 0.93.
  - 8. The tests assert the write lists are 0.9 then 0.9 and 0.93.
- **Data:** the learner's desired retention setting, read and written through the settings route, stubbed in the test.
- **API and events:** the retention planner route and the settings route.
- **UI:** the retention planner page.
- **Repo placement:** `apps/web/tests/ui/retention-planner.spec.ts`:`:150` to `:168`.
- **Dependencies:** PLN-487.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/ui/retention-planner.spec.ts`:`:150` to `:168`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-491 Failed apply and failed restore

- **Parent / sub-features:** PLN-487.
- **What it does:** Failures keep the record honest.
- **Rules and edge cases:**
  - 1. A failed apply shows a Could not save alert and creates no restore control.
  - 2. The writes list shows nothing was kept.
  - 3. A failed restore keeps the restore record so the learner can retry.
  - 4. A restore is refused when the setting changed elsewhere and says Not restored.
  - 5. In that case only the first write exists.
  - 6. No retry loop runs by itself.
  - 7. The learner sees what state the setting is in.
  - 8. The tests assert these alerts and write lists.
- **Data:** the learner's desired retention setting, read and written through the settings route, stubbed in the test.
- **API and events:** the retention planner route and the settings route.
- **UI:** the retention planner page.
- **Repo placement:** `apps/web/tests/ui/retention-planner.spec.ts`:`:169` to `:222`.
- **Dependencies:** PLN-487.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/ui/retention-planner.spec.ts`:`:169` to `:222`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-492 Stale runs block the apply

- **Parent / sub-features:** PLN-487.
- **What it does:** A change made after the run stops the apply.
- **Rules and edge cases:**
  - 1. If the setting changes after the page loaded, confirm is refused with a message such as now 95 percent, but this model started from 93 percent.
  - 2. If the live setting already differs from the run baseline, the review button is disabled and the text says it differs.
  - 3. If cards, weights or retention changed since the run, the apply is blocked with a message to that effect.
  - 4. A fingerprint of the model inputs is compared at apply time.
  - 5. No write is sent in any of these cases.
  - 6. The learner reruns the model to continue.
  - 7. A stale run is never applied on a hunch.
  - 8. The tests assert the messages and that the writes list is empty.
- **Data:** the learner's desired retention setting, read and written through the settings route, stubbed in the test.
- **API and events:** the retention planner route and the settings route.
- **UI:** the retention planner page.
- **Repo placement:** `apps/web/tests/ui/retention-planner.spec.ts`:`:223` to `:258`.
- **Dependencies:** PLN-487.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/ui/retention-planner.spec.ts`:`:223` to `:258`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-493 Too large a collection turns apply off

- **Parent / sub-features:** PLN-487.
- **What it does:** When the read limit cut the card list, the page does not apply.
- **Rules and edge cases:**
  - 1. The response can say cards truncated.
  - 2. Then the apply block says Apply is off and gives the reason.
  - 3. No review change button appears.
  - 4. The page says apply is not one atomic step, so the setting and the model can drift.
  - 5. It shows when the model ran with This model ran at.
  - 6. The model result is still shown as advice.
  - 7. The learner can still change the setting by hand elsewhere.
  - 8. The test asserts the texts and that the button count is 0.
- **Data:** the learner's desired retention setting, read and written through the settings route, stubbed in the test.
- **API and events:** the retention planner route and the settings route.
- **UI:** the retention planner page.
- **Repo placement:** `apps/web/tests/ui/retention-planner.spec.ts`:`:260` to `:272`.
- **Dependencies:** PLN-487.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a repeat run; a mutation check that removes the guard and fails the test.
- **Sources:** `apps/web/tests/ui/retention-planner.spec.ts`:`:260` to `:272`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.
