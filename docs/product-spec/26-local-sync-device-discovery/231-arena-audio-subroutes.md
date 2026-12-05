# Device sync: arena and audio sub-routes (run detail, nemesis, progress, commute, spoken grade)

**Status:** reachable - `apps/web/src/server/handlers/arena/history/[id]/route.ts` exists and the import graph reaches it; `apps/web/tests/audio-routes-principal.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{arena/history/[id],arena/nemesis,arena/progress,audio/circadian/commute,audio/grade}/route.ts` (read this session).

### DISC-1026 Arena run detail route contract

- **What it does:** arena/history/[id]/route.ts (105 lines) returns one run from the record book with its round-by-round grade log.
- **Repo placement:** `apps/web/src/server/handlers/arena/history/[id]/route.ts`.
- **Rules:**
  - The run row links to its server-issued session via referenceId (`arena:<runId>`); the session's persisted gradeLog is the normalized log the settlement actually accepted, never client-supplied fields; card fronts resolve best-effort with placeholders for deleted cards.
- **Acceptance:**
  - [ ] The detail view shows only the accepted log.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/arena/history/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` arena and session repos.
- **Notes:** Server-issued sessions keep the log honest.

### DISC-1027 Arena nemesis route contract

- **What it does:** arena/nemesis/route.ts (71 lines) ranks the cards the arena keeps catching the learner on.
- **Repo placement:** `apps/web/src/server/handlers/arena/nemesis/route.ts`.
- **Rules:**
  - Per-card performance derives from accepted grade logs of settled runs via core `analyzeCardPerformance`: top nemeses, redeemed cards (hurt before, live streak now), and a mastery-tier breakdown; practice insight only: it never feeds the SRS scheduler and never moves the economy, because grades are client-controlled honor-system data.
- **Acceptance:**
  - [ ] Nemesis data never reaches the scheduler.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/arena/nemesis/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` analysis; `@learning-hub/db`.
- **Notes:** The honor-system boundary is the load-bearing rule.

### DISC-1028 Arena progress route contract

- **What it does:** arena/progress/route.ts (33 lines) returns the local practice rank plus an activity heatmap.
- **Repo placement:** `apps/web/src/server/handlers/arena/progress/route.ts`.
- **Rules:**
  - Days param 7-180, default 84; the rank derives from append-only arena_runs rows with per-day counts for the heatmap; personal only, never compared against anyone, read-only.
- **Acceptance:**
  - [ ] Days clamp to 7-180.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/arena/progress/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` arena repos; core rank math.
- **Notes:** Local rank, not a leaderboard.

### DISC-1029 Circadian commute route contract

- **What it does:** audio/circadian/commute/route.ts (116 lines) is hands-free audio spaced repetition for commutes and walking.
- **Repo placement:** `apps/web/src/server/handlers/audio/circadian/commute/route.ts`.
- **Rules:**
  - GET returns due cards as spoken cues, each cue's silent recall pause scaling with the card's own FSRS stability via `calculateAudioRecallPauseMs`; POST grades every hands-free input through the one grading path (`executeReview`, so FSRS, XP, and mastery are never touched by hand), records the session with the count actually graded, and mints a TMR cue per graded card for tonight's sleep replay.
- **Acceptance:**
  - [ ] Recall pauses scale with FSRS stability.
  - [ ] All grading goes through executeReview.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/audio/circadian/commute/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` audio and review paths.
- **Notes:** Audio digestion family kin to DISC-960's cohort.

### DISC-1030 Spoken grade route contract

- **What it does:** audio/grade/route.ts (22 lines) evaluates a spoken answer with phonetic and fuzzy matching.
- **Repo placement:** `apps/web/src/server/handlers/audio/grade/route.ts`.
- **Rules:**
  - Body takes spoken and expected strings; evaluation delegates to core `evaluateSpokenAnswer`.
- **Acceptance:**
  - [ ] Matching tolerates pronunciation variation.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/audio/grade/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/audio`.
- **Notes:** Pairs with the commute cue flow in DISC-1029.
