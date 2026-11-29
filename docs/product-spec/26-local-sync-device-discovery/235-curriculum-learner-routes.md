# Device sync: curriculum learner routes (lesson player, practice, prompt, skills, weakness v2)

Grounded in `apps/web/src/server/handlers/curriculum/{lessons/[id],practice,prompt,skills,skills/weakness-v2}/route.ts` (read this session).

### DISC-1046 Lesson player route contract

- **What it does:** curriculum/lessons/[id]/route.ts (60 lines) is the lesson player.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/lessons/[id]/route.ts`.
- **Rules:**
  - GET returns theory, worked examples, key terms, resources, reflection prompts, the lesson's exercise cards, progress, and prev/next lesson ids; POST actions are start, time, complete, reopen, and complete awards lesson XP exactly once (first completion) via XP_REWARDS.
- **Acceptance:**
  - [ ] Lesson XP awards once, never per repeat.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/lessons/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` lesson repos; `@learning-hub/core` XP rewards.
- **Notes:** Once-only XP is the anti-farming rule.

### DISC-1047 Curriculum practice route contract

- **What it does:** curriculum/practice/route.ts (67 lines) answers one exercise card.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/practice/route.ts`.
- **Rules:**
  - Grades the answer on the server (gradeExercise, never trusted from the UI); unless the grade is pending (free text or code awaiting a score), records it through the one review pipeline (executeReview: FSRS, revlog, XP, streak, BKT/Elo mastery) so lesson practice and deck review are the same memory system; counts the attempt on the card's lesson.
- **Acceptance:**
  - [ ] Server grades, never the client.
  - [ ] Practice flows through executeReview.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/practice/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` grading; `@learning-hub/db` review pipeline.
- **Notes:** The one-pipeline rule matches DISC-1029's commute grading.

### DISC-1048 Curriculum prompt route contract

- **What it does:** curriculum/prompt/route.ts (54 lines) builds the copy-paste prompts that make any AI write a course in LHCF.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/prompt/route.ts`.
- **Rules:**
  - GET takes topic, currentLevel, goal, hoursPerWeek, weeks, language, style, projects flag, and format, returning a prompt for a new course; POST takes courseId plus request and returns a prompt to improve an existing course, embedding its export and instructing the AI to keep every slug stable.
- **Acceptance:**
  - [ ] Improvement prompts embed the current export.
  - [ ] Prompts demand stable slugs.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/prompt/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` prompt builders.
- **Notes:** Manual-mode sibling of the transport in DISC-1022.

### DISC-1049 Curriculum skills route contract

- **What it does:** curriculum/skills/route.ts (88 lines) returns the skill tree with mastery plus DAG unlock states, the weakness radar, and learning-path recommendations.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/skills/route.ts`.
- **Rules:**
  - Mastery levels compute through core `masteryLevel`; recommendations come from `recommendNextSkills`.
- **Acceptance:**
  - [ ] Unlock states derive from the DAG.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/skills/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` mastery and recommendations.
- **Notes:** Feeds the skills surface in PLAT-1503's family.

### DISC-1050 Weakness radar v2 route contract

- **What it does:** curriculum/skills/weakness-v2/route.ts (213 lines) is Weakness Radar v2 with three recorded capabilities: semantic interference and confusion-pair correlation (the header cites Underwood 1957, recorded descriptively), forward topic retrievability decay forecasting (FSRS power model), and one-click leech atomic decomposition (the header's Wozniak rule reference, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`.
- **Rules:**
  - Reads cards, decks, and revlog directly; decomposition writes run inside `withTransaction`.
- **Acceptance:**
  - [ ] Leech decomposition is transactional.
  - [ ] Forecasts use the FSRS power model.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; core weakness math.
- **Notes:** v2 suffix is the shipped name, kept as-is.
