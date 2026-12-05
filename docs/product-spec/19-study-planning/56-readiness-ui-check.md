# 19.56 Readiness UI check

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/ui/readiness.spec.ts` (180 lines, fully read). The page, the API and the forecast code were not read and the browser test was not run. The test mocks the API in the browser, so it shows the client over fixture data and not a live forecast, as its own header says. Findings: the fixture numbers are checked as text, not recomputed; the test checks for the words guarantee, will pass and confidence interval only; screenshots are written to a folder with no assertion on them.

### PLN-518 Readiness page fixture

- **Parent / sub-features:** PLN-163
- **What it does:** The browser test feeds the page a fixed report and an exam list.
- **Rules and edge cases:**
  - 1. The mock answers the readiness route; a call with no exam id and no date returns one exam, Finals on 2026-12-20.
  - 2. Any other call returns a fixed report with an overall group, two decks, a confidence block, assumptions and a review block.
  - 3. The report states 25 days left, a target recall of 0.85 and a plan kind on-schedule.
  - 4. The overall group holds 120 cards, 10 unseen, a baseline of 0.62 and a planned recall of 0.88.
  - 5. The review block states a budget of 20, a mean recall rising from 0.62 to 0.7 and 64 reviews needed.
  - 6. The top list holds ten cards with a gain falling by 0.01 each.
  - 7. The mock records each query string so the test can check what the page asked.
  - 8. A test must say in its name that the data is fixture data, a rule the header already states.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/readiness.spec.ts`:`:1` to `:78`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/readiness.spec.ts`:`:1` to `:78`
- **Baseline:** `[x]` fixture exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-519 Honest wording checks

- **Parent / sub-features:** PLN-322
- **What it does:** The test checks the page states limits and makes no promise.
- **Rules and edge cases:**
  - 1. The assumptions text must contain the phrase not a measured result.
  - 2. The gain summary must say about 64 reviews, model estimates and the exam date.
  - 3. The gains block must mention the normal review queue.
  - 4. The studio must not contain guarantee, will pass or confidence interval, in any letter case.
  - 5. The first page view asks the user to pick an exam date.
  - 6. Three assumption lines are in the fixture: an estimate from review history, unseen cards not counted as forgotten, and the plan assuming every review happens.
  - 7. A word list cannot catch a promise in other words, a finding.
  - 8. A proposal adds a check for the percent sign next to a pass claim.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/readiness.spec.ts`:`:26` to `:30` and `:138` to `:155`
- **Dependencies:** PLN-322
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/readiness.spec.ts`:`:26` to `:30` and `:138` to `:155`
- **Baseline:** `[x]` exists, wider words `[ ]`.
- **Arabic and RTL:** The wording checks are English only; Arabic copy needs its own check.

### PLN-520 Exam choice and plan query

- **Parent / sub-features:** PLN-122
- **What it does:** The test checks the page asks for the right plan and shows the right numbers.
- **Rules and edge cases:**
  - 1. Choosing exam 7 shows the gauge.
  - 2. The baseline shows 62% and the planned recall shows 88%.
  - 3. Two deck rows and ten gain rows show.
  - 4. A request must carry the exam id 7 and the plan on-schedule.
  - 5. Switching the plan to capacity shows a per day field.
  - 6. Filling the field with 5 makes a request with plan capacity and per day 5.
  - 7. The poll waits for the request, so a slow page fails by timeout, not by a wrong value.
  - 8. A test of an expired exam is absent, a gap, as the fixture has expired false.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/readiness.spec.ts`:`:65` to `:78` and `:141` to `:168`
- **Dependencies:** PLN-122
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/readiness.spec.ts`:`:65` to `:78` and `:141` to `:168`
- **Baseline:** `[x]` exists, expired exam `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-521 Readiness layout checks

- **Parent / sub-features:** PLN-163
- **What it does:** The test checks no control is covered and nothing scrolls sideways.
- **Rules and edge cases:**
  - 1. The check runs at 1280 by 900, at 390 by 844 and at 1024 by 800 with reduced motion.
  - 2. Page width must not exceed the window width by more than one pixel.
  - 3. Every button, input, select and summary in the studio is scrolled into view and the element at its center must be itself or a parent or child of it.
  - 4. A covered control is reported by its test id or tag.
  - 5. The last control on the page must end above the bottom navigation when the navigation shows.
  - 6. The last control must also receive a click at its center.
  - 7. The long deck name in the fixture tests text wrapping.
  - 8. A right to left run is absent, a gap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/readiness.spec.ts`:`:86` to `:136` and `:158` to `:174`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/readiness.spec.ts`:`:86` to `:136` and `:158` to `:174`
- **Baseline:** `[x]` exists, right to left `[ ]`.
- **Arabic and RTL:** No right to left run exists; an Arabic run must repeat all three sizes.

### PLN-522 Readiness screenshots

- **Parent / sub-features:** PLN-163
- **What it does:** The test writes screenshots that a person must review.
- **Rules and edge cases:**
  - 1. Three images are written per size: top, bottom and the full page.
  - 2. They go to the `ui-screenshots` folder with the size name in the file name.
  - 3. No assertion reads the image, so a visual fault passes if the checks above pass, a finding.
  - 4. Onboarding is dismissed through a local storage key before each test.
  - 5. The reduced motion size sets the media preference.
  - 6. The shots show fixture data and must not be used as a product claim.
  - 7. The folder is output and should not be committed, which the repo ignore file was not checked for.
  - 8. A person signs off the nine images, a proposal as a release step.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/ui/readiness.spec.ts`:`:80` to `:84` and `:170` to `:179`
- **Dependencies:** PLN-163
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a browser test that mirrors the asserted case; a repeat run; a screenshot review by a person.
- **Sources:** `apps/web/tests/ui/readiness.spec.ts`:`:80` to `:84` and `:170` to `:179`
- **Baseline:** `[x]` capture exists, review step `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
