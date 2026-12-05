# Platform: core scheduling engines (FSRS bridge, optimizer, BKT, Elo, XP)

**Status:** reachable - `packages/core/src/bkt.ts` exists and the import graph reaches it; `packages/core/tests/bkt.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{fsrs.ts,fsrs-optimizer.ts,bkt.ts,elo.ts,xp.ts}` (read this session).

### PLAT-1585 FSRS scheduling bridge contract

- **What it does:** `packages/core/src/fsrs.ts` (363 lines) is the canonical pure layer between cards DB rows and ts-fsrs v6's DefaultScheduler.
- **Repo placement:** `packages/core/src/fsrs.ts`.
- **Rules:**
  - No db import: functions are pure, and route handlers plus the MCP/CLI adapters apply returned values to the database themselves; verified ts-fsrs v6 facts are recorded in the header (verified 2026-11-04 against installed 6.0.0): legacy reviewCard is removed, `sched.review` returns card plus revlog without mutating the input, and revlog.state is the state before the review.
- **Acceptance:**
  - [ ] The module imports no db.
  - [ ] Review calls never mutate inputs.
- **Baseline:** [x] Implemented: `packages/core/src/fsrs.ts` shipped.
- **Dependencies:** ts-fsrs v6.
- **Notes:** The one scheduling bridge every surface shares.

### PLAT-1586 FSRS optimizer contract

- **What it does:** `packages/core/src/fsrs-optimizer.ts` (487 lines) is pure runtime-neutral FSRS-6 parameter evaluation, personalization (MAP plus bounded Adam optimization), weight parsing, and Reschedule history replay.
- **Repo placement:** `packages/core/src/fsrs-optimizer.ts`.
- **Rules:**
  - Zero I/O, zero Node builtins, so it runs identically in Node and the Tauri webview worker; the header records the scientific grounding (Jarrett Ye 2022-2025, the 21-parameter DSR model, log-loss plus 10-bin calibration RMSE) as the repo's framework notes, recorded descriptively; L2 shrinkage toward the default weights acts as a Gaussian MAP prior so sparse rating buckets never overfit.
- **Acceptance:**
  - [ ] Personalization shrinks toward defaults.
  - [ ] No I/O anywhere in the module.
- **Baseline:** [x] Implemented: `packages/core/src/fsrs-optimizer.ts` shipped.
- **Dependencies:** None beyond the runtime.
- **Cross-references:** DISC-644 pins the test file.
- **Notes:** Serves the optimize handler in DISC-960's cohort.

### PLAT-1587 BKT mastery contract

- **What it does:** `packages/core/src/bkt.ts` (37 lines) is Bayesian Knowledge Tracing (4-parameter HMM) for skill mastery.
- **Repo placement:** `packages/core/src/bkt.ts`.
- **Rules:**
  - Verified formulas are recorded in the header; the mastery gate is P(known) at least 0.95 via MASTERY_THRESHOLD; the standard parameter set is pInit 0.1, pTransit 0.15, pGuess 0.2, pSlip 0.1 (Corbett and Anderson-style defaults, recorded descriptively).
- **Acceptance:**
  - [ ] The 0.95 gate holds.
  - [ ] Defaults match the recorded set.
- **Baseline:** [x] Implemented: `packages/core/src/bkt.ts` shipped.
- **Dependencies:** `./types`.
- **Notes:** Feeds curriculum gating and skill trees.

### PLAT-1588 Elo rating contract

- **What it does:** `packages/core/src/elo.ts` (53 lines) is Elo rating for learners and items, per the header's chess.com puzzle-rating pattern note (recorded descriptively).
- **Repo placement:** `packages/core/src/elo.ts`.
- **Rules:**
  - Verified formulas: expected E = 1/(1+10^((D-R)/400)); R += K(outcome-E); K decays with attempts for stability; used by review grading, the skill ladder, and curriculum gating; clamping comes from `./math`.
- **Acceptance:**
  - [ ] K decays as attempts grow.
- **Baseline:** [x] Implemented: `packages/core/src/elo.ts` shipped.
- **Dependencies:** `./math`.
- **Notes:** Dual-sided: learners and items both rate.

### PLAT-1589 XP system contract

- **What it does:** `packages/core/src/xp.ts` (48 lines) is the XP system: RuneScape-style exponential curves with skill milestones.
- **Repo placement:** `packages/core/src/xp.ts`.
- **Rules:**
  - Levels encode skill milestones, not raw time (the header's overjustification-safe design note, recorded descriptively); the curve is exponential with level 1 at 0 XP and roughly 13M at level 99.
- **Acceptance:**
  - [ ] The curve follows the recorded formula.
- **Baseline:** [x] Implemented: `packages/core/src/xp.ts` shipped.
- **Dependencies:** None.
- **Notes:** XP awards flow through the review pipeline and lesson completion.
