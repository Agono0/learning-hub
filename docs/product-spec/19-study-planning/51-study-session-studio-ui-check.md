# 19.51 Study session studio UI check

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/ui/study-session.spec.ts` (about 265 lines; header, fixtures, assumptions text, the render checks, range checks, the changed list check and the emptied list check read): a browser test with the API mocked over fixture data that checks the page on desktop, narrow and reduced motion views, the preview headline and funnel, honest recall wording, range refusals, start opening exactly the previewed ids and the emptied list message. The page code was not read and the tests were not run here.

### PLN-481 Study session studio over fixture data

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A page lets a learner choose which cards to study before opening the review queue.
- **Rules and edge cases:**
  - 1. The spec mocks the API in the browser, so it shows the real client over fixture data and not a live collection.
  - 2. Selection logic is covered by core, API and end to end tests, per the file header.
  - 3. The page has a form with tags, a lapse minimum, a recall limit, a size limit and a preview button.
  - 4. The preview calls the API once per click and nothing before it.
  - 5. The test checks desktop 1280 by 900, narrow 390 by 844 and a reduced motion view.
  - 6. The screenshots are taken from rendered pages.
  - 7. No horizontal overflow beyond 1 pixel is allowed.
  - 8. The last control must clear the bottom navigation and nothing may cover a control.
- **Data:** none stored, the list is a preview.
- **API and events:** the study session preview route and the review queue link.
- **UI:** the study session page.
- **Repo placement:** `apps/web/tests/ui/study-session.spec.ts`:`:1` to `:32` and `:82` to `:197`.
- **Dependencies:** PLN-481.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check; a repeat run.
- **Sources:** `apps/web/tests/ui/study-session.spec.ts`:`:1` to `:32` and `:82` to `:197`.
- **Baseline:** `[x]` tests exist.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-482 A preview that says what it did

- **Parent / sub-features:** PLN-481.
- **What it does:** The headline and summary count what was picked.
- **Rules and edge cases:**
  - 1. The headline reads that 20 cards were picked from 57 that match, out of 9000 scanned, in the fixture.
  - 2. A truncation line says how many more match than a session holds, 37 more and at most 20.
  - 3. The summary says how many are suspended and buried, 14 and 3 in the fixture.
  - 4. A funnel shows each filter step and its count, such as with every chosen tag.
  - 5. Each card row shows deck, label, state, lapses and due time.
  - 6. The last card in the fixture has no recall and says no estimate.
  - 7. The query sent holds tags, minimum lapses, states, sort and limit.
  - 8. The test asserts these texts and the query parts.
- **Data:** none stored, the list is a preview.
- **API and events:** the study session preview route and the review queue link.
- **UI:** the study session page.
- **Repo placement:** `apps/web/tests/ui/study-session.spec.ts`:`:150` to `:170`.
- **Dependencies:** PLN-481.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check; a repeat run.
- **Sources:** `apps/web/tests/ui/study-session.spec.ts`:`:150` to `:170`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-483 Honest wording about recall

- **Parent / sub-features:** PLN-481.
- **What it does:** Recall figures are labelled as estimates and never promised.
- **Rules and edge cases:**
  - 1. The assumptions list says estimated recall comes from the default FSRS 6 forgetting curve and each card's stored stability and last review.
  - 2. It says no custom weights were found and that it is not a validated prediction.
  - 3. New cards and cards without stability or last review have no estimate.
  - 4. Suspended and buried cards are left out because the review queue refuses them.
  - 5. The page must not contain guarantee, will pass, confidence interval, better learning or optimal.
  - 6. The test asserts the banned words are absent by a case blind pattern.
  - 7. No score ranks the learner.
  - 8. Each assumption is visible without a tap.
- **Data:** none stored, the list is a preview.
- **API and events:** the study session preview route and the review queue link.
- **UI:** the study session page.
- **Repo placement:** `apps/web/tests/ui/study-session.spec.ts`:`:8` to `:14` and `:159` to `:166`.
- **Dependencies:** PLN-481.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check; a repeat run.
- **Sources:** `apps/web/tests/ui/study-session.spec.ts`:`:8` to `:14` and `:159` to `:166`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-484 Range checks before the preview

- **Parent / sub-features:** PLN-481.
- **What it does:** Out of range sizes are refused and not quietly changed.
- **Rules and edge cases:**
  - 1. A size of 101 shows a form error and sends no request.
  - 2. A size of 100 is accepted.
  - 3. A recall percent of 100 shows an error saying 1 to 99 percent and sends no request.
  - 4. The page never clamps a value to make it fit.
  - 5. The error names the allowed range.
  - 6. The request count in the test stays 0 for refused input.
  - 7. The form keeps what the learner typed.
  - 8. The tests assert the messages and the request count.
- **Data:** none stored, the list is a preview.
- **API and events:** the study session preview route and the review queue link.
- **UI:** the study session page.
- **Repo placement:** `apps/web/tests/ui/study-session.spec.ts`:`:198` to `:212`.
- **Dependencies:** PLN-481.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check; a repeat run.
- **Sources:** `apps/web/tests/ui/study-session.spec.ts`:`:198` to `:212`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-485 Start opens exactly the previewed list

- **Parent / sub-features:** PLN-481.
- **What it does:** Starting uses the same cards as the preview, or says they changed.
- **Rules and edge cases:**
  - 1. Start goes to the review queue with the card ids in the same order as the list.
  - 2. If cards changed since the preview the page shows a message that the cards changed and stays on the study session page.
  - 3. After a new preview the learner can start.
  - 4. The review queue refuses a stale list, per the assumptions text.
  - 5. Picking cards schedules nothing and each answer counts as a real review.
  - 6. The learner answers each card themselves.
  - 7. Start is not shown when the list is empty.
  - 8. The tests assert the URL with the ids and the changed message.
- **Data:** none stored, the list is a preview.
- **API and events:** the study session preview route and the review queue link.
- **UI:** the study session page.
- **Repo placement:** `apps/web/tests/ui/study-session.spec.ts`:`:186` to `:196` and `:214` to `:231`.
- **Dependencies:** PLN-481.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check; a repeat run.
- **Sources:** `apps/web/tests/ui/study-session.spec.ts`:`:186` to `:196` and `:214` to `:231`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### PLN-486 An empty list names the filter that emptied it

- **Parent / sub-features:** PLN-481.
- **What it does:** When nothing matches, the page says which step removed the last card.
- **Rules and edge cases:**
  - 1. The funnel counts fall step by step, 8983 studyable, 412 with every tag and 0 within the lapse range in the fixture.
  - 2. The summary says the list emptied at the named step.
  - 3. The start button is not shown.
  - 4. The view is checked on desktop and narrow screens.
  - 5. The learner can change that one filter and preview again.
  - 6. No blame wording is used.
  - 7. The funnel is private to the learner.
  - 8. The test asserts the message and that the start button count is 0.
- **Data:** none stored, the list is a preview.
- **API and events:** the study session preview route and the review queue link.
- **UI:** the study session page.
- **Repo placement:** `apps/web/tests/ui/study-session.spec.ts`:`:233` to `:270`.
- **Dependencies:** PLN-481.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check; a repeat run.
- **Sources:** `apps/web/tests/ui/study-session.spec.ts`:`:233` to `:270`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.
