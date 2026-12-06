# 63.2 Curriculum handlers (AS-BUILT)

Header: read at `main` ada9df660bd5523b1b1ab20bf23e788acc38651b. Spec branch tip read for dedupe: bb554e2. Template: `../00-entry-template.md`. Grounded in the handler sources under `apps/web/src/server/handlers/curriculum/` (17 route files plus `_shared.ts`, 1261 lines read in full) and the 18 shims under `apps/web/app/api/curriculum/`. Folder 20 owns the course model and the LHCF engine (LMS-265, LMS-301, LMS-382); folder 51 owns the new-course page. Folder 26 already carries a one-line contract for each of these routes (DISC-1036 to DISC-1050, DISC-1066); folder 25 carries the root and catalog contracts (PLAT-1471, PLAT-1554); folder 50 owns the simulator in depth (EXS-101 to EXS-104, DISC-1041), so the simulator is cross-referenced here and not restated. These entries record what the handlers do today: the validation limits, the queries, the writes and the responses.

Reading, not running: every claim comes from reading the code. Anything only a run can settle, and every bug candidate, is `[unverified]` and is a note for review, not a finding.

### CUH-101 The curriculum tree

- **Parent / sub-features:** CUH (curriculum handlers as built). Children CUH-102 to CUH-119. Contract: PLAT-1554, LMS-382.
- **What it does:** `GET /api/curriculum` returns every track with its courses, each course with its units, each unit with its lessons. The curriculum page builds its tree from this one call.
- **Rules and edge cases:**
  1. Four queries run in sequence: all tracks ordered by `createdAt` descending, all courses with no ordering, all units by `order`, all lessons by `order`. There is no filter, no pagination and no workspace scope.
  2. The nesting is built in memory with a filter per level, so the cost is the product of the row counts. A library with thousands of lessons still sends all of them in one response.
  3. Courses come back in whatever order the database returns them, because the course query has no `orderBy`. The course's own `order` column is read but never applied here. `[unverified]` whether the page re-sorts.
  4. This GET is the only verb on this file that is not wrapped in `withRoute`. A thrown database error therefore escapes the shared error mapping that the POST and PATCH get. `[unverified]` what the framework renders.
  5. The response is `{ tracks }` with each track spread first, so any new column on the track table appears in the payload without a handler change.
- **Data:** reads `tracks`, `courses`, `units`, `lessons`. No writes.
- **API and events:** `GET /api/curriculum`. No events.
- **UI:** the curriculum page tree and the course pickers that reuse the same payload.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/route.ts` (lines 31 to 56); shim `apps/web/app/api/curriculum/route.ts`; `packages/db` schema tables.
- **Dependencies:** LMS-382 (page data), folder 20 course model.
- **Acceptance:**
  - [ ] The tree nests tracks, courses, units and lessons in one response.
  - [ ] Courses keep their own `order` when the tree is built.
- **Test plan:** handler test asserting the nesting with two tracks and an out-of-order course.
- **Sources:** `curriculum/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** titles and descriptions travel as stored; the handler does no direction work.

### CUH-102 Creating a course, by AI or by hand

- **Parent / sub-features:** CUH-101. Children: none. Contract: PLAT-1554, LMS-265.
- **What it does:** `POST /api/curriculum` creates a course from a topic or a reading source through the configured AI provider, or from a complete course structure the caller supplies, with no AI involved.
- **Rules and edge cases:**
  1. The body schema is `{ topic?, pdfId?, depth?, manual? }`: `topic` trimmed to 500 characters, `pdfId` a positive integer, `depth` up to 100 characters, `manual` accepted as unknown and validated later.
  2. `manual` is checked first. Its value goes through `parseGeneratedCourse`, the same schema the AI output must satisfy, including the Bloom-verb rule, and then through `insertGeneratedCourse`. The response is `{ ok: true, mode: 'manual', trackId, courseId, unitIds, lessonIds, skillIds, edgeCount, course }`.
  3. With no AI provider configured the route answers 400 with `needsSetup: true` and a `manualHint` naming the two ways forward: the manual builder, or the prompt-transport flow with `feature=course-generator`. This is the non-AI escape hatch, not an error the learner has to solve.
  4. `pdfId` is resolved through `getSource`; an unknown id is 404 `source not found`. Neither `topic` nor a resolved source text is 400 `topic or pdfId required`.
  5. The prompt is built by `generateCoursePrompt({ topic, pdfText, depth })` and the answer is requested with `generatedCourseSchema`. Provider failures go through `aiErrorResponse`, so base URLs, model ids and upstream statuses stay on the server.
  6. The parsed course is persisted by `insertGeneratedCourse` in one transaction: track, course, units, lessons, skills, skill edges and mastery seeds. A partially inserted course cannot be committed.
  7. The AI response is `{ ok: true, trackId, courseId, unitIds, lessonIds, skillIds, edgeCount, course }`. The same persistence function serves `/api/ai/generate` with `kind: 'course'`.
- **Data:** inserts one `tracks` row, one `courses` row, N `units`, N `lessons`, N `skills`, skill edges and mastery seed rows, all inside `withTransaction`.
- **API and events:** `POST /api/curriculum`. No events.
- **UI:** the create panel on the curriculum page; the new-course page drives the prompt and import routes instead.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/route.ts` (lines 58 to 116); `apps/web/src/lib/curriculum-server.ts` `insertGeneratedCourse`; `packages/core` `generateCoursePrompt`, `parseGeneratedCourse`, `generatedCourseSchema`; `@/lib/ai` `requireAI`, `AIUnavailableError`, `aiErrorResponse`.
- **Dependencies:** LMS-265, LMS-301, folder 51.
- **Acceptance:**
  - [ ] A manual body persists exactly like an AI body.
  - [ ] A missing provider is a 400 with `needsSetup`, not a 500.
  - [ ] An unknown `pdfId` is a 404.
- **Test plan:** handler test for the manual path and for the no-provider path with the AI module stubbed.
- **Sources:** `curriculum/route.ts`, `apps/web/src/lib/curriculum-server.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** a course generated in Arabic keeps its titles and lesson text as the model returned them; the handler does not transform direction.

