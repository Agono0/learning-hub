# 20.31 Duplicate exercises in a course

**Status:** reachable - `apps/web/src/components/course-authoring/DuplicateDismissals.tsx` exists and the import graph reaches it; `packages/core/tests/curriculum-duplicates-dismissals.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/duplicates.ts` (235 lines, header and exports read): `DUPLICATE_THRESHOLD` 0.82 and `EXAM_OVERLAP_THRESHOLD` 0.7 (lines 15 and 16); `DuplicatePair` with two exercises, a score and `sameAnswer` (line 18); `DuplicateOptions` with `threshold` and `limit` (highest scores first); `findDuplicateExercises` line 41; `DUPLICATE_RULES` line 88; `duplicateFindings` line 148. Scores come from word shingles and a bigram similarity. The header says reworded duplicates can slip through and honest repetition for spaced review can match, so a match is a question for the author and never a verdict. A final exam item that copies a lesson item tests memory of the item, not of the skill.

### LMS-271 Finding near duplicates

- **Parent / sub-features:** LMS-253 area 20.
- **What it does:** Pairs of exercises that look alike are listed with a score.
- **Rules and edge cases:**
  - 1. A pair scores from word shingles and bigram similarity.
  - 2. A pair at or above 0.82 is a duplicate candidate, the default `DUPLICATE_THRESHOLD`.
  - 3. The author can set another threshold between 0 and 1.
  - 4. Pairs are returned highest score first, up to a limit.
  - 5. A pair says whether the answers are the same.
  - 6. Each pair names both exercises by lesson and key.
  - 7. A candidate is never deleted by the tool.
  - 8. A test builds an exact copy and a reworded copy and asserts the exact one is listed and the score is above 0.82.
- **Data:** none.
- **API and events:** none.
- **UI:** a pair list with both texts side by side.
- **Repo placement:** `packages/core/src/curriculum/authoring/duplicates.ts:41`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] The default is 0.82.
  - [ ] Nothing is deleted.
- **Test plan:** an exact-copy test; a threshold test; an order test.
- **Sources:** `packages/core/src/curriculum/authoring/duplicates.ts:15` and `:41`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Text compare is on words, and Arabic word boundaries are `[unverified]` in the shingle step.

### LMS-272 Exam items that copy lesson items

- **Parent / sub-features:** LMS-271.
- **What it does:** A final exam item that copies a lesson item is flagged at a lower bar.
- **Rules and edge cases:**
  - 1. The overlap bar is 0.7, `EXAM_OVERLAP_THRESHOLD`.
  - 2. An exam item above the bar against a lesson item is a finding.
  - 3. The finding says the item tests memory of the item, not of the skill.
  - 4. The fix hint is to reword with a new case.
  - 5. A deliberate reuse can be marked as intended, with a note.
  - 6. A marked reuse is not reported again until the text changes.
  - 7. The check never touches a learner's exam attempts.
  - 8. A test copies a lesson item into the exam and asserts the finding and the hint.
- **Data:** an intended-reuse mark on the exercise `[unverified]`.
- **API and events:** none.
- **UI:** an exam overlap list.
- **Repo placement:** `packages/core/src/curriculum/authoring/duplicates.ts:16`.
- **Dependencies:** LMS-271.
- **Acceptance:**
  - [ ] The bar is 0.7.
  - [ ] A mark silences until a change.
- **Test plan:** a copy test; a mark test; a no-touch test.
- **Sources:** `packages/core/src/curriculum/authoring/duplicates.ts:16` and `:148`.
- **Baseline:** `[x]` the threshold exists, the mark is `[ ]`.
- **Arabic and RTL:** The list mirrors.

### LMS-273 Repetition that is meant

- **Parent / sub-features:** LMS-271.
- **What it does:** Spaced review repeats items on purpose, and the tool says so.
- **Rules and edge cases:**
  - 1. The header states honest repetition can match.
  - 2. A finding is worded as a question, not as an error.
  - 3. A pair in a review lesson is marked as likely intended, `proposal`.
  - 4. The author can dismiss a pair for good.
  - 5. A dismissal is stored with the pair's text hash so a change reopens it.
  - 6. A dismissal is per course.
  - 7. A count of dismissed pairs is shown.
  - 8. A test dismisses a pair, edits one side, and asserts the pair returns.
- **Data:** dismissals (`new`).
- **API and events:** none.
- **UI:** a dismiss action.
- **Repo placement:** `packages/core/src/curriculum/authoring/duplicates.ts`.
- **Dependencies:** LMS-271.
- **Acceptance:**
  - [x] A dismissal holds until a text change.
  - [x] Wording is a question.
