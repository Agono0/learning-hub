# Device sync: core engines A (intrinsic load engine, course index, exercise lint, feedback engine, implementation intentions engine)

Grounded in `packages/core/src/{cognitive-load/intrinsic-load-engine.ts,curriculum/authoring/course-index.ts,curriculum/authoring/exercise-lint.ts,feedback-studio/feedback-engine.ts,implementation-intentions/ii-engine.ts}` (read this session).

### DISC-941 Intrinsic load engine contract

- **What it does:** intrinsic-load-engine.ts (601 lines) is the cognitive load theory and real-time flow state balancer engine.
- **Repo placement:** `packages/core/src/cognitive-load/intrinsic-load-engine.ts`.
- **Rules:**
  - Decomposes tripartite cognitive load (intrinsic as irreducible element interactivity, extraneous as presentation and split-attention friction, germane as schema construction effort) against the Cowan 2001 working memory boundary of 4 plus or minus 1 chunks.
  - Computes the Paas and Van Merrienboer 1993 2D cognitive efficiency E-score from z-scored performance minus z-scored mental effort over root 2, and the challenge-to-skill ratio for the flow channel with Yerkes-Dodson arousal.
  - Transitions scaffolding dynamically from isolated elements to pairwise coupling to systemic synthesis (Pollock, Chandler and Sweller 2002), and bridges load into FSRS-6 stability and difficulty modulation.
  - Adaptive telemetry detects keystroke jitter, response latency ratio, and edit churn bursts for micro-intervention selection.
  - Citations above are the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The engine outputs the load decomposition and E-score for a given scenario.
  - [ ] Load modulation feeds FSRS-6 adjustments through the documented bridge.
- **Baseline:** [x] Implemented: `packages/core/src/cognitive-load/intrinsic-load-engine.ts` shipped.
- **Dependencies:** consumed by the cognitive load studio (PLAT-1445) and HUD (DISC-897).
- **Notes:** Core computes, UI displays (PLAT-1375).

### DISC-942 Course index contract

- **What it does:** course-index.ts (120 lines) is the flat, path-addressed view of a validated LHCF course.
- **Repo placement:** `packages/core/src/curriculum/authoring/course-index.ts`.
- **Rules:**
  - Every authoring check walks this index instead of re-implementing nested loops, so paths in findings, diffs, and refactors always use the same notation as `validateLhcf`.
  - An exercise lives either in a lesson (moduleIndex plus lessonIndex) or in the finalExam, typed as the `ExerciseHome` union; indexed exercises carry their position, path, home, and lesson slug (null for final exam).
- **Acceptance:**
  - [ ] Every exercise in a course appears exactly once in the index with its path.
  - [ ] Path notation matches `validateLhcf` findings.
- **Baseline:** [x] Implemented: `packages/core/src/curriculum/authoring/course-index.ts` shipped.
- **Dependencies:** practice schema; LHCF schema; consumed by exercise lint (DISC-943).
- **Notes:** Single source of path notation for authoring findings.

### DISC-943 Exercise lint contract

- **What it does:** exercise-lint.ts (1004 lines) is the per-format lint of exercise items inside a course.
- **Repo placement:** `packages/core/src/curriculum/authoring/exercise-lint.ts`.
- **Rules:**
  - Flags text patterns that item-writing guides warn about: a longest correct option, all-of-the-above, an answer appearing in the question, absolutes (always, never, only, all, none, every, impossible, must), hedges (sometimes, often, usually, may, can, might, generally), and vague rubric openers.
  - Findings are cues, not verdicts: they do not say an item is bad and cannot see whether an item is clear to a real learner, per the header.
  - Similarity uses `diceSimilarity`; cloze analysis uses `clozeBlanks`; every check walks the course index (DISC-942).
- **Acceptance:**
  - [ ] Known cue patterns produce findings with rule info.
  - [ ] Clean items produce no findings.
- **Baseline:** [x] Implemented: `packages/core/src/curriculum/authoring/exercise-lint.ts` shipped.
- **Dependencies:** course index (DISC-942); linter similarity; practice grading helpers.
- **Notes:** Backs the review shown in the authoring studio (DISC-932).

### DISC-944 Feedback engine contract

- **What it does:** feedback-engine.ts (678 lines) is the feedback literacy and formative assessment cognitive engine.
- **Repo placement:** `packages/core/src/feedback-studio/feedback-engine.ts`.
- **Rules:**
  - Implements Hattie and Timperley 2007 (three feedback questions; four levels: task, process, self-regulation, self, with the self level least effective), Kluger and DeNisi 1996 (feedback intervention theory: mean effect about 0.41, over one third of interventions reduced performance when attention moved to the self), and Shute 2008 (formative feedback guidelines) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Statements classify into the four feedback levels.
  - [ ] The Shute audit produces its guideline findings.
- **Baseline:** [x] Implemented: `packages/core/src/feedback-studio/feedback-engine.ts` shipped.
- **Dependencies:** consumed by the feedback studio (PLAT-1416) and HUD (DISC-893).
- **Notes:** Framework citations are descriptive provenance.

### DISC-945 Implementation intentions engine contract

- **What it does:** ii-engine.ts (381 lines) is the implementation intentions and habit formation cognitive engine.
- **Repo placement:** `packages/core/src/implementation-intentions/ii-engine.ts`.
- **Rules:**
  - Implements Gollwitzer 1999 if-then plans (delegating control to a situational trigger; Gollwitzer and Sheeran 2006 meta-analytic effect about 0.65), Lally et al. 2009 asymptotic automaticity growth (median 66 days to 95%, range 18-254; missing one opportunity did not materially disrupt formation), and Oettingen and Gollwitzer 2010 mental contrasting (MCII) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Plan quality evaluates against the engine's criteria.
  - [ ] Automaticity projection follows the asymptotic model.
- **Baseline:** [x] Implemented: `packages/core/src/implementation-intentions/ii-engine.ts` shipped.
- **Dependencies:** consumed by the implementation intentions studio (PLAT-1407).
- **Cross-references:** PLAT-1831 is a duplicate entry for the same engine (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-658 pins the test file.
- **Notes:** Numbers quoted from the engine's own header notes.