### CUH-103 Marking a lesson complete from the curriculum page

- **Parent / sub-features:** CUH-101. Children: none. Contract: PLAT-1554.
- **What it does:** `PATCH /api/curriculum` ticks or un-ticks one lesson from the curriculum tree and awards the lesson XP on the first completion.
- **Rules and edge cases:**
  1. The body is `{ lessonId, complete? }`: `lessonId` a positive integer with the message "lessonId required"; `complete` an optional boolean.
  2. An unknown lesson is 404 `lesson not found`.
  3. `complete: false` clears `completedAt` and answers `{ ok: true, completed: false }`. There is no XP reversal, so un-ticking and re-ticking a lesson awards nothing the second time.
  4. `complete: true` on a lesson that has no `completedAt` stamps the current time and calls `awardXp(db, { source: 'lesson', meta: { lessonId, title } })`. The XP value is the canonical `XP_REWARDS.lesson` (30) inside the XP repo.
  5. `complete: true` on an already completed lesson writes nothing and answers `{ ok: true, completed: true }`. The route returns no `xpEarned`, unlike the lesson player route, so a caller cannot show the amount from this response.
  6. Omitting `complete` is treated as completion, because the check is `complete === false`.
- **Data:** updates `lessons.completedAt`; inserts the XP row through `awardXp`.
- **API and events:** `PATCH /api/curriculum`. No events.
- **UI:** the lesson checkbox in the curriculum tree.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/route.ts` (lines 118 to 123); `packages/db` `awardXp`; `packages/core` `XP_REWARDS`.
- **Dependencies:** PLAT-1554, XP repo (rule 7 canonical path).
- **Acceptance:**
  - [ ] A second completion awards no XP.
  - [ ] Un-ticking clears `completedAt` and leaves the XP row alone.
- **Test plan:** handler test for the three states: first completion, repeat, un-tick.
- **Sources:** `curriculum/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** no direction-specific behavior.

### CUH-104 The course catalog

- **Parent / sub-features:** CUH-101. Children: none. Contract: PLAT-1471
- **What it does:** `GET /api/curriculum/courses` returns the catalog of courses with their progress and a continue link for each.
- **Rules and edge cases:**
  1. The whole handler is one expression: `Response.json({ courses: listCourses() })`. The file is five lines and holds no logic.
  2. Progress, the continue target and the ordering are all decided inside the `listCourses` repo, so this entry can only state what the payload is called. `[unverified]` the exact progress formula, which lives in `packages/db`.
  3. There is no query parameter, no filter and no paging: every course comes back.
- **Data:** reads through `listCourses`; no writes.
- **API and events:** `GET /api/curriculum/courses`. No events.
- **UI:** the courses catalog page.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/route.ts` (all 5 lines); shim `apps/web/app/api/curriculum/courses/route.ts`; `packages/db` `listCourses`.
- **Dependencies:** PLAT-1471, LMS-382.
- **Acceptance:**
  - [ ] The payload key is `courses`.
  - [ ] Every course is returned with a progress value and a continue target.
- **Test plan:** handler test asserting the key and the row count for a two-course library.
- **Sources:** `curriculum/courses/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** no direction-specific behavior.

### CUH-105 One course: the overview and the delete

- **Parent / sub-features:** CUH-104. Children: none. Contract: DISC-1036.
- **What it does:** `GET /api/curriculum/courses/:id` returns the course overview: the syllabus with per-lesson statuses and soft locks, the projects, the exam and the certificate status. `DELETE` removes the course and its exercise deck.
- **Rules and edge cases:**
  1. `:id` goes through `routeId`, which accepts only a positive integer; anything else is treated as missing and answers 404 `course not found` rather than a 400.
  2. The overview comes from `getCourseOverview(id)` in the db layer; a null result is the same 404. The handler adds no field of its own.
  3. `DELETE` answers `{ ok: true }` when `deleteCourse(id)` reports a deletion and 404 `course not found` otherwise. There is no confirmation parameter and no soft delete.
  4. The delete keeps review history and removes the course's exercise deck. `[unverified]` whether the deck is removed when another course shares it, which the handler does not check.
- **Data:** reads through `getCourseOverview`; deletes the course row and its deck through `deleteCourse`.
- **API and events:** `GET /api/curriculum/courses/:id`, `DELETE /api/curriculum/courses/:id`. No events.
- **UI:** the course overview page; the delete action in the course menu.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/route.ts` (20 lines); shim `apps/web/app/api/curriculum/courses/[id]/route.ts`; `../../_shared` `routeId`, `notFound`; `packages/db` `getCourseOverview`, `deleteCourse`.
- **Dependencies:** DISC-1036, folder 20 course model.
- **Acceptance:**
  - [ ] A non-numeric id is a 404, not a 400.
  - [ ] A delete of an unknown id is a 404.
- **Test plan:** handler test for the id coercion and both delete outcomes.
- **Sources:** `curriculum/courses/[id]/route.ts`, `curriculum/_shared.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** no direction-specific behavior.

### CUH-106 Issuing the course certificate

