# Device sync: course authoring and desirable difficulty (action panels, authoring studio, example courses, desirable difficulty studio)

Grounded in `apps/web/src/components/{course-authoring/ActionPanels.tsx,course-authoring/CourseAuthoringStudio.tsx,course-authoring/example-course.ts,course-path/example-course.ts,DesirableDifficultyStudio.tsx}` (read this session).

### DISC-931 Course authoring action panels contract

- **What it does:** ActionPanels.tsx (446 lines) holds the course-authoring action views: export, diff list, merge, and refactor form.
- **Repo placement:** `apps/web/src/components/course-authoring/ActionPanels.tsx`.
- **Rules:**
  - All computation lives in `@learning-hub/core/curriculum/authoring`: `applyRefactor`, `describeChange`, `describeRefactor`, typed across `Change`, `Choice`, `CourseDiff`, `MergeConflict`, `MergeResult`, `PacketResult`, `RefactorOp`, and `RefactorPreview`.
  - Courses are `LhcfCourse` from `@learning-hub/core/curriculum`; text views build through `courseToText` with `REFACTOR_KINDS` and `formatBytes` helpers.
- **Acceptance:**
  - [ ] A refactor previews through core before applying.
  - [ ] Merge conflicts render as conflicts, never silently resolved.
- **Baseline:** [x] Implemented: `apps/web/src/components/course-authoring/ActionPanels.tsx` shipped.
- **Dependencies:** `@learning-hub/core/curriculum/authoring`.
- **Notes:** Consumed by the authoring studio (DISC-932).

### DISC-932 Course authoring studio contract

- **What it does:** CourseAuthoringStudio.tsx (333 lines) is the LHCF course review, diff, merge, and refactor workbench.
- **Repo placement:** `apps/web/src/components/course-authoring/CourseAuthoringStudio.tsx`.
- **Rules:**
  - Analysis helpers (`compareSources`, `courseToText`, `loadCourse`, `mergeSources`, `reviewCourse`, `reviewMarkdown`) live in the local analysis module; action views come from ActionPanels (DISC-931) and review displays from the local alignment, finding, level, and outcome components plus a Disclaimer.
  - Ships with the example course (DISC-933) preloaded so the review has something to show.
- **Acceptance:**
  - [ ] Loading a course runs the review and shows findings.
  - [ ] The disclaimer renders alongside review output.
- **Baseline:** [x] Implemented: `apps/web/src/components/course-authoring/CourseAuthoringStudio.tsx` shipped.
- **Dependencies:** local analysis module; ActionPanels (DISC-931); EXAMPLE_COURSE (DISC-933).
- **Cross-references:** PLAT-1119 pins the test file.
- **Notes:** Review heuristics themselves live in core (DISC-943).

### DISC-933 Course authoring example course contract

- **What it does:** course-authoring/example-course.ts (105 lines) is the small SQL-starter example course with a few honest rough edges so the review has something to show.
- **Repo placement:** `apps/web/src/components/course-authoring/example-course.ts`.
- **Rules:**
  - Parsed through `lhcfCourseSchema` at module load, so an invalid example fails fast.
  - Content: slug sql-starter, beginner level, 3 estimated hours, 3 outcomes, skills select then joins (joins requires select).
- **Acceptance:**
  - [ ] The module parses against the LHCF schema.
  - [ ] The review finds the intentional rough edges.
- **Baseline:** [x] Implemented: `apps/web/src/components/course-authoring/example-course.ts` shipped.
- **Dependencies:** `@learning-hub/core/curriculum` schema.
- **Notes:** Rough edges are intentional fixtures, not defects.

### DISC-934 Course path example course contract

- **What it does:** course-path/example-course.ts (58 lines) is the small intro-statistics example course so the course-path page can be tried without pasting anything.
- **Repo placement:** `apps/web/src/components/course-path/example-course.ts`.
- **Rules:**
  - LHCF form, shape checked by `parseCurriculum` in the studio test, per the header.
  - Skills form a prerequisite chain (spread requires averages); lessons are built by a helper that fills objective, type concept, and optional estMinutes.
- **Acceptance:**
  - [ ] The example parses through `parseCurriculum`.
  - [ ] The prerequisite chain renders in path order.
- **Baseline:** [x] Implemented: `apps/web/src/components/course-path/example-course.ts` shipped.
- **Dependencies:** course-path page and its `parseCurriculum`.
- **Notes:** Fixture only; not user content.

### DISC-935 Desirable difficulty studio contract

- **What it does:** DesirableDifficultyStudio.tsx (1071 lines) is the desirable difficulties and multi-ladder retrieval generation studio.
- **Repo placement:** `apps/web/src/components/DesirableDifficultyStudio.tsx`.
- **Rules:**
  - All computation lives in core: `CALIBRATED_GENERATION_CHALLENGES`, `calculateRetrievalStrengthDecay`, `calculateStorageHalfLifeHours`, the `DesirableDifficultySession`, and `exportGenerativeChallengesToFSRSCards`, typed across `FSRSGenerativeCard` and `GenerativeChallengeItem`.
  - The header cites Bjork and Bjork 1992 and 2011 (storage vs retrieval strength phase space), Slamecka and Graf 1978 (4-rung generation ladder: stem completion, anagram, reverse inquiry, analogy), Roediger and Karpicke 2006 (testing effect crucible), and FSRS generative stability scaling as the repo's framework notes, recorded descriptively.
  - Telemetry display pairs with DesirableDifficultyHUD (DISC-894).
- **Acceptance:**
  - [ ] A generation challenge runs through the session engine.
  - [ ] Challenges export to FSRS cards.
- **Baseline:** [x] Implemented: `apps/web/src/components/DesirableDifficultyStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/generation`; DesirableDifficultyHUD (DISC-894).
- **Cross-references:** PLAT-1106 pins the test file.
- **Notes:** Studio and HUD split follows the family pattern (PLAT-1375).
