# Platform Spec Entries - Core Second Pass B

**Status:** reachable - `packages/core/src/context-variability/attribute.ts` exists and the import graph reaches it; `packages/core/tests/pedagogy.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 168, file 2 of 3: context attribution, course frontier, the curriculum engine, and two cognitive engines. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1827 Context attribute contract

What it does: Attaches a context (place, noise, time of day) to every review. Uses CTX_DEFAULTS, UNLOGGED, bucketOfHour, localHour, localWeekday and the CtxReview/CtxSession/ReviewContext types from the cues module.

Repo placement: `packages/core/src/context-variability/attribute.ts` (67 lines).

Rules:

- Every review gets a context triple: place, noise, time-of-day bucket.
- Unlogged context degrades to the UNLOGGED sentinel, never guessed.

Acceptance:

- [x] Per-review context attachment with unlogged sentinel

Baseline: Implemented. Context attribute shipped.

Dependencies: context-variability cues; review pipeline (the attachment point).

Notes: UNLOGGED keeps missing context visible in the stats instead of silently averaging it away.

### PLAT-1828 Course frontier contract

What it does: What can be studied now, what is soft-locked and why, and which skills unlock the most remaining work. Locking is the course rule from curriculum/progress.ts (soft lock, direct prerequisites, unlockProbability >= threshold), called as-is. Nothing here hard-blocks a lesson.

Repo placement: `packages/core/src/course-path/frontier.ts` (140 lines).

Rules:

- Locking logic is reused from curriculum/progress, not reimplemented.
- Soft locks only: nothing hard-blocks a lesson.
- Unlock impact is ranked by remaining work unlocked.

Acceptance:

- [x] Frontier computation over the shared course rule
- [x] Soft-lock-only guarantee

Baseline: Implemented. Course frontier shipped.

Dependencies: curriculum progress (PREREQ_MASTERY_THRESHOLD, unlockProbability); BKT core.

Notes: One locking rule, one caller: the frontier cannot drift from the course page's own gating.

### PLAT-1829 Curriculum engine contract

What it does: The curriculum engine: backward-design course generation and parsing, prerequisite-DAG gating on BKT mastery, exam countdown planning, mock exam construction, and the Ramirez and Beilock expressive-writing intervention (citation recorded descriptively). Pure logic plus zod validation, built on bktUpdate, unlockProbability, dateKeyOf and masteryLevelFor.

Repo placement: `packages/core/src/curriculum/pedagogy.ts` (652 lines).

Rules:

- Pure logic plus zod; no I/O.
- Gating is BKT-mastery over the prerequisite DAG.
- Exam planning counts down from the exam date.

Acceptance:

- [x] Backward-design generation with BKT gating
- [x] Exam countdown and mock construction

Baseline: Implemented. Curriculum engine shipped.

Dependencies: BKT core; streaks (dateKeyOf); types (masteryLevelFor).

Notes: The biggest curriculum module; the route vein exposes it over HTTP.

### PLAT-1830 Self explanation engine contract

What it does: Generative Self-Explanation and Schema Inversion Engine. The header grounds it in recorded citations (descriptive): Chi et al. 1989 (principle-based justifications versus superficial paraphrases; goal-operator links and coherence-building inferences) and Aleven and Koedinger 2002 (Cognitive Tutor self-explanation).

Repo placement: `packages/core/src/explanation/self-explanation-engine.ts` (492 lines).

Rules:

- Engine grades principle-based explanation against paraphrase, per its recorded framing.

Acceptance:

- [x] Self-explanation engine with recorded grounding

Baseline: Implemented. Self explanation engine shipped.

Dependencies: PLAT-1788 SelfExplanationStudio (the display); self-explanation page DISC-1318.

Notes: Engine-side entry pairing the studio entries already specced.

### PLAT-1831 Implementation intentions engine contract

What it does: Implementation Intentions and Habit Formation Cognitive Engine. The header records three research traditions (descriptive), starting with Gollwitzer 1999 implementation intentions - "if situation X arises, then I will perform response Y" - delegating control to an explicit situational trigger so goal-directed behavior becomes immediate and automatic, with Gollwitzer and Sheeran 2006 meta-analysis noted.

Repo placement: `packages/core/src/implementation-intentions/ii-engine.ts` (381 lines).

Rules:

- If-then plan structure: situational trigger plus response.
- Three recorded research traditions frame the engine.

Acceptance:

- [x] If-then engine with recorded grounding

Baseline: Implemented. Implementation intentions engine shipped.

Dependencies: implementation-intentions studio and route entries (display and HTTP side).

Cross-references: Duplicate of DISC-945 (canonical) for the same engine; DISC-658 covers the test file.

Notes: The engine turns a goal into a trigger-response pair; reminders and nudges consume the pairs.

---

_Batch 168, file 2 of 3. Entries PLAT-1827 through PLAT-1831. Sources: packages/core/src heads (context-variability/attribute.ts, course-path/frontier.ts, curriculum/pedagogy.ts, explanation/self-explanation-engine.ts, implementation-intentions/ii-engine.ts), 2026-11-29._