- **Parent / sub-features:** CUH-105. Children: none. Contract: DISC-1037.
- **What it does:** `GET /api/curriculum/courses/:id/certificate` reports whether the certificate is issued, whether the course is eligible and what is missing. `POST` issues it when the course rules are met.
- **Rules and edge cases:**
  1. The GET returns `{ course: { title, emoji }, issued, eligible, missing }`, taking the certificate block from the same overview the course route uses. An unknown course is 404 `course not found`.
  2. The POST calls `issueCertificate(id)` and maps three outcomes: `missing` containing `Course not found` becomes 404; not issued becomes 409 `{ error: 'Not eligible yet', missing }`; issued returns `{ issued }`.
  3. Re-posting on an issued certificate returns the same certificate, so the call is idempotent. The handler does not check for an existing one itself; the repo decides.
  4. The eligibility rules themselves are not in the handler. `[unverified]` the exact rule set, which lives in `packages/db` and is surfaced only through `missing`.
- **Data:** reads the course and its progress; writes one certificate row through `issueCertificate`.
- **API and events:** `GET /api/curriculum/courses/:id/certificate`, `POST` on the same path. No events.
- **UI:** the certificate panel on the course overview.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/certificate/route.ts` (29 lines); shim `apps/web/app/api/curriculum/courses/[id]/certificate/route.ts`; `packages/db` `issueCertificate`.
- **Dependencies:** DISC-1037, CUH-105.
- **Acceptance:**
  - [ ] An ineligible course is a 409 with the missing list.
  - [ ] A second POST returns the same certificate.
- **Test plan:** handler test for the three POST outcomes.
- **Sources:** `curriculum/courses/[id]/certificate/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** no direction-specific behavior; the certificate text is not rendered here.

### CUH-107 The course final exam

- **Parent / sub-features:** CUH-105. Children: none. Contract: DISC-1038.
- **What it does:** `GET /api/curriculum/courses/:id/exam` returns the exam paper without answers, with the pass score, the time and the learner's best result. `POST` grades a submitted attempt.
- **Rules and edge cases:**
  1. The exam is read from `courses.spec.finalExam` on the course row. A course with no final exam answers 404 `exam`, the same body as an unknown course.
  2. The GET returns `{ exercises, passScore, minutes, bestScore, attempts }`; `minutes` is null when the spec does not set it, and the two result fields come from the course overview.
  3. The POST body is `{ answers: unknown[] }` capped at 200 entries, one per exercise in order. Grading runs on the server through `gradeExercise` for each exercise; the client never scores anything.
  4. The attempt is recorded by `recordExamAttempt(id, scores, passScore, questionCount)`. It validates the mean, individual results, expected question count and UTC timestamp before opening a write transaction. A refusal returns `{ ok: false, error }` without a row; success returns `{ ok: true, score, passed }`. The handler maps a refusal to HTTP 400 with the validation code.
  5. The response is `{ score, passed, passScore, results, certificate }`, where each result carries `score`, `correct`, `feedback` and `pending`, and the certificate block carries only `eligible` and `missing`.
  6. Exam answers are deliberately not scheduled as cards: the header states that a final exam measures, while the lesson exercises, which are already cards, do the spacing. Contrast the simulator in EXS-101, whose misses do become cards.
  7. A short `answers` array is not rejected. `[unverified]` what `gradeExercise` returns for a missing answer, which the exercise grader decides.
- **Data:** reads `courses.spec`; inserts an exam attempt row through `recordExamAttempt`.
- **API and events:** `GET /api/curriculum/courses/:id/exam`, `POST` on the same path. No events.
- **UI:** the final exam screen on the course overview.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/exam/route.ts` (67 lines); shim under `apps/web/app/api/curriculum/courses/[id]/exam/`; `packages/core/practice` `gradeExercise`; `packages/core/curriculum` `LhcfCourse`; `packages/db` `recordExamAttempt`, `getCourseOverview`.
- **Dependencies:** DISC-1038, CUH-106, LMS-301.
- **Acceptance:**
  - [ ] Grading happens on the server for every exercise.
  - [ ] A course without a final exam is a 404.
- **Test plan:** handler test with a two-exercise exam and one wrong answer.
- **Sources:** `curriculum/courses/[id]/exam/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** answer text is compared by the exercise grader, not here; the handler does no normalization.

### CUH-108 Exporting a course as LHCF

- **Parent / sub-features:** CUH-105. Children: none. Contract: DISC-1039.
- **What it does:** `GET /api/curriculum/courses/:id/export?format=json|yaml` downloads the course as an LHCF file, so it can be backed up, shared, or handed to an AI to improve.
- **Rules and edge cases:**
  1. `format=yaml` switches to YAML; every other value, including a missing one, produces JSON with two-space indentation and a trailing newline.
  2. The filename is the slugified course slug or title plus `.lhcf.json` or `.lhcf.yaml`, sent as `content-disposition: attachment`.
  3. The content type is `application/yaml` or `application/json`, both with `charset=utf-8`.
  4. The body is built by `exportCurriculum(id)`, and an unknown id is 404 `course not found`. There is no partial export and no scope parameter.
  5. The YAML serializer is called with `lineWidth: 0`, so long strings are not folded. That keeps a re-import byte-stable.
- **Data:** reads the whole course graph through `exportCurriculum`; no writes.
- **API and events:** `GET /api/curriculum/courses/:id/export`. No events.
- **UI:** the export action in the course menu; the improve-course flow on the prompt route feeds this output back to an AI.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/export/route.ts` (25 lines); `packages/core/curriculum` `slugify`; `packages/db` `exportCurriculum`; `yaml` `stringify`.
- **Dependencies:** DISC-1039, LMS-301, CUH-112.
- **Acceptance:**
  - [ ] The default format is JSON.
  - [ ] The filename carries the `.lhcf` infix and the right extension.
- **Test plan:** handler test for both formats and the header values.
- **Sources:** `curriculum/courses/[id]/export/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** the export writes Arabic text as UTF-8 with no escaping; the YAML path keeps it readable.

