# 22.6 Accessibility and localisation testing

**Status:** reachable - `packages/core/src/metrics.ts` exists and the import graph reaches it; `packages/core/tests/metrics.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-201..208 and PLN-167. Grounded in the existing test layout, which holds 276 test files under `packages/core/tests`, 236 under `apps/web/tests` and 11 under `apps/worker/tests` at this commit, and in the CI workflow `.github/workflows/ci.yml`, which runs static, unit, e2e, ui and prod jobs with timeouts of 20, 30, 30, 40 and 45 minutes. No accessibility or localisation test exists in the repo today; every entry states what is missing.

### REL-701 Static accessibility rules in the pipeline

- **Parent / sub-features:** area 22 testing. Children REL-702 (keyboard).
- **What it does:** The static job checks the rendered pages for a fixed set of accessibility rules and fails on a violation, so the cheapest checks run on every push instead of in a manual audit.
- **Rules and edge cases:**
  - 1. The rules checked are: every image has a text alternative, every form control has a label, every button has an accessible name, heading levels do not skip, and no element sets `tabindex` above zero.
  - 2. The check runs on the pages the UI job already renders, so no new server is needed and the runtime stays inside the existing 40 minute timeout.
  - 3. A violation fails the job, and the failure names the rule and the selector, not only a count.
  - 4. The rule set is a fixed list in the repository, and adding a rule is a change to that list with its own test.
  - 5. A rule that cannot pass yet is listed as a known exception with a reason and a date, and the list is capped so it cannot become a permanent allow list.
  - 6. The check is skipped for internal admin pages only, and the skip is stated in the job output rather than silent.
  - 7. The check runs on the app's own components, not on third party embeds, which are listed separately.
  - 8. The job reports how many pages it checked, so a run that checked nothing is visible.
- **Data:** none.
- **API and events:** none.
- **UI:** none; CI only.
- **Repo placement:** `apps/web/tests/a11y/` (`new`) and a step in `.github/workflows/ci.yml` inside the ui job.
- **Dependencies:** REL-203, REL-402, PLN-167.
- **Acceptance:**
  - [ ] A missing label fails the job and names the selector.
  - [ ] The rule list is data with a test.
  - [ ] Known exceptions are capped and dated.
  - [ ] The job prints the page count it checked.
- **Test plan:** a fixture page with each violation, asserting the job fails with the right rule name; a test that a clean page passes; a test that the exception list is capped.
- **Sources:** our design; the job names and timeouts are read from `.github/workflows/ci.yml` in the repo.
- **Baseline:** `[x]` `A11Y_RULES`, `checkPage` and `runA11y` in `packages/core/src/quality-suites`: five fixed rules, selectors named, capped dated exceptions, pages checked reported. `[ ]` no UI job feeds it rendered pages yet.
- **Arabic and RTL:** The check runs the same rules against the Arabic build, so a page rendered right to left is covered by the same run.

### REL-702 Keyboard only pass as a test

- **Parent / sub-features:** REL-701, PLN-167. Children REL-703 (screen reader).
- **What it does:** The main flows are walked with the keyboard only in a test, so a flow that becomes mouse dependent fails before release.
- **Rules and edge cases:**
  - 1. The flows covered are: sign in, open a course, start a session, answer one card, end the session, open the planner, move a block and export the plan.
  - 2. The test drives the page with tab and enter and asserts the focused element's accessible name at each step, so a focus trap is caught.
  - 3. Focus must be visible at every step, and the test asserts a non empty outline or equivalent style on the focused element.
  - 4. The test fails if focus lands on an element with no accessible name.
  - 5. Escape closes the current sheet in every flow that opens one, and the test asserts it.
  - 6. The run happens in the existing e2e job, inside its 30 minute timeout, and is marked as a required check.
  - 7. A flow that needs a platform permission the test cannot grant is covered up to the permission and says so.
  - 8. The test runs in both left to right and right to left builds, and the arrow key assertions follow the visual direction.
- **Data:** none.
- **API and events:** none.
- **UI:** the flows above.
- **Repo placement:** `apps/web/tests/keyboard/` (`new`).
- **Dependencies:** REL-701, REL-205, PLN-167.
- **Acceptance:**
  - [ ] Each listed flow completes with the keyboard only.
  - [ ] Focus is visible at every step.
  - [ ] Escape closes every sheet.
  - [ ] The suite runs in both directions.
- **Test plan:** the suite itself is the test; a fixture page with a focus trap asserts the suite fails; a run against the RTL build.
- **Sources:** our design; the job names and timeouts are read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `KEYBOARD_FLOWS` lists the eight flows and `uncovered` names any without a test. `[ ]` no keyboard test exists.
- **Arabic and RTL:** The RTL run is part of this entry: the same flows are driven in an Arabic build and the focus order is asserted to follow the mirrored layout.

### REL-703 A screen reader pass, recorded honestly

- **Parent / sub-features:** REL-702. Children REL-704.
- **What it does:** The main screens are checked with a real screen reader, and the result is recorded per screen as passed, failed or not checked, because an unrecorded check is a claim without evidence.
- **Rules and edge cases:**
  - 1. The screens are: the dashboard, the planner, the session screen, a course page, the notification settings and the account deletion screen.
  - 2. Each screen is recorded with the reader used, the platform, the date and the result, in a file in the repository rather than in a chat.
  - 3. A screen that has not been checked is listed as not checked and is not implied to pass anywhere else in the spec.
  - 4. The check covers: every control announces a name, the card question and answers are announced in order, and a result is announced without moving focus unexpectedly.
  - 5. A failing screen opens a linked item with the finding, and the record shows whether the item is open.
  - 6. The record is re-run after any change to the screen's markup, and the date in the record is the last run.
  - 7. The file states plainly that a manual pass is not a guarantee, because it is one person on one device.
  - 8. The pass is run in the UI language of the screen, and the Arabic screens are recorded separately.
- **Data:** none.
- **API and events:** none.
- **UI:** the listed screens.
- **Repo placement:** `docs/accessibility/screen-reader-passes.md` (`new`, outside this spec's folders; the entry records the requirement, the file itself is the record).
- **Dependencies:** REL-701, REL-702, PLN-167.
- **Acceptance:**
  - [ ] Every listed screen has a recorded result or is marked not checked.
  - [ ] The record names the reader, platform and date.
  - [ ] A failure links an item with its state.
  - [ ] The file states that a manual pass is not a guarantee.
- **Test plan:** a review of the record against the screen list; a check that the record is updated when the screen's markup changes, which is a review step, not an automated test.
- **Sources:** our design; the honesty rule follows the unverified marking used across this spec.
- **Baseline:** `[x]` `SCREEN_READER_SCREENS` and `reviewScreenReaderRecords` in `packages/core/src/quality-suites`. `[ ]` `docs/accessibility/screen-reader-passes.md` is not written; no screen has been checked.
- **Arabic and RTL:** The Arabic screens are recorded separately, and the record states which language each run used.

### REL-704 Contrast and motion checks that cannot drift

- **Parent / sub-features:** REL-703. Children none.
- **What it does:** Text and control contrast are computed from the theme values rather than eyeballed, and reduced motion is asserted in a test, so both stay true after a style change.
- **Rules and edge cases:**
  - 1. Contrast is computed for every text and background pair in the theme, and a pair below the target ratio fails the unit job.
  - 2. The target ratio is stated in one constant, and the test names the failing pair with both colours and the computed ratio.
  - 3. The check covers the light and dark themes and the four heatmap levels already in `packages/core/src/metrics.ts` (`HEATMAP_LEVELS` is 4), because a colour scale is where contrast usually fails.
  - 4. A block or badge kind is never distinguished by colour alone, and a test asserts each kind has a text label in its rendered markup.
  - 5. The reduced motion test renders with the media query set and asserts that no transition property is applied to the card and the sheet.
  - 6. The checks run in the unit job, inside its 30 minute timeout, and need no browser.
  - 7. A new theme value that is not covered by a pair is a test failure, so a colour cannot be added without a contrast result.
  - 8. The ratio the app targets is recorded with the test, so raising it is a deliberate change with a diff.
- **Data:** none.
- **API and events:** none.
- **UI:** theme and components.
- **Repo placement:** `apps/web/tests/theme/contrast.test.ts` (`new`) and `apps/web/tests/theme/motion.test.ts` (`new`).
- **Dependencies:** REL-701, REL-202, PLN-167.
- **Acceptance:**
  - [ ] Every theme pair has a computed ratio and a failing pair fails the job.
  - [ ] The heatmap levels are covered.
  - [ ] Each block kind has a text label in the markup.
  - [ ] Reduced motion removes transitions.
- **Test plan:** the two suites; a fixture pair below target asserting the failure message; a fixture with a colour-only kind asserting the label test fails.
- **Sources:** `HEATMAP_LEVELS` is read from `packages/core/src/metrics.ts`; the contrast target is our choice and is stated as one constant.
- **Baseline:** `[x]` `contrastRatio`, `failingPairs`, `colourWithoutPair` and `CONTRAST_TARGET` in `packages/core/src/quality-suites`. `[ ]` the theme pairs and the reduced motion test are not written.
- **Arabic and RTL:** Contrast is direction independent, and the motion test runs on the RTL build as well.

### REL-705 Localisation coverage and missing strings

- **Parent / sub-features:** area 22 testing, LMS-086. Children REL-706 (RTL layout).
- **What it does:** The pipeline reports how much of the interface each language actually covers, and a string that exists in one language and not another fails the job rather than falling back silently.
- **Rules and edge cases:**
  - 1. The source language is English, and every other language is compared against its key set.
  - 2. A key present in the source and missing in a translation fails the job, with the key name and the language.
  - 3. A key present in a translation and not in the source fails the job as an orphan, because it will never be used.
  - 4. A translated string with no placeholders matching the source fails the job, since a lost placeholder breaks the message.
  - 5. Coverage is reported per language as a count of translated keys over total, and the number is published in the job output.
  - 6. A language below 100 percent is allowed to ship only when its coverage is stated in the app's language list (LMS-086), and the check asserts that the stated number matches the computed one.
  - 7. The check is a static analysis over the locale files and runs in the static job inside its 20 minute timeout.
  - 8. Plural forms are checked per language's own plural rules, and a language that needs more forms than it has fails.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the language list reads the coverage figure.
- **Repo placement:** `packages/core/tests/i18n/coverage.test.ts` (`new`).
- **Dependencies:** LMS-086, REL-201, REL-402.
- **Acceptance:**
  - [ ] A missing key fails with the key and language.
  - [ ] An orphan key fails.
  - [ ] A placeholder mismatch fails.
  - [ ] The stated coverage in the app matches the computed number.
- **Test plan:** fixture locale files with a missing key, an orphan, a lost placeholder and a plural shortfall, each asserting the failure; a test that the coverage figure is the same one the app displays.
- **Sources:** our design; the job names and timeouts are read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `coverageReport` and `coverageProblems` in `packages/core/src/quality-suites`; a test holds the real English and Arabic catalogs at 100 percent with matching placeholders. `[ ]` plural forms per language and the stated-coverage list are not checked.
- **Arabic and RTL:** Arabic is one of the checked languages, and its plural forms are checked by its own rules rather than the English ones.

### REL-706 Right to left layout regression

- **Parent / sub-features:** REL-705. Children REL-707 (formatting).
- **What it does:** The main screens are rendered in an Arabic build and compared against stored snapshots, so a change that breaks the mirrored layout is caught as a diff.
- **Rules and edge cases:**
  - 1. The screens covered are the same list as REL-703, plus the room screen and the exam-day page.
  - 2. The snapshot is a rendered image of the screen at two widths, and a diff above a stated pixel threshold fails the job.
  - 3. The threshold is stated in one constant and the failure names the screen and the changed region.
  - 4. The snapshots are regenerated only by a deliberate command, so an accidental change cannot be accepted by re-running the job.
  - 5. Mixed direction content is part of the fixtures: an Arabic title with a Latin word, a number and a URL in the same line.
  - 6. The run happens in the ui job inside its 40 minute timeout, and it covers the two widths that job already renders.
  - 7. A screen with no snapshot fails the job, so a new screen cannot skip the check silently.
  - 8. The suite states which screens are covered and which are not, and a screen without a snapshot is listed as not covered rather than implied to pass.
- **Data:** snapshot files in the repository.
- **API and events:** none.
- **UI:** the listed screens.
- **Repo placement:** `apps/web/tests/rtl/` (`new`) with snapshots beside it.
- **Dependencies:** REL-705, REL-203, LMS-076.
- **Acceptance:**
  - [ ] Each listed screen has a snapshot at both widths.
  - [ ] A diff above the threshold fails with the screen name.
  - [ ] Snapshots are only regenerated by a deliberate command.
  - [ ] Mixed direction fixtures are included.
- **Test plan:** the suite; a deliberate markup change asserting the failure message; a check that the regenerate command is separate from the test command.
- **Sources:** our design; the two widths and the job timeout are read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `RTL_SCREENS` and `uncovered` name the screens a snapshot suite must cover. `[ ]` no snapshots or diff threshold exist.
- **Arabic and RTL:** This entry is the RTL regression itself, and the mixed direction fixtures are the point of it.

### REL-707 Numbers, dates and times in every locale

- **Parent / sub-features:** REL-706. Children REL-708 (test data).
- **What it does:** Every formatted value goes through one formatting module and is tested per locale, so a date does not appear in one order in the planner and another in the course page.
- **Rules and edge cases:**
  - 1. Formatting of dates, times, durations, counts and percentages is done by one module, and a test asserts no component formats these inline.
  - 2. Each supported locale has fixtures for a date, a time, a duration over an hour and a count over a thousand.
  - 3. Arabic uses Arabic-Indic digits where the locale asks for them, and the test asserts the exact expected string rather than a pattern.
  - 4. A time zone is always explicit in the formatted output path, and a call without a zone fails the test, which prevents a device zone leaking into a server render.
  - 5. Durations are formatted as hours and minutes, not as a decimal, and the test covers 90 minutes and 366 minutes.
  - 6. Percentages always carry the value they are a percentage of in the surrounding text, and the test asserts the number is present.
  - 7. The module is the only place a locale string is chosen, and adding a locale adds a fixture file that the test discovers automatically.
  - 8. A missing locale falls back to English and the fallback is recorded, so a silent English date in an Arabic screen is visible in the test output.
- **Data:** fixture files per locale.
- **API and events:** none.
- **UI:** all screens.
- **Repo placement:** `packages/core/src/format/index.ts` (`new`) and `packages/core/tests/format/` (`new`).
- **Dependencies:** REL-705, PLN-176, CAL-004.
- **Acceptance:**
  - [ ] No component formats a date or a number inline, enforced by a test.
  - [ ] Each locale has exact expected strings.
  - [ ] A format call without a zone fails.
  - [ ] A fallback to English is recorded in the output.
- **Test plan:** the fixture suite per locale; a source scan test for inline formatting; a test that a call without a zone throws.
- **Sources:** our design; the zone rule restates PLN-176 in this spec.
- **Baseline:** `[ ]` no formatting module exists.
- **Arabic and RTL:** Arabic digits, the Arabic percent sign and the Arabic date order are the fixtures this entry exists for.

### REL-708 Test data that actually contains Arabic

- **Parent / sub-features:** REL-707. Children none.
- **What it does:** The shared test fixtures include Arabic names, titles and mixed direction text, so the suite exercises the layouts and formatting that break in production.
- **Rules and edge cases:**
  - 1. The shared fixture set includes at least: an Arabic only title, an Arabic title with a Latin word, a name with a Latin initial, a number inside Arabic text and a URL inside Arabic text.
  - 2. The fixtures are used by the UI and RTL suites, so a layout bug shows up in the existing runs rather than a separate one.
  - 3. A fixture string is never a transliteration of an English one, because a transliteration hides the shaping problems the fixture exists to find.
  - 4. The fixture set is data in one file, and a test asserts every string is non empty and that the required kinds are present.
  - 5. Fixtures contain no real person's name or contact detail, and the file states that they are invented.
  - 6. Card content fixtures include an Arabic question with a Latin answer and the reverse, because answer rendering is where direction usually fails.
  - 7. The fixtures are used in the format tests (REL-707) so the same strings prove formatting and layout.
  - 8. A new fixture kind is added to the same file with its own assertion, so the set cannot grow without being checked.
- **Data:** `apps/web/tests/fixtures/arabic.ts` (`new`).
- **API and events:** none.
- **UI:** the suites above.
- **Repo placement:** the fixture file plus a small assertion test beside it.
- **Dependencies:** REL-706, REL-707, REL-205.
- **Acceptance:**
  - [ ] Every required fixture kind is present, enforced by a test.
  - [ ] No fixture is a transliteration of an English string.
  - [ ] The file states that the names are invented.
  - [ ] Card fixtures include both direction mixes.
- **Test plan:** the assertion test over the fixture file; a review that the fixtures are invented; a run of the UI and RTL suites using the fixtures.
- **Sources:** our design; the fixture idea follows the mixed direction requirement in LMS-076.
- **Baseline:** `[x]` `ARABIC_FIXTURES` and `reviewFixtures` in `packages/core/src/quality-suites`: seven kinds, invented strings. `[ ]` the UI and RTL suites do not use them yet.
- **Arabic and RTL:** This entry supplies the Arabic test data the rest of the accessibility and localisation work depends on.
