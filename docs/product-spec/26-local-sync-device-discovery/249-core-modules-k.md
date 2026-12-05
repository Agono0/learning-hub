# Device sync: core modules K (soundscape, focus timer, friction gate, free recall, fresh start)

**Status:** reachable - `packages/core/src/focus-timer/index.ts` exists and the import graph reaches it; `packages/core/tests/focus.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{focus-soundscape.ts,focus-timer/index.ts,focus.ts,free-recall/index.ts,freshStart.ts}` (read this session).

### DISC-1116 Focus soundscape contract

- **What it does:** `packages/core/src/focus-soundscape.ts` (201 lines) is the procedural bio-acoustic focus soundscape engine.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Rules:**
  - Pure mathematical procedural audio: white noise, pink noise via the Voss-McCartney algorithm, brownian noise via integration, and procedural rain parameters; zero external audio files, generated on demand through the Web Audio API.
- **Acceptance:**
  - [ ] No bundled audio files.
- **Baseline:** [x] Implemented: `packages/core/src/focus-soundscape.ts` shipped.
- **Dependencies:** zod.
- **Cross-references:** DISC-640 pins the test file.
- **Notes:** Procedural generation keeps the bundle small.

### DISC-1117 Focus timer engine contract

- **What it does:** `packages/core/src/focus-timer/index.ts` (362 lines) is the global focus timer engine, pure and runtime-neutral.
- **Repo placement:** `packages/core/src/focus-timer/`.
- **Rules:**
  - A wall-clock pomodoro engine that survives reloads, backgrounding, and OS sleep: time derives from absolute endsAt instants, never accumulated 1-second ticks, so remaining time recomputes from persisted state and the timer renders everywhere; the cycle structure follows Cirillo 1988 per the header (recorded descriptively) with drift-free wall-clock execution.
- **Acceptance:**
  - [ ] No tick accumulation; endsAt only.
  - [ ] State restores after sleep.
- **Baseline:** [x] Implemented: `packages/core/src/focus-timer/` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-641 pins the test file.
- **Notes:** The drift-free rule is the load-bearing design.

### DISC-1118 Friction gate contract

- **What it does:** `packages/core/src/focus.ts` (333 lines) is focus and addiction defense: the friction gate state machine.
- **Repo placement:** `packages/core/src/focus.ts`.
- **Rules:**
  - Every attempt to break focus passes a full-screen gate: a 10-second countdown, three 4-7-8 breaths, then a written reflection; the header cites published friction studies and a roughly 57% reduction reference target, recorded descriptively; the reducer is pure: same gate plus same action yields the same gate.
- **Acceptance:**
  - [ ] The gate sequence is countdown, breaths, reflection.
  - [ ] The reducer is pure.
- **Baseline:** [x] Implemented: `packages/core/src/focus.ts` shipped.
- **Dependencies:** None.
- **Notes:** Friction converts impulse into deliberation.

### DISC-1119 Free recall engine contract

- **What it does:** `packages/core/src/free-recall/index.ts` (291 lines) is free recall (the brain dump), pure domain logic with no I/O.
- **Repo placement:** `packages/core/src/free-recall/`.
- **Rules:**
  - Splits the passage into idea units, matches the recall text against them, and reports recalled, partial, and missed ideas plus possible intrusions, order fidelity, and a follow-up plan; missed units convert into elaborative interrogation facts; the header's citations (Roediger and Karpicke 2006, Karpicke and Blunt 2011) are recorded descriptively.
- **Acceptance:**
  - [ ] Missed units convert to EI facts.
- **Baseline:** [x] Implemented: `packages/core/src/free-recall/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the free-recall surface in PLAT-1465's cohort.

### DISC-1120 Fresh start nudges contract

- **What it does:** `packages/core/src/freshStart.ts` (83 lines) is fresh-start nudges based on the temporal landmark effect.
- **Repo placement:** `packages/core/src/freshStart.ts`.
- **Rules:**
  - The header cites Dai, Milkman and Riis 2014 (people start goal pursuit at clean-slate boundaries), recorded descriptively; pure calendar math naming the next landmark and whether a broken streak is young enough for the framing; calm by design: one nudge, no guilt, no push notifications, rendered read-only; day buckets are UTC, matching dayKey in streaks.
- **Acceptance:**
  - [ ] One nudge, never a notification storm.
  - [ ] UTC day buckets match streaks.
- **Baseline:** [x] Implemented: `packages/core/src/freshStart.ts` shipped.
- **Dependencies:** `./streaks` conventions.
- **Notes:** Calm-design rule is recorded in the header.