### CUH-109 The lesson player

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1046.
- **What it does:** `GET /api/curriculum/lessons/:id` returns everything the lesson screen shows. `POST` records one of four player actions: start, time, complete or reopen.
- **Rules and edge cases:**
  1. The GET returns theory, worked examples, key terms, resources, reflection prompts, the lesson's exercise cards, the progress and the previous and next lesson ids, all from `getLessonView`. An unknown id is 404 `lesson not found`.
  2. The POST body is `{ action, timeSpentSec?, reflections? }`: `action` one of `start`, `time`, `complete`, `reopen`; `timeSpentSec` from 0 to 14400 (four hours) and optional; `reflections` up to 10 strings of 5000 characters each.
  3. `start` and `time` both call `startLesson(id, timeSpentSec ?? 0)` and answer `{ ok: true }`. The two actions differ only in the client's intent, not in the write.
  4. `reopen` calls `reopenLesson(id)` and answers `{ ok: true, status: 'in_progress' }`.
  5. `complete` calls `completeLesson` and gets back whether this was the first completion. Only the first completion awards XP, through the canonical `awardXp` path, and the response carries `xpEarned: XP_REWARDS.lesson` or 0 plus `nextLessonId`.
  6. A missing lesson is a 404 before the body is read, so an unknown id with a malformed body answers 404 rather than 400.
  7. The four-hour cap on `timeSpentSec` is per report, not per lesson: the player sends deltas, so a long session is many small reports.
- **Data:** writes lesson progress, the time spent and the reflections; inserts an XP row on the first completion.
- **API and events:** `GET /api/curriculum/lessons/:id`, `POST` on the same path. No events.
- **UI:** the lesson player screen.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/lessons/[id]/route.ts` (60 lines); shim `apps/web/app/api/curriculum/lessons/[id]/route.ts`; `packages/db` `getLessonView`, `startLesson`, `completeLesson`, `reopenLesson`, `awardXp`.
- **Dependencies:** DISC-1046, CUH-103, CUH-111.
- **Acceptance:**
  - [ ] Only the first completion awards XP.
  - [ ] `timeSpentSec` above four hours is rejected.
- **Test plan:** handler test for each action and the time cap.
- **Sources:** `curriculum/lessons/[id]/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** reflections and lesson text are stored as typed; the handler does no direction work.

### CUH-110 Ticking a project stage checklist

- **Parent / sub-features:** CUH-105. Children: none. Contract: DISC-1066.
- **What it does:** `PATCH /api/curriculum/stages/:id` replaces a project stage's checklist with the caller's ticks. The stage counts as complete when every item is ticked.
- **Rules and edge cases:**
  1. The body is `{ checked: boolean[] }` capped at 30 entries. A longer array is a schema failure through `withRoute`.
  2. `:id` must be a positive integer; anything else is 404 `stage not found` before the body is read.
  3. The whole array is written as given, so the call is a replace rather than a merge. A client that sends fewer entries than the stage has items loses the tail. `[unverified]` whether `setStageChecks` pads or truncates to the stored item count.
  4. The response is `{ stage }` with the recomputed stage, or 404 when `setStageChecks` returns nothing.
- **Data:** writes the stage's check array and its derived completion flag.
- **API and events:** `PATCH /api/curriculum/stages/:id`. No events.
- **UI:** the project stage checklist on the course overview.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/stages/[id]/route.ts` (18 lines); shim `apps/web/app/api/curriculum/stages/[id]/route.ts`; `packages/db` `setStageChecks`.
- **Dependencies:** DISC-1066, CUH-105.
- **Acceptance:**
  - [ ] More than 30 entries is refused.
  - [ ] A full tick set marks the stage complete.
- **Test plan:** handler test for the 30-item cap and a partial tick.
- **Sources:** `curriculum/stages/[id]/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** no direction-specific behavior.

### CUH-111 Answering an exercise card

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1047.
- **What it does:** `POST /api/curriculum/practice` grades one exercise card and, unless the grade is pending, records it through the one review pipeline, so lesson practice and deck review feed the same memory system.
- **Rules and edge cases:**
  1. The body is `{ cardId, answer, confidence?, timeMs?, pretest? }`: `cardId` a positive integer, `answer` unknown, `confidence` 0 or 1, `timeMs` from 0 to 3 600 000, `pretest` an optional boolean.
  2. A card that does not exist, or whose content has no `exercise` block, is 404 `exercise card`. Only cards with an exercise payload can be practised here.
  3. The answer is graded on the server by `gradeExercise`. The client's own verdict is never read.
  4. With `pretest: true` the route returns the result, the explanation and `review: null`, and writes nothing. The header explains why: pretesting primes curiosity without altering BKT mastery or Elo.
  5. When the grade is `pending`, meaning free text or code awaiting a score, the route returns the result with `review: null` and records no review.
  6. Otherwise `executeReview` runs the full pipeline: FSRS scheduling, revlog, XP, streak, BKT and Elo. The response carries `review.due`, `review.xpEarned` and `review.streak.current`.
  7. The attempt is counted on the card's lesson through `lessonIdForCard` and `recordLessonAttempt`. A card that belongs to no lesson skips the counter silently.
  8. `confidence` defaults to 1 (confident), which is what the metacognition and hypercorrection audits read later. A client that omits it makes every answer look confident.
