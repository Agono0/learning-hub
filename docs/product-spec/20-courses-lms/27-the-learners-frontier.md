# 20.27 The learner's frontier in a course

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/course-path/frontier.ts`: `LessonStage` completed, in-progress, ready, soft-locked (line 19); `LessonFrontier` with slug, title, stage, minutes, `blockedBy` and `fixFirst` (line 21); `Unlocker` with skill, downstream lessons, minutes to train and locked lessons (line 32); `FrontierResult` with lessons, `next`, unlockers, completed and total (line 43); `computeFrontier(model, state, options)` at line 58 with a mastery threshold defaulting to `PREREQ_MASTERY_THRESHOLD` and a cap on unlockers. In `model.ts`: `DEFAULT_LESSON_MINUTES` 20 (line 15), `buildCourseModel` (line 49), `masteryById` (line 108), `statusOf` (line 117). A lesson is soft-locked, never hard locked: the learner can still open it.

### LMS-247 Four stages for every lesson

- **Parent / sub-features:** LMS-023 area 20.
- **What it does:** Each lesson is completed, in progress, ready or soft-locked.
- **Rules and edge cases:**
  - 1. 1. `computeFrontier` returns one `LessonFrontier` per lesson.
  - 2. 2. Completed and in-progress come from stored progress through `statusOf`.
  - 3. 3. Ready means the prerequisites are at or above the mastery bar.
  - 4. 4. Soft-locked means one or more direct prerequisites are below the bar.
  - 5. 5. A soft-locked lesson can still be opened, and the page says what is below the bar.
  - 6. 6. The stage is computed from records and not stored.
  - 7. 7. Counts of completed and total are returned.
  - 8. 8. A test builds four lessons, one per stage, and asserts the stages and counts.
- **Data:** none stored.
- **API and events:** none new.
- **UI:** a stage chip in words.
- **Repo placement:** `packages/core/src/course-path/frontier.ts:58`.
- **Dependencies:** LMS-023.
- **Acceptance:**
  - [ ] The four stages are returned.
  - [ ] A soft-locked lesson is openable.
- **Test plan:** a four-stage test; an open-locked test; a counts test.
- **Sources:** `packages/core/src/course-path/frontier.ts:19` and `:58`.
- **Baseline:** `[x]` exists, the open rule is `[unverified]` at the page.
- **Arabic and RTL:** Chips are words in both languages.

### LMS-248 What blocks a lesson and what to fix first

- **Parent / sub-features:** LMS-247.
- **What it does:** A soft-locked lesson names the skills below the bar and the deepest ones to fix first.
- **Rules and edge cases:**
  - 1. 1. `blockedBy` lists direct prerequisite skills below the bar, as slugs.
  - 2. 2. `fixFirst` lists the deepest unmastered prerequisites.
  - 3. 3. A slug is shown with the skill's name.
  - 4. 4. The list is ordered by depth then by slug.
  - 5. 5. A lesson that is not soft-locked has empty lists.
  - 6. 6. The page links each skill to a lesson that trains it.
  - 7. 7. A skill never trained by any lesson is shown as a gap to the author, not the learner.
  - 8. 8. A test builds a chain of three skills and asserts fixFirst names the deepest below the bar.
- **Data:** none.
- **API and events:** none.
- **UI:** a blocked by list.
- **Repo placement:** `packages/core/src/course-path/frontier.ts:21`.
- **Dependencies:** LMS-247.
- **Acceptance:**
  - [ ] fixFirst names the deepest.
  - [ ] Empty lists for ready lessons.
- **Test plan:** a chain test; an empty test; a link test.
- **Sources:** `packages/core/src/course-path/frontier.ts:21`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Skill names keep their language.

### LMS-249 The next lesson

- **Parent / sub-features:** LMS-247.
- **What it does:** The course page continues with one lesson chosen by a stated rule.
- **Rules and edge cases:**
  - 1. 1. `next` is a lesson slug or null.
  - 2. 2. It is the course page's continue target, per the type comment.
  - 3. 3. Null shows a completed message, or a message that nothing is ready.
  - 4. 4. A ready lesson is preferred over a soft-locked one `[unverified]` rule.
  - 5. 5. The choice is the same every time for the same state.
  - 6. 6. The learner can always pick another lesson.
  - 7. 7. The choice never depends on other learners.
  - 8. 8. A test with all lessons completed asserts null and the completed message.
- **Data:** none.
- **API and events:** none.
- **UI:** a continue button.
- **Repo placement:** `packages/core/src/course-path/frontier.ts:43`.
- **Dependencies:** LMS-247.
- **Acceptance:**
  - [ ] The choice is deterministic.
  - [ ] Null is explained.
- **Test plan:** a determinism test; a null test; a prefer-ready test.
- **Sources:** `packages/core/src/course-path/frontier.ts:43`.
- **Baseline:** `[x]` the field exists, the rule `[unverified]`.
- **Arabic and RTL:** The button mirrors.

### LMS-250 Unlockers, the skills worth training

- **Parent / sub-features:** LMS-247.
- **What it does:** The learner sees which skills would open the most lessons and how long they take.
- **Rules and edge cases:**
  - 1. 1. Each unlocker has downstream lessons, minutes to train and locked lessons.
  - 2. 2. The list is capped by `maxUnlockers`.
  - 3. 3. The order is by locked lessons then by minutes, `[unverified]`.
  - 4. 4. Minutes use each lesson's estimate, or 20 when none exists.
  - 5. 5. A skill with nothing downstream is not listed.
  - 6. 6. The list is a suggestion and never forces order.
  - 7. 7. Minutes are shown as an estimate.
  - 8. 8. A test builds two skills and asserts the order and the minute sums.
- **Data:** none.
- **API and events:** none.
- **UI:** a what to train list.
- **Repo placement:** `packages/core/src/course-path/frontier.ts:32`.
- **Dependencies:** LMS-247.
- **Acceptance:**
  - [ ] The cap holds.
  - [ ] Missing estimates use 20.
- **Test plan:** a cap test; a default-minutes test; an order test.
- **Sources:** `packages/core/src/course-path/frontier.ts:32` and `packages/core/src/course-path/model.ts:15`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Minutes use the user's numerals.

### LMS-251 The mastery bar

- **Parent / sub-features:** LMS-247.
- **What it does:** The bar for a prerequisite is one number, shown to the learner.
- **Rules and edge cases:**
  - 1. 1. The threshold defaults to `PREREQ_MASTERY_THRESHOLD`, imported from curriculum progress.
  - 2. 2. An option can override it for a test or a course.
  - 3. 3. The bar is shown as a percent.
  - 4. 4. The bar applies to every lesson of the course alike.
  - 5. 5. Mastery comes from `masteryById`, which reads the learner's state.
  - 6. 6. A skill without state counts as not mastered.
  - 7. 7. Changing the bar changes stages and is logged per LMS-167.
  - 8. 8. A test sets the bar twice and asserts a lesson moves between ready and soft-locked.
- **Data:** an optional course bar `[unverified]`.
- **API and events:** none.
- **UI:** a bar line on the course page.
- **Repo placement:** `packages/core/src/course-path/frontier.ts:52`.
- **Dependencies:** LMS-247, LMS-167.
- **Acceptance:**
  - [ ] The bar is shown.
  - [ ] A missing state is not mastered.
- **Test plan:** a bar test; a missing-state test; a log test.
- **Sources:** `packages/core/src/course-path/frontier.ts:52`.
- **Baseline:** `[x]` the option exists, the numeric default was not read.
- **Arabic and RTL:** Percent uses the user's numerals.

### LMS-252 Frontier without a network

- **Parent / sub-features:** LMS-247.
- **What it does:** The frontier is computed on the device from local data.
- **Rules and edge cases:**
  - 1. 1. The function is pure and needs no network.
  - 2. 2. It reads a model and a learner state only.
  - 3. 3. A course of 500 lessons is computed within 200 ms, `proposal`.
  - 4. 4. A stale model after a course update is rebuilt on open.
  - 5. 5. A learner state missing a lesson treats it as not started.
  - 6. 6. No data leaves the device.
  - 7. 7. Errors give a plain message and an empty frontier.
  - 8. 8. A test computes 500 lessons and asserts time and results.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/course-path/frontier.ts`.
- **Dependencies:** LMS-247.
- **Acceptance:**
  - [ ] It works offline.
  - [ ] A large course is fast.
- **Test plan:** an offline test; a 500-lesson test; a rebuild test.
- **Sources:** `packages/core/src/course-path/frontier.ts:58`.
- **Baseline:** `[x]` pure by construction, the time bound is a proposal.
- **Arabic and RTL:** Not applicable.
