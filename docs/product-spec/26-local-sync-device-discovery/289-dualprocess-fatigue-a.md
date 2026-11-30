# Local Sync Spec Entries - Dual Process and Fatigue A

Local-sync and device-discovery entries for the local-sync lane. Batch 167, file 1 of 3: the dual-process engine core and the session-fatigue modules (first half). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1306 Cognitive forcing engine contract

What it does: Dual-Process Diagnostic and Cognitive Forcing Engine. The header grounds it in recorded research citations (Kahneman 2011 dual-system architecture; Stanovich and West 2000, Stanovich 2009/2011 tripartite model: Autonomous Mind, Algorithmic Mind, Reflective Mind) - recorded descriptively, not adopted as directives.

Repo placement: `packages/core/src/dualprocess/cognitive-forcing-engine.ts` (294 lines); public entry is the `dualprocess/index.ts` barrel re-exporting it, surfaced as `@learning-hub/core/dualprocess` through the `dualprocess.ts` shim.

Rules:

- Engine holds logic only; scenario content lives in content.ts.
- One barrel, one shim: every import path resolves to the engine.

Acceptance:

- [x] Engine separated from content
- [x] Barrel plus shim entry pattern

Baseline: Implemented. Cognitive forcing engine shipped.

Dependencies: DISC-1307 (the content corpus); dual process studio PLAT-1108 and HUD PLAT-1366 (display side).

Cross-references: DISC-600 pins the test file.

Notes: Research citations in the header are recorded as provenance for the engine's framing.

### DISC-1307 Dual process content corpus contract

What it does: Scenario corpora for the dual-process engine (the file cites TD-05, recorded descriptively). CONTENT, not logic: the canonical Croskerry cognitive bias catalog with its cognitive forcing function antidotes and the calibrated diagnostic scenario library (emergency medicine, distributed systems, macro finance, GPU architecture). Kept out of the engine file so engine diffs stay about algorithms, not data. Types are imported type-only from the engine (type-only cycles are safe); the engine re-exports these constants so every existing import path keeps working.

Repo placement: `packages/core/src/dualprocess/content.ts` (595 lines).

Rules:

- Data-only module: no logic.
- Type-only imports from the engine; the engine re-exports the constants.
- Four recorded scenario domains.

Acceptance:

- [x] Content/logic split with stable import paths

Baseline: Implemented. Dual process content corpus shipped.

Dependencies: DISC-1306 (the engine that re-exports it).

Notes: The split rule exists so content edits never masquerade as algorithm changes in review.

### DISC-1308 Session fatigue cues contract

What it does: Session fatigue shared types, defaults and small helpers. Basis recorded in the header (descriptive): sustained attention declines with time on task (vigilance decrement: Mackworth 1948; reviewed by Davies and Parasuraman 1982), and performance recovers after a break or change of activity (Ariga and Lleras 2011). Whether a given learner's recall accuracy falls inside a review session is treated as an empirical question: the module measures it from their own reviews instead of assuming it. It reports a pattern, never a verdict.

Repo placement: `packages/core/src/session-fatigue/cues.ts` (106 lines); the `session-fatigue/index.ts` barrel re-exports cues, sessions, curve, knee, plan, audit, report; the `session-fatigue.ts` shim surfaces `@learning-hub/core/session-fatigue`.

Rules:

- FAT_DEFAULTS, median, round3, wilson, clamp01 and the PlacedReview/FatReview/Session types live here.
- Reports a pattern, never a verdict.

Acceptance:

- [x] Shared defaults and helper base for the fatigue modules
- [x] Recorded measure-don't-assume stance

Baseline: Implemented. Session fatigue cues shipped.

Dependencies: review history (the measurement input); stats helpers (wilson, median).

Notes: "Pattern, never a verdict" is the calm-output stance applied to analytics.

### DISC-1309 Session fatigue curve contract

What it does: Accuracy and speed by position in the session, corrected for card difficulty. Bins carry from/to positions (inclusive), review count, and the share of Good or Easy - null when the bin has too few reviews.

Repo placement: `packages/core/src/session-fatigue/curve.ts` (51 lines).

Rules:

- Difficulty-corrected positioning.
- Sparse bins report null rate, never a noisy number.

Acceptance:

- [x] Position curve with null-on-sparse bins

Baseline: Implemented. Session fatigue curve shipped.

Dependencies: DISC-1308 (FAT_DEFAULTS, median, round3, wilson, PlacedReview).

Notes: Null-on-sparse is the same honesty rule as the knee's held-out measurement.

### DISC-1310 Session fatigue knee contract

What it does: Finds where performance drops. Tries every boundary between positions (every 5) and takes the one where reviews after it do worst compared with reviews before it, on difficulty-corrected results. Picking the worst boundary and testing it on the same data would find a "drop" in pure noise, so sessions are split in two halves: the boundary is chosen on one half and the drop measured on the other (and vice versa). The reported drop and its 95% interval come only from held-out reviews; the interval resamples whole sessions.

Repo placement: `packages/core/src/session-fatigue/knee.ts` (161 lines).

Rules:

- Boundary search steps every 5 positions.
- Split-half validation: selection and measurement never share data.
- Interval resamples whole sessions, not individual reviews.

Acceptance:

- [x] Held-out knee detection with session-level resampling

Baseline: Implemented. Session fatigue knee shipped.

Dependencies: DISC-1308 (the shared base); DISC-1309 (the curve it segments).

Notes: The split-half design is the anti-overfitting core of the whole fatigue feature.

---

_Batch 167, file 1 of 3. Entries DISC-1306 through DISC-1310. Sources: packages/core/src/dualprocess and session-fatigue heads (engine, content, cues, curve, knee), 2026-11-29._