- **Data:** reads `cards`; inserts a revlog row, XP, streak and mastery updates through `executeReview`; increments the lesson's attempt counter.
- **API and events:** `POST /api/curriculum/practice`. No events.
- **UI:** the practice step inside the lesson player; the pretest lab.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/practice/route.ts` (67 lines); shim `apps/web/app/api/curriculum/practice/route.ts`; `packages/core/practice` `gradeExercise`; `packages/db` `executeReview`, `lessonIdForCard`, `recordLessonAttempt`.
- **Dependencies:** DISC-1047, rule 7 canonical review path, PLAT-1546, PLAT-1549.
- **Acceptance:**
  - [ ] A pretest answer writes no review.
  - [ ] A pending grade writes no review.
  - [ ] A normal answer updates the card's due date through `executeReview`.
- **Test plan:** handler test for the three paths, plus one card with no lesson.
- **Sources:** `curriculum/practice/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** free-text answers are graded by the exercise grader; the handler adds no normalization.

### CUH-112 The course-writing prompts

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1048.
- **What it does:** `GET /api/curriculum/prompt` returns a copy-paste prompt that makes any AI write a new course in LHCF. `POST` returns a prompt that asks an AI to improve an existing course.
- **Rules and edge cases:**
  1. The GET reads its values from the query string and drops every blank one before validating, so `?topic=x&goal=` behaves like `?topic=x`.
  2. The query schema is `{ topic, currentLevel?, goal?, hoursPerWeek?, weeks?, language?, style?, projects?, format? }`: `topic` 2 to 300 characters with the message "Tell us what you want to learn.", `hoursPerWeek` 0.5 to 80, `weeks` 1 to 104, and `projects` the string `0` or `1`.
  3. A validation failure is a 400 with `{ error: 'Invalid request', detail: [...] }` listing every issue message. Unlike the other routes in this family, the detail is returned as a list rather than through the shared error mapper.
  4. `projects` is a string flag: anything other than `0` means projects are wanted, so an absent value turns them on.
  5. `format` is accepted and validated but not used by the handler: the prompt is always returned as a string in `{ prompt }`. `[unverified]` whether `buildCurriculumPrompt` reads a format elsewhere.
  6. The POST body is `{ courseId, request }` with `request` 3 to 2000 characters ("Describe what to change."). The course is exported with `exportCurriculum` and embedded in the prompt as pretty-printed JSON; an unknown course is 404 `course not found`.
  7. The improve prompt is built with `buildImproveCurriculumPrompt`, which tells the AI to keep every slug stable so a re-import preserves progress.
- **Data:** the GET writes nothing; the POST reads the course through `exportCurriculum`.
- **API and events:** `GET /api/curriculum/prompt`, `POST /api/curriculum/prompt`. No events.
- **UI:** the new-course wizard and the improve panel; folder 51 covers the page that calls them.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/prompt/route.ts` (54 lines); shim `apps/web/app/api/curriculum/prompt/route.ts`; `packages/core/curriculum` `buildCurriculumPrompt`, `buildImproveCurriculumPrompt`.
- **Dependencies:** DISC-1048, CCI-101 (folder 51), CUH-108.
- **Acceptance:**
  - [ ] A blank query value is dropped, not rejected.
  - [ ] An unknown `courseId` on the POST is a 404.
- **Test plan:** handler test for the blank-value drop and the improve path.
- **Sources:** `curriculum/prompt/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** `language` is passed into the prompt, so the AI is asked for that language; the handler does not translate anything itself.

### CUH-113 Importing a course from text

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1045.
- **What it does:** `POST /api/curriculum/import` takes a pasted AI reply or a file's contents in JSON, YAML or Markdown, validates it as LHCF, and either previews it or imports it.
- **Rules and edge cases:**
  1. The body is `{ text, filename?, format?, dryRun? }`. `text` is capped at `LHCF_MAX_SOURCE_CHARS` and an over-long text is refused with a message telling the learner to split the curriculum into several courses; `filename` up to 260 characters.
  2. The request body is read with a byte cap of `LHCF_MAX_SOURCE_CHARS * 4 + 4096`, four bytes per source character plus room for the other fields.
  3. A validation failure is a normal 200 with `{ ok: false, format, errors, warnings, fixes }`. The errors are path-addressed and belong to the learner, so they are not a server error.
  4. A valid course produces a preview: `slug`, `title`, `subtitle`, `emoji`, `level`, `track`, `stats`, an `outline` of module titles with lesson titles, and `updatesExisting` from a slug lookup.
  5. With `dryRun: true` the route stops at the preview. Otherwise `importCurriculum(course)` runs and the response adds `report`.
  6. The import is an upsert by slug, so re-importing an improved course keeps progress. The handler does not compare versions itself.
  7. `format` is optional: when it is missing, `parseCurriculum` sniffs the format from the text and the filename.
- **Data:** reads `courses` for the slug lookup; on a real import, upserts the whole course graph through `importCurriculum`.
- **API and events:** `POST /api/curriculum/import`. No events.
- **UI:** the import panel on the new-course page; folder 51 covers the wizard around it.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/import/route.ts` (76 lines); shim `apps/web/app/api/curriculum/import/route.ts`; `packages/core/curriculum` `parseCurriculum`, `lhcfStats`, `LHCF_MAX_SOURCE_CHARS`; `packages/db` `importCurriculum`.
- **Dependencies:** DISC-1045, CCI-101 (folder 51), CUH-108.
- **Acceptance:**
  - [ ] Invalid text is a 200 with `ok: false`, not a 4xx.
  - [ ] A dry run writes nothing.
  - [ ] A second import of the same slug updates rather than duplicates.
- **Test plan:** handler test for a Markdown import, a broken import and a dry run.
- **Sources:** `curriculum/import/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** Arabic course text is parsed and stored as UTF-8; the format sniffing does not depend on direction.

