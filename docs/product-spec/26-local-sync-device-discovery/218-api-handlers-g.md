# Device sync: API handlers G (embodied learning, epistemic, exam prep, export, feedback studio)

**Status:** reachable - `apps/web/src/server/handlers/embodied-learning/route.ts` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{embodied-learning/route.ts,epistemic/route.ts,exam-prep/route.ts,export/route.ts,feedback-studio/route.ts}` (read this session).

### DISC-961 Embodied learning route contract

- **What it does:** embodied-learning/route.ts (71 lines) is `/api/embodied-learning`, a runtime-neutral Request-to-Response handler.
- **Repo placement:** `apps/web/src/server/handlers/embodied-learning/route.ts`.
- **Rules:**
  - Runs both on Node (via the app/api shim) and inside the native apps' webview worker (via the hub registry): no static node imports (lint-enforced), every body zod-validated via readJson, logic kept in `@learning-hub/core`, per the header.
  - Actions cover `analyzeMismatch`, `evaluateGesturePlan`, with `EnactmentSessionSchema`, `ExplanationSampleSchema`, `FadingLadderSchema`, and `GestureSpecSchema` boundaries.
- **Acceptance:**
  - [ ] The same handler serves the web shim and the native worker.
  - [ ] Every body validates before evaluation.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/embodied-learning/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/embodied-learning`.
- **Notes:** Server side of the studio in PLAT-1439.

### DISC-962 Epistemic route contract

- **What it does:** epistemic/route.ts (120 lines) is the runtime-neutral handler for the epistemic network analysis studio: GET retrieves the active discourse model and standard codes; POST recomputes the ENA model from utterances, detects gaps, or bridges to curriculum.
- **Repo placement:** `apps/web/src/server/handlers/epistemic/route.ts`.
- **Rules:**
  - Zod boundaries: `EpistemicCodeSchema` and `DiscourseUtteranceSchema`.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Utterances validate before the ENA recompute.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/epistemic/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` epistemic engine.
- **Notes:** Server side of the studio in PLAT-1412.

### DISC-963 Exam prep route contract

- **What it does:** exam-prep/route.ts (56 lines) is `/api/exam-prep`: a day-by-day review schedule toward an exam date from the same FSRS model as the readiness route.
- **Repo placement:** `apps/web/src/server/handlers/exam-prep/route.ts`.
- **Rules:**
  - Read-only: it does not schedule, review, or change any card; every response carries `plan.assumptions` stating the figures are model estimates, the schedule is a greedy heuristic, and following it means doing real reviews, per the header.
  - Query: examId or a date plus title; optional target (0.85), perDay (30), minGain (0.01), maxReviewsPerCard (3), rest (UTC weekday numbers, 0 = Sunday), deckIds.
  - Compute runs through `runExamPrep` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Every response includes the assumptions block.
  - [ ] No card rows change from this route.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/exam-prep/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` exam prep runner.
- **Notes:** Client side is DISC-911..912.

### DISC-964 Export route contract

- **What it does:** export/route.ts (73 lines) is `/api/export`: download a deck for import elsewhere.
- **Repo placement:** `apps/web/src/server/handlers/export/route.ts`.
- **Rules:**
  - Query: positive-integer deckId and format txt or json (default txt); txt is Anki-importable tab-separated text with cloze syntax restored via `formatAnkiTxt`, json is full-fidelity deck JSON via `exportDeckToJSON`, both from core.
  - Both formats respond with Content-Disposition attachment so browsers download the file.
- **Acceptance:**
  - [ ] The txt format round-trips into Anki with cloze syntax intact.
  - [ ] Responses carry the attachment disposition.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/export/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; core export formatters.
- **Notes:** Import-side anki handling is the DISC-837..838 series.

### DISC-965 Feedback studio route contract

- **What it does:** feedback-studio/route.ts (94 lines) is the runtime-neutral handler for the feedback literacy studio.
- **Repo placement:** `apps/web/src/server/handlers/feedback-studio/route.ts`.
- **Rules:**
  - GET returns canonical scenarios, Shute guidelines, and the classifier cue-lexicon summary for the studio UI.
  - POST actions: `classify` (level, confidence, FIT risks, plus FL metrics), `grade_response` (three-level formative feedback: task, process, self-regulation), `generate_deck` (FSRS-6 cards from the scenario bank), `audit` (Shute 2008 guideline audit).
- **Acceptance:**
  - [ ] Each action validates and returns its core-computed result (DISC-944 engine).
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/feedback-studio/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/feedback-studio` (DISC-944).
- **Notes:** Client side is the studio in PLAT-1416.
