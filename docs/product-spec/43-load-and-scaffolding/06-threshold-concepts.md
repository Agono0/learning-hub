# 43-06 Threshold concepts route

**Status:** reachable - `apps/web/app/threshold/page.tsx` exists and the import graph reaches it; `packages/core/tests/threshold-engine.test.ts` imports it; not driven in a browser.

### CLO-109 Liminal phase, oscillation and curriculum bridge as built

- **Parent / sub-features:** Parent: area 43. Related: DISC-731, PLAT-1510.
- **What it does:** `ThresholdStudio` runs `evaluate_trajectory`, `compute_tsi`, `compute_oscillation` and `bridge_curriculum` from `@learning-hub/core` in the browser; the `/api/threshold` route that used to serve the same four actions was removed as a duplicate. `evaluate_trajectory` scores the learner's answer to each mimicry probe, derives a phase and returns the diagnostic plus a curriculum bridge. `GET` returns the standard concepts and probes. The `/threshold` studio calls no API; the engine runs in the browser.
- **Rules and edge cases:**
  1. Phase uses ratios over all probes. Genuine ratio of 0.8 or more with no mimicry answer is `POST_LIMINAL_TRANSFORMED`. Any mimicry answer, or a genuine ratio above 0 and below 0.8, is `LIMINAL_OSCILLATING`. Everything else is `PRE_LIMINAL`. Fluency is `round(genuine ratio * 100)` and mimicry risk `round(mimicry ratio * 100)`.
  2. A probe left unanswered, or answered with an unknown option id, counts as a novice error. It lowers the genuine ratio but is not mimicry. An empty `selectedOptionIds` gives `PRE_LIMINAL` and fluency 0.
  3. Oscillation index: fewer than 2 evaluations returns 0.2 (not 0). Otherwise it is the mean over consecutive pairs of `|gap_now - gap_prev| / 100`, where gap is `|confidence - performance|`, rounded to two decimals and clamped to 0 to 1. `isMimicryDetected` and the timestamps are validated but not used.
  4. Bridge multiplier is 1.35 for post-liminal, 1.1 for oscillating and 0.9 otherwise. Output is `min(1, mastery * multiplier * (0.8 + 0.2 * fluency/100)) * 100`. With the defaults (mastery 0.8, fluency 85, phase `POST_LIMINAL_TRANSFORMED`) the product is above 1 and is capped, so a bare `bridge_curriculum` call returns the maximum.
  5. In `evaluate_trajectory` the bridge uses `baseMastery` 0.8 when none is sent, and the diagnosed phase, not a `phase` field in the body; the body `phase` and `fluencyScore` only affect `bridge_curriculum`.
  6. An unknown `conceptId` falls back to the first concept in all four actions (default `tc_pointers_memory`), so a typo returns data for another concept without a signal.
  7. The `evaluations` items must carry `notes` and a string `timestamp`, but no limit on array length is set.
- **Data:** None stored.
- **API and events:** none on the web app. The studio computes in the browser; the `GET` and `POST /api/threshold` route was removed as a duplicate.
- **UI:** `app/threshold/page.tsx` renders `ThresholdStudio` with three badges and a foundations card.
- **Repo placement:** `apps/web/src/components/ThresholdStudio.tsx`, `packages/core/src/threshold/threshold-engine.ts`, tests `packages/core/tests/threshold-engine.test.ts` and `apps/web/tests/threshold-studio-integration.test.ts`.
- **Dependencies:** None.
- **Acceptance:**
  - [ ] An empty `evaluate_trajectory` call, `evaluateLiminalTrajectory('tc_pointers_memory', {})`, returns `PRE_LIMINAL` and fluency 0.
  - [ ] One evaluation returns an oscillation index of 0.2.
  - [ ] A body `phase` of `LIMINAL_OSCILLATING` changes `bridge_curriculum` but not `evaluate_trajectory`.
- **Test plan:** Studio tests in `apps/web/tests/threshold-studio-integration.test.ts` for the three checks over the browser path, and the acceptance case above in `apps/web/tests/load-scaffolding-acceptance.test.ts`; the engine test file exists and is not duplicated.
- **Sources:** `apps/web/src/components/ThresholdStudio.tsx` (read), `packages/core/src/threshold/threshold-engine.ts` (read, lines 304 to 460), `apps/web/app/threshold/page.tsx` (read, head).
- **Baseline:** [x] engine and studio in the files above.
- **Arabic and RTL:** Probe and concept content is English; page chips are literals.

**Dec 5 acceptance update:** CLO-109: oscillation index (0.2 for one evaluation, 0.4 for gaps 50 then 10) and the bridge cap are pinned in `packages/core/tests/load-scaffolding-spec43.test.ts`.