### CUH-114 The exam date, the countdown plan and the mock paper

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1040.
- **What it does:** `/api/curriculum/exam` holds one exam date, derives a countdown study plan from skill mastery, builds a mock exam paper from the learner's cards, and grades a mock attempt into mastery and Elo.
- **Rules and edge cases:**
  1. The GET takes the newest exam row by date and returns `{ exam, plan }`; with no exam row both are null and the status is still 200.
  2. The POST body is a single object with an `action` of `set`, `plan`, `mock` or `submit`, validated by a zod enum with the message "action must be set|plan|mock|submit".
  3. `set` needs `title` (non-blank after trim) and `date`; missing either is 400 `title and date required`. It inserts one `examDates` row with the optional `courseId` and answers with the new exam plus its plan.
  4. `plan` re-reads the newest exam and answers 404 with a message telling the caller to run `action:set` first.
  5. The plan is `examCountdownPlan(exam.date, skills)` over every skill with its `pKnown` (default 0.1) and `attempts` (default 0). The weakest-first ordering and the cram warning are the engine's; the handler only supplies the rows.
  6. `mock` reads up to 120 cards that are not suspended and are due within the next year, then calls `buildMockExam` with `minutes` defaulting to 30 and `formatMatch` defaulting to true. The paper is returned as `{ ok, exam }` and nothing is stored.
  7. `mock` ignores deck scope and course scope entirely: the pool is the whole library. `[unverified]` whether the page narrows it afterwards.
  8. `submit` needs at least one result and answers 400 `results required` otherwise. Each result is `{ cardId, outcome?, grade?, confidence? }` with `outcome` from 0 to 1 or a grade of 1 to 4.
  9. The outcome is `outcome`, or `outcomeFrom(grade, confidence ?? 1)` when only a grade is given, or 0 when neither is. A result with no outcome and no grade counts as a miss.
  10. Mastery writes run inside one transaction through `applySkillResponse` per card, which is the canonical BKT and Elo path. The handler computes no grading math. Cards with no skill get `pKnownAfter: 0` in the response and no mastery write.
  11. Card rows are fetched before the transaction, one query per distinct card id, because the transaction is synchronous and the reads are not.
  12. The final `return` after the four branches is unreachable given the enum, and is kept as a defensive 400.
- **Data:** inserts `examDates`; reads `skills`, `mastery`, `cards`; writes `mastery` through `applySkillResponse`.
- **API and events:** `GET /api/curriculum/exam`, `POST /api/curriculum/exam`. No events.
- **UI:** the exam target panel and the mock exam screen on the curriculum page; the mock also runs from the exam-sim page, which uses the simulator route instead.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/exam/route.ts` (154 lines); shim `apps/web/app/api/curriculum/exam/route.ts`; `packages/core` `buildMockExam`, `examCountdownPlan`, `outcomeFrom`; `packages/db` `applySkillResponse`, `withTransaction`.
- **Dependencies:** DISC-1040, rule 7 canonical mastery path, EXS-101 (the other mock exam).
- **Acceptance:**
  - [ ] `plan` before any exam is a 404 with the hint.
  - [ ] A result with only a grade is converted through `outcomeFrom`.
  - [ ] Mastery writes happen in one transaction.
- **Test plan:** handler test for the four actions, including an empty `results` array and a card with no skill.
- **Sources:** `curriculum/exam/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** `title` and `date` are stored as given; the date is not localized here.

### CUH-115 The course glossary

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1042.
- **What it does:** `GET /api/curriculum/glossary?courseId=` lists every key term from the course's lessons, alphabetical, each with its lesson and, when a card in the course deck mentions the term, that card.
- **Rules and edge cases:**
  1. `courseId` is read through `queryId`; a missing or non-numeric value is 400 `{ ok: false, error: 'courseId required' }`.
  2. An unknown course is 404 `{ ok: false, error: 'course not found' }`. Both failures carry `ok: false`, unlike the 404s elsewhere in this family.
  3. Terms come from `lessons.content.keyTerms` for every lesson whose unit belongs to the course. A lesson with no `keyTerms` contributes nothing.
  4. The list is sorted with `localeCompare` on the term, so the order follows the runtime locale rather than a fixed byte order.
  5. Card links are only looked for when the course has a `deckId` and there is at least one term. Up to 500 cards of that deck are read and each term is matched against the lowercased JSON of a card's content, first hit wins.
  6. The match is a plain substring test, so a short term can link to a card that mentions it only inside another word. `[unverified]` how often that happens in practice; no test covers it.
  7. Each entry is `{ term, definition, lessonId, lessonTitle, cardId }`, with `cardId` null when nothing matched.
- **Data:** reads `courses`, `lessons`, `units`, `cards`; no writes.
- **API and events:** `GET /api/curriculum/glossary`. No events.
- **UI:** the glossary panel on the course page.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/glossary/route.ts` (74 lines); shim `apps/web/app/api/curriculum/glossary/route.ts`; `@/lib/query-params` `queryId`; `packages/db` schema tables.
- **Dependencies:** DISC-1042, LMS-301, folder 18 (course language).
- **Acceptance:**
  - [ ] A missing `courseId` is a 400 with `ok: false`.
  - [ ] Terms with no card match come back with `cardId: null`.
- **Test plan:** handler test with two lessons sharing a term and a deck card that mentions one.
- **Sources:** `curriculum/glossary/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** sorting uses the runtime locale, so Arabic terms sort by Arabic collation when the server locale is Arabic; the handler sets no locale itself.

