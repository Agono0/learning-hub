# Platform: cognitive sub-routes C and curriculum root (pretesting, invariance, TMR, conceptual change, curriculum)

**Status:** reachable - `apps/web/src/server/handlers/cognitive/pretesting/route.ts` exists and the import graph reaches it; `apps/web/tests/conceptual-change-route.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{cognitive/pretesting,cognitive/structural-invariance,cognitive/tmr,conceptual-change,curriculum}/route.ts` (read this session).

### PLAT-1550 Pretesting route contract

- **What it does:** cognitive/pretesting/route.ts (150 lines) is the pretesting-effect protocol over real card content, per the header's Kornell, Hays and Bjork 2009 citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/pretesting/route.ts`.
- **Rules:**
  - GET selects the learner's youngest and hardest cards, builds deterministic pretest questions from their actual prompts and targets, and scores each against the solid-pretest gate (Little and Bjork 2016, recorded descriptively); an empty deck returns an honest empty candidate list; POST evaluates explicit attempts plus study episodes through the pure engine.
- **Acceptance:**
  - [ ] Questions come from real card content.
  - [ ] Empty decks yield empty candidates.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/pretesting/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` pretesting engine.
- **Notes:** Deterministic question building keeps parity across hosts.

### PLAT-1551 Structural invariance route contract

- **What it does:** cognitive/structural-invariance/route.ts (111 lines) is the structural invariance engine, per the header's Rohrer and Taylor 2007 citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/structural-invariance/route.ts`.
- **Rules:**
  - GET returns the calibrated counter-balanced curriculum demo (interleaved versus blocked schedules, category contrast matrix, discrimination telemetry); POST computes a practice plan (schedule, metrics, contrast matrix, FSRS deck) for the calibrated curriculum, optionally scoring learner attempts into a confusion matrix.
- **Acceptance:**
  - [ ] Plans include the contrast matrix.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/structural-invariance/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` invariance curriculum data.
- **Notes:** Discrimination training kin to PLAT-1547.

### PLAT-1552 Cognitive TMR planner route contract

- **What it does:** cognitive/tmr/route.ts (152 lines) is the sleep memory consolidation and TMR cue planner fed by real FSRS card state, per the header's Rasch and Born citation (the repo's framework note, recorded descriptively).
- **Repo placement:** `apps/web/src/server/handlers/cognitive/tmr/route.ts`.
- **Rules:**
  - GET ranks actual cards by consolidation fragility (low FSRS stability, high difficulty, due soonest), derives deterministic tonal signatures, and returns tonight's default plan (23:00 to 07:00, neutral chronotype) plus candidates; empty decks return an honest empty plan; POST generates a personalized plan from an explicit sleep profile, optionally over the learner's own vulnerable cards.
- **Acceptance:**
  - [ ] Ranking reads real FSRS state.
  - [ ] The default plan is 23:00 to 07:00.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cognitive/tmr/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` TMR planner.
- **Notes:** Planner side of the cue surface in DISC-1031.

### PLAT-1553 Conceptual change route contract

- **What it does:** conceptual-change/route.ts (184 lines) is the runtime-neutral handler for the conceptual change and ontological category shift studio.
- **Repo placement:** `apps/web/src/server/handlers/conceptual-change/route.ts`.
- **Rules:**
  - The header grounds the studio in Chi 1992/2008/2013 (ontological category shift, six process-attribute dimensions), Vosniadou 1994/2002 (framework theory, synthetic mental models), and diSessa 1988/1993 (knowledge in pieces, p-prims) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Diagnosis uses the six process-attribute dimensions.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/conceptual-change/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/conceptual-change`.
- **Notes:** Studio server pattern pinned in PLAT-1375.

### PLAT-1554 Curriculum root route contract

- **What it does:** curriculum/route.ts (123 lines) is `/api/curriculum`: GET the full tree (tracks, courses, units, lessons); POST generates an AI course or creates one manually; PATCH marks a lesson complete and awards lesson XP.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/route.ts`.
- **Rules:**
  - AI generation takes topic or pdfId plus depth through `generateCoursePrompt` and `generatedCourseSchema`; the manual path accepts a full GeneratedCourse body with the same persistence, keeping the non-AI path first-class; completion awards XP through `awardXp`.
- **Acceptance:**
  - [ ] Manual creation persists identically to AI generation.
  - [ ] Lesson completion awards XP.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` curriculum repos; core course prompts.
- **Notes:** Root of the curriculum family; courses route is DISC-957's kin.