- **Test plan:** a dismiss test; an edit-reopen test; a count test.
- **Sources:** `packages/core/src/curriculum/authoring/duplicates.ts:1` to `:8`.
- **Baseline:** `[x]` Landed: the duplicate findings are worded as questions; `dismissalFor` stores the rule, path and an FNV-1a hash of the evidence the author dismissed; `isDuplicateDismissed` reopens a pair the moment either side's text changes; `applyDuplicateDismissals` splits a report into open duplicates, dismissed count and everything else; `DuplicateDismissals` in `apps/web/src/components/course-authoring/DuplicateDismissals.tsx` shows the dismiss action, the count and a restore. Tests in `packages/core/tests/curriculum-duplicates-dismissals.test.ts` cover a dismissal holding, an edit reopening it, the count, and the question wording. Storage note: the dismissals live in the authoring page's browser state keyed per course, not in a table, so no migration was needed; the spec's `dismissals (new)` table is still the shape to use if dismissals ever need to follow the author across devices.
- **Arabic and RTL:** The action is bilingual.

### LMS-274 What the score cannot see

- **Parent / sub-features:** LMS-271.
- **What it does:** The help states the limits of the match.
- **Rules and edge cases:**
  - 1. Reworded duplicates can slip through.
  - 2. Two different questions with shared words can match.
  - 3. The score is a lexical measure and says nothing about meaning.
  - 4. The help says no tool replaces reading.
  - 5. A learner never sees duplicate scores.
  - 6. Scores are rounded to two places when shown.
  - 7. The help is shown once with the list and can be reopened.
  - 8. A test asserts the help text is present on the list.
- **Data:** none.
- **API and events:** none.
- **UI:** a help line.
- **Repo placement:** `packages/core/src/curriculum/authoring/duplicates.ts`.
- **Dependencies:** LMS-271.
- **Acceptance:**
  - [x] The limits are stated.
  - [x] Scores are authors-only.
- **Test plan:** a help test; a rounding test; a learner-route test.
- **Sources:** `packages/core/src/curriculum/authoring/duplicates.ts:1` to `:8`.
- **Baseline:** `[x]` Landed: `DUPLICATE_HELP` states the three limits (reworded duplicates can slip through, shared words can match two different questions, spaced review repeats on purpose) and the line that no tool replaces reading; it sits in a collapsible block with the duplicate list, open on first view and reopenable. `formatDuplicateScore` rounds to two places for any surface that shows a raw score. The duplicate list exists only in the authoring studio, so a learner never sees a score. Not done: an explicit learner-route test, since there is no learner route that reads duplicate findings.
- **Arabic and RTL:** The help is bilingual.

### LMS-275 Speed on a large course

- **Parent / sub-features:** LMS-271.
- **What it does:** The pair search stays fast on a big course.
- **Rules and edge cases:**
  - 1. The search compares exercise pairs, which grows with the square of the count.
  - 2. A course of 2000 exercises runs within 5 seconds, `proposal`.
  - 3. Shingles are computed once per exercise.
  - 4. A cheap pre-filter skips pairs that share no terms, `[unverified]` whether present.
  - 5. A slow run can be cancelled.
  - 6. The result is capped by the limit option.
  - 7. The run is on the device, off the main thread when possible.
  - 8. A test builds 2000 exercises and asserts completion within the bound.
- **Data:** none.
- **API and events:** none.
- **UI:** a progress line.
- **Repo placement:** `packages/core/src/curriculum/authoring/duplicates.ts:41`.
- **Dependencies:** LMS-271.
- **Acceptance:**
  - [ ] A large course completes.
  - [ ] A run can be cancelled.
- **Test plan:** a 2000-exercise test; a cancel test; a cap test.
- **Sources:** `packages/core/src/curriculum/authoring/duplicates.ts:25`.
- **Baseline:** `[~]` limit option exists, the bound is a proposal.
- **Arabic and RTL:** Not applicable.

### LMS-276 Duplicate rules in the author report

- **Parent / sub-features:** LMS-271.
- **What it does:** The findings join the other author rules in one list.
- **Rules and edge cases:**
  - 1. `DUPLICATE_RULES` lists the rule ids and descriptions.
  - 2. `duplicateFindings` returns findings in the shared finding shape.
  - 3. Findings group with the other authoring checks.
  - 4. The rule list is shown in a rules page.
  - 5. A rule can be switched off per course.
  - 6. A switched off rule is listed as off.
  - 7. Findings never block saving or publishing, `proposal`.
  - 8. A test asserts every rule id appears in the rules page.
- **Data:** course rule settings `[unverified]`.
- **API and events:** none.
- **UI:** a rules page.
- **Repo placement:** `packages/core/src/curriculum/authoring/duplicates.ts:88`.
- **Dependencies:** LMS-271.
- **Acceptance:**
  - [ ] Every rule is listed.
  - [ ] Findings do not block.
- **Test plan:** a rules-page test; a switch-off test; a no-block test.
- **Sources:** `packages/core/src/curriculum/authoring/duplicates.ts:88` and `:148`.
- **Baseline:** `[x]` the lists exist, the page is `[unverified]`.
- **Arabic and RTL:** The page mirrors.