### CUH-116 Concept prerequisite edges

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1043.
- **What it does:** `/api/curriculum/graph/dependencies` lists, adds and removes prerequisite edges between concept names, refusing an edge that would create a cycle.
- **Rules and edge cases:**
  1. The GET takes an optional `concept` query value and returns `{ ok: true, dependencies }`; without it every edge is returned. `[unverified]` whether the repo filters on either endpoint of the edge or on one side only.
  2. The POST body is `{ sourceConcept, targetConcept, strength }`: both names trimmed to 1 to 200 characters, `strength` from 0 to 1 defaulting to 1.0.
  3. A cycle is refused with 400 `{ ok: false, error }` carrying the repo's message. The cycle check runs in the same transaction as the insert, so a rejected edge leaves nothing behind.
  4. Any other error is re-thrown and reaches the shared error mapper, so it becomes a 500 rather than a quiet 400.
  5. The DELETE needs a numeric `id`; a missing or non-numeric value is 400 `{ ok: false, error: 'Valid id required' }`. The response is `{ ok: deleted }`, so removing an edge that does not exist is a 200 with `ok: false`.
  6. This route stores edges by concept name, while the GKT route stores its DAG by node id. The two graphs are separate stores and the handler does not reconcile them.
- **Data:** reads and writes the concept dependency table through `listConceptDependencies`, `addConceptDependency`, `removeConceptDependency`.
- **API and events:** `GET`, `POST` and `DELETE /api/curriculum/graph/dependencies`. No events.
- **UI:** the DAG builder in the curriculum studios.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/graph/dependencies/route.ts` (58 lines); shim `apps/web/app/api/curriculum/graph/dependencies/route.ts`; `packages/db` `ConceptCycleError` and the three repos.
- **Dependencies:** DISC-1043, CUH-117, PLAT-1545 (the other graph store).
- **Acceptance:**
  - [ ] A cycle is a 400 and writes nothing.
  - [ ] Deleting a missing edge is a 200 with `ok: false`.
- **Test plan:** handler test adding an edge, then the reverse edge, then deleting by id.
- **Sources:** `curriculum/graph/dependencies/route.ts` (read in full).
- **Baseline:** `[x]` all three verbs ship.
- **Arabic and RTL:** concept names are free text and compared as exact strings; Arabic names work as long as the two sides use the same spelling.

### CUH-117 The remedial prerequisite verdict

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1044.
- **What it does:** `/api/curriculum/graph/remedial` decides whether a concept should pause for remedial work on its prerequisites. The GET answers from real skill mastery; the POST takes the caller's own node list.
- **Rules and edge cases:**
  1. The GET needs `conceptId` and answers 400 `{ ok: false, error: 'conceptId parameter required' }` without it.
  2. Direct prerequisites are the source concepts of every edge whose target is this concept. With none, the answer is 200 with `result: null`, an empty `prereqs` and the message that no prerequisites are registered.
  3. Mastery is matched by skill name, not by id: a skill whose name equals the prerequisite concept name supplies `pKnown` and `attempts`. A prerequisite with no matching skill, or a skill with no mastery row, has `masteryPct: null`.
  4. When no prerequisite has mastery data the answer is 200 with `result: null`, the full `prereqs` list and the message that verdicts need practice data. The header states the reason: a stubbed 50 percent would flag everything as blocked, so the route reports the gap instead of inventing a verdict.
  5. Otherwise the nodes are built from the prerequisites that do have data and `evaluateRemedialPause` runs with a fixed threshold of 0.7 on this path. `lapses` is passed as 0 for every node, so the GET verdict never sees lapse counts.
  6. The POST body is `{ conceptId, nodes?, threshold? }` with `threshold` from 0 to 1 defaulting to 0.7 and each node `{ id, title, mastery, lapses }`. Without `nodes` the route builds a single node for the concept itself at mastery 0.5, which makes the POST answer a placeholder rather than a measurement.
  7. Both paths read the same edge list and pass it to the engine, so a concept's verdict depends on the whole edge set even when only its direct prerequisites are scored.
- **Data:** reads the concept dependency table, `skills` and `mastery`; no writes.
- **API and events:** `GET` and `POST /api/curriculum/graph/remedial`. No events.
- **UI:** the prerequisite check panel; folder 16 covers the panel.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/graph/remedial/route.ts` (114 lines); shim `apps/web/app/api/curriculum/graph/remedial/route.ts`; `packages/core/knowledge-graph` `evaluateRemedialPause`, `ConceptNode`; `packages/db` `listConceptDependencies`, `mastery`, `skills`.
- **Dependencies:** DISC-1044, CUH-116, PLAT-1545.
- **Acceptance:**
  - [ ] A concept with no edges answers `result: null` and a message, not a verdict.
  - [ ] A prerequisite with no mastery data is reported as null rather than scored.
