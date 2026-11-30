# 20.45 Courses page UI check

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/ui/depth-courses-search.spec.ts` (about 240 lines; the header, theme helper, fixture courses, courses hero and stats checks, the empty state check and the search check read; the decks checks from line 157 were not read as they belong to another lane): a browser test with the catalog mocked, in dark desktop and light narrow views, with screenshots and an overflow check. The page code was not read and the tests were not run here.

### LMS-355 Courses page checked over a mock catalog

- **Parent / sub-features:** LMS-235 area 20.
- **What it does:** A browser test renders the courses page from a fixed catalog in two views.
- **Rules and edge cases:**
  - 1. The catalog response is fulfilled in the browser, so no network or live data is used.
  - 2. The two views are desktop dark at 1280 by 800 and narrow light at 390 by 844.
  - 3. The test forces the theme on the page root and asserts it, so a screenshot never shows a stale theme.
  - 4. The saved settings response is stubbed so a late settings load cannot change the theme.
  - 5. A full page screenshot is saved under the visual output folder for each view.
  - 6. Horizontal overflow must be 0 or less.
  - 7. The same file also covers search and decks, which belong to other lanes.
  - 8. A new courses screen adds a view here first.
- **Data:** none stored.
- **API and events:** the course catalog route, mocked in the browser.
- **UI:** the courses page.
- **Repo placement:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:1` to `:46` and `:120` to `:147`.
- **Dependencies:** LMS-355.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check in both themes; a repeat run.
- **Sources:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:1` to `:46` and `:120` to `:147`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### LMS-356 Fixture courses

- **Parent / sub-features:** LMS-355.
- **What it does:** The fixture holds one course in progress and one finished and certified.
- **Rules and edge cases:**
  - 1. Each course has id, slug, title, subtitle, emoji, level, estimated hours, track, progress, next lesson, certified flag, lhcf flag and updated time.
  - 2. Progress holds completed, total and a fraction, 4 of 10 and 8 of 8 in the fixture.
  - 3. The finished course has no next lesson and is certified.
  - 4. Levels in the fixture are Beginner and Intermediate.
  - 5. Both courses share one track, Learning science.
  - 6. The lhcf flag marks courses from the course file format.
  - 7. Estimated hours are 6 and 4.
  - 8. The test fixture is the example shape for the list route.
- **Data:** none stored.
- **API and events:** the course catalog route, mocked in the browser.
- **UI:** the courses page.
- **Repo placement:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:86` to `:112`.
- **Dependencies:** LMS-355.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check in both themes; a repeat run.
- **Sources:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:86` to `:112`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### LMS-357 Continue hero and resume link

- **Parent / sub-features:** LMS-355.
- **What it does:** The top of the page offers the next lesson of the course in progress.
- **Rules and edge cases:**
  - 1. The hero title shows the next lesson title, Why retrieval beats rereading in the fixture.
  - 2. A resume link points to the lesson route with its id, id 5 in the fixture.
  - 3. A finished course gives no hero.
  - 4. The hero picks a course that still has a next lesson.
  - 5. If two courses qualify the choice rule is `[unverified]`, as the page code was not read.
  - 6. The link needs no sign in step on this single user hub, `[unverified]`.
  - 7. The hero is a link and never auto starts a lesson.
  - 8. The test asserts the title and the href.
- **Data:** none stored.
- **API and events:** the course catalog route, mocked in the browser.
- **UI:** the courses page.
- **Repo placement:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:125` to `:136`.
- **Dependencies:** LMS-355.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check in both themes; a repeat run.
- **Sources:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:125` to `:136`.
- **Baseline:** `[x]` exists, the tie rule `[unverified]`.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### LMS-358 Stats line

- **Parent / sub-features:** LMS-355.
- **What it does:** A small line shows lessons done and certified courses.
- **Rules and edge cases:**
  - 1. A label Lessons done is visible.
  - 2. A line reads of 2 courses, 1 certified in the fixture.
  - 3. Counts come from the catalog list and not from a second call, `[unverified]`.
  - 4. The stats are private to the learner.
  - 5. No stat ranks the learner against anyone.
  - 6. Certified means a certificate was issued, as in LMS-229.
  - 7. The numbers use the learner's numerals.
  - 8. The test asserts the label and the count line.
- **Data:** none stored.
- **API and events:** the course catalog route, mocked in the browser.
- **UI:** the courses page.
- **Repo placement:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:133` to `:135`.
- **Dependencies:** LMS-355.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check in both themes; a repeat run.
- **Sources:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:133` to `:135`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numerals follow the user's locale.

### LMS-359 Empty state with real fixtures

- **Parent / sub-features:** LMS-355.
- **What it does:** With no courses the page still renders.
- **Rules and edge cases:**
  - 1. The test opens the page against the real fixture database.
  - 2. The heading Courses at level 1 must be visible within 60 seconds.
  - 3. The page shows an empty state and no error.
  - 4. A first course can be imported from the same page, `[unverified]`.
  - 5. No spinner stays forever.
  - 6. The test does not check the empty state text, a gap.
  - 7. An empty state test for narrow screens is `[ ]`.
  - 8. The test asserts only the heading.
- **Data:** none stored.
- **API and events:** the course catalog route, mocked in the browser.
- **UI:** the courses page.
- **Repo placement:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:149` to `:155`.
- **Dependencies:** LMS-355.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check in both themes; a repeat run.
- **Sources:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:149` to `:155`.
- **Baseline:** `[~]` the heading only, the rest `[ ]`.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### LMS-360 Theme and layout checks

- **Parent / sub-features:** LMS-355.
- **What it does:** Both themes must be readable and the layout must not spill.
- **Rules and edge cases:**
  - 1. Dark and light are each checked with a real screenshot.
  - 2. The theme class and the color scheme are set together.
  - 3. A 1500 ms wait lets animation settle before the screenshot.
  - 4. Reduced motion is not checked in this file, a gap.
  - 5. Right to left layout is not checked, a gap.
  - 6. Overflow is measured as scroll width minus client width.
  - 7. Screenshots are for human review and are not compared pixel by pixel, `[unverified]`.
  - 8. A reduced motion and a right to left view are `[ ]` tests to add.
- **Data:** none stored.
- **API and events:** the course catalog route, mocked in the browser.
- **UI:** the courses page.
- **Repo placement:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:15` to `:38` and `:137` to `:147`.
- **Dependencies:** LMS-355.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check in both themes; a repeat run.
- **Sources:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:15` to `:38` and `:137` to `:147`.
- **Baseline:** `[x]` two themes, the gaps open.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.

### LMS-361 Search hits that link and highlight

- **Parent / sub-features:** LMS-355.
- **What it does:** The same file checks that search results are links with the query highlighted.
- **Rules and edge cases:**
  - 1. Search hits are mocked, so the test is repeatable.
  - 2. A hit is a link to its page, notes in the fixture.
  - 3. At least 3 highlight marks appear for the query forgetting.
  - 4. The first mark text matches the query case blind.
  - 5. Search covers the learner's own content only, `[unverified]`.
  - 6. Course lessons appear in search, `[unverified]`.
  - 7. Highlight needs a non color cue as well, `[ ]`.
  - 8. The test asserts the href, the mark count and the first mark text.
- **Data:** none stored.
- **API and events:** the course catalog route, mocked in the browser.
- **UI:** the courses page.
- **Repo placement:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:48` to `:83`.
- **Dependencies:** LMS-355.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The test exists, and was not run here, `[unverified]`.
- **Test plan:** the named test in this file; a screenshot check in both themes; a repeat run.
- **Sources:** `apps/web/tests/ui/depth-courses-search.spec.ts`:`:48` to `:83`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The page needs Arabic text and right to left layout, which this test does not cover.