- **Test plan:** handler test for the three states: no edges, edges with no data, edges with data.
- **Sources:** `curriculum/graph/remedial/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** concept and skill names are matched as exact strings, so an Arabic concept matches only an identically spelled skill.

### CUH-118 The skill tree, the radar and the next-skill list

- **Parent / sub-features:** CUH-101. Children: none. Contract: DISC-1049.
- **What it does:** `GET /api/curriculum/skills` returns every skill with its mastery, its unlock state and its edges, plus the weakness radar and a ranked list of skills to learn next.
- **Rules and edge cases:**
  1. Four tables are read in full: `skills`, `skillEdges`, `mastery` and then `cards` and `revlog` for the radar. The db module is imported dynamically inside the handler, which is the only route in this family that does so.
  2. Every skill is returned, whether or not it has mastery. A skill with no row defaults to `pKnown` 0.1, `attempts` 0, `correct` 0 and `elo` 1000, so an untouched skill and a skill at exactly those values look the same.
  3. `unlocked` comes from `unlockedSkills(skills, edges, masteryInputs)`, which is the same DAG rule the GKT route uses for its graph. A skill's `prerequisites` and `dependants` are listed from the edge rows.
  4. `masteryLevel(pKnown, attempts)` supplies `masteryLevel` and `masteryLabel` per skill.
  5. The leech list is up to 10 cards with at least 8 lapses, ordered by nothing in the query, so which 10 come back depends on the table scan. `[unverified]` the order the database returns.
  6. The overconfident count is one aggregate: distinct cards reviewed with `confidence = 1` and `rating = 1` in the last four weeks, excluding reviews that were undone through `revlog_undos`.
  7. The radar is `weaknessRadar({ skills, leeches, overconfidentCards })`; the recommendation list is `recommendNextSkills(skills, edges, masteryInputs)`, described in the header as unlocked, unmastered and most-downstream first.
  8. The response is `{ skills, edges, radar, recommendations }`, with `edges` returned raw. There is no course or track scope.
- **Data:** reads `skills`, `skillEdges`, `mastery`, `cards`, `revlog` and `revlog_undos`; no writes.
- **API and events:** `GET /api/curriculum/skills`. No events.
- **UI:** the skill tree and the weakness radar on the curriculum page; folder 46 covers the radar studio.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/skills/route.ts` (88 lines); shim `apps/web/app/api/curriculum/skills/route.ts`; `packages/core` `unlockedSkills`, `masteryLevel`, `weaknessRadar`, `recommendNextSkills`, `cardPreviewText`.
- **Dependencies:** DISC-1049, CUH-119, folder 46 (weakness radar), rule 7 read-only.
- **Acceptance:**
  - [ ] A skill with no mastery row appears with the default values.
  - [ ] An undone review is excluded from the overconfident count.
- **Test plan:** handler test with three skills, one edge and one confident miss.
- **Sources:** `curriculum/skills/route.ts` (read in full).
- **Baseline:** `[x]` ships.
- **Arabic and RTL:** skill names and descriptions travel as stored; no direction work.

### CUH-119 Weakness radar v2 and leech decomposition

- **Parent / sub-features:** CUH-118. Children: none. Contract: DISC-1050.
- **What it does:** `/api/curriculum/skills/weakness-v2` reports confusion pairs, a per-deck retention forecast and ready-made atomic splits for the worst leeches. The POST writes the chosen split as new cards and suspends the original.
- **Rules and edge cases:**
  1. The GET reads all decks, every card that is not suspended, and the newest 1500 revlog rows by id. The review window is a row count, not a date range, so a heavy reviewer covers fewer days.
  2. The revlog query renames columns on the way out: `rating` becomes `grade` and `reviewedAt` becomes `createdAt`, which is the shape the confusion detector expects.
  3. Confusion pairs are detected with a minimum of 2 co-occurrences inside a 5-minute window, so a pair needs repeated failure close in time before it is reported.
  4. Topic forecasts are per deck, from each card's `stability`, `due` and `lastReview`. Decks with no cards produce no forecast row.
  5. Leeches are cards with at least 5 lapses; the ten worst are decomposed with `decomposeLeechCard`. `leechCount` reports every card at 5 or more lapses, not just the ten.
  6. The front and back for a decomposition come from `extractCardQandA`, which reads `content[type]` first and falls back to the flat `content`, and handles `basic`, `cloze`, `mcq`, `typein` and `exercise`. Any other type falls back to the card preview with an empty back.
  7. The POST accepts exactly one action, `apply_decomposition`, with `candidates` a non-empty array of `{ front, back, format }` where `format` is `basic` or `cloze` and defaults to `basic`.
  8. The target deck is, in order: the body's `deckId`, the original card's deck, the first deck in the table, or a newly created deck named `Decomposed Cards` when the library has none.
  9. All new cards and the suspension run in one transaction. A cloze card is stored as `{ cloze: { text, answers: [back], mode: 'basic' } }` and a basic card as `{ basic: { front, back } }`, both due immediately.
  10. Suspending the original needs `originalCardId`; without it the response reports `originalSuspended: false` and the leech keeps its lapses.
  11. The response is `{ ok, createdCount, originalSuspended }`. It does not return the new card ids, so a caller cannot link to the cards it just made.
- **Data:** reads `decks`, `cards`, `revlog`; writes new `cards` rows and one `cards.suspended` flag inside `withTransaction`.
- **API and events:** `GET` and `POST /api/curriculum/skills/weakness-v2`. No events.
- **UI:** the weakness radar studio; folder 46 covers the page.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts` (213 lines); shim `apps/web/app/api/curriculum/skills/weakness-v2/route.ts`; `packages/core` `detectConfusionPairs`, `calculateTopicRetentionForecast`, `decomposeLeechCard`, `cardPreviewText`; `packages/db` `withTransaction`.
- **Dependencies:** DISC-1050, CUH-118, folder 46, rule 6 (multi-row writes transactional).
- **Acceptance:**
  - [ ] The applied split creates one card per candidate in one transaction.
  - [ ] The original card is suspended only when its id is sent.
  - [ ] A library with no decks gets a `Decomposed Cards` deck.
- **Test plan:** handler test for the split write, the deck fallback chain and the leech counts.
- **Sources:** `curriculum/skills/weakness-v2/route.ts` (read in full).
- **Baseline:** `[x]` both verbs ship.
- **Arabic and RTL:** candidate text is stored exactly as sent; the cloze `answers` array keeps Arabic strings unchanged.
