# 44.7 Scientific inquiry labs and the discovery index (AS-BUILT)

**Status:** reachable - `apps/web/src/components/InquiryStudio.tsx` exists and the import graph reaches it; `packages/core/tests/inquiry-engine.test.ts` imports it; not driven in a browser.

Header: read at origin/main `3f6964447995e8a7b70dfbe5e2dd07ff91421b29`. Template: `../00-entry-template.md`. Rules come from `packages/core/src/inquiry/inquiry-engine.ts`; the `/api/inquiry` handler and its `app/api` shim that this file was first read against were removed as a duplicate of the studio's in-browser computation. Numbers marked "measured" come from running the engine in a scratch vitest file that was not kept in the repo. Existing contract entries PLAT-1484, DISC-661 and PLAT-1091 cover structure only.

### RSN-161 Trial simulators are keyed on lab id

- **Parent / sub-features:** RSN (inquiry). Children: RSN-162, RSN-163.
- **What it does:** `runInquiryTrial` returns simulated outputs and a one-variable-at-a-time (VOTAT) check for a trial in one of five labs.
- **Rules and edge cases:**
  1. Outputs come from an `if` chain on `lab.id`: pendulum period, enzyme kinetics, photosynthesis limits, electromagnetic induction, monetary QE trap. Any other id returns `{ primary: 42 }`. Measured: a lab object with id `zz` returns that value, so a new lab added to `content.ts` without a branch gets a constant output with no error.
  2. Missing variable settings fall back to hard-coded defaults inside each branch (for example pendulum length 1.0, gravity 9.81, angle 15). These can differ from the lab's own `defaultValue`.
  3. Pendulum period = 2 pi sqrt(L/g) x (1 + theta^2/16), with theta in radians. Gravity 0 or a negative value gives Infinity or NaN, because the settings are not range-checked.
  4. Enzyme integrity drops from 1 above 42 degrees by ((T minus 42) / 25) squared, floored at 0. The QE lab cuts velocity by 6/M when the policy rate is 0.5 or lower and money supply is above 6.
  5. VOTAT: with a previous setting, the trial is compliant only when exactly one variable differs. A variable missing from either object is not counted as varied. Two or more varied variables are listed as confounders; zero varied makes the trial non-compliant with no confounders.
  6. Without previous settings the trial is compliant.
- **Data:** none stored; labs and seed cards are in `content.ts` (5 labs, 3 seed cards each).
- **API and events:** none on the web app: `InquiryStudio` runs `runInquiryTrial` from `@learning-hub/core/inquiry` in the browser. The `/api/inquiry` route that used to return `{ success, action, labId, trial }` for `action: 'run_trial'` was removed.
- **UI:** the inquiry studio and HUD.
- **Repo placement:** `runInquiryTrial` in `packages/core/src/inquiry/inquiry-engine.ts`; `apps/web/src/components/InquiryStudio.tsx` calls it.
- **Dependencies:** PLAT-1484, DISC-661 (structure only).
- **Acceptance:**
  - [ ] An unknown lab id fails a content test, not a silent constant.
  - [ ] Settings outside a variable's declared range return 400.
  - [ ] Zero varied variables is reported as "no change", not as a VOTAT violation.
- **Test plan:** the existing tests cover pendulum, enzyme and induction; add photosynthesis, QE and the unknown id.
- **Sources:** engine, `packages/core/tests/inquiry-engine.test.ts` (read); `apps/web/tests/inquiry-studio-integration.test.ts` renders UI.
- **Baseline:** [~] works for the five shipped labs.
- **Arabic and RTL:** variable names and units are English.

### RSN-162 The studio accumulates trials and computes metrics live

- **Parent / sub-features:** RSN-161. Children: none.
- **What it does:** `InquiryStudio` appends every `runInquiryTrial` result to a `trials` list and recomputes `calculateInquiryMetrics` over that list on each render. The handler that assembled a fixed two-trial sequence for `calculate_metrics` was removed with the route.
- **Rules and edge cases:**
  1. Each run calls `runInquiryTrial(lab, trials.length, variableSettings, prevTrial?.variableSettings)`, so trial 0 has no previous settings and every later trial compares against the trial before it. The lab comes from the studio's own select over `getCanonicalInquiryLabs()`, so an unknown lab id cannot be produced from the UI.
  2. The list has no cap: the learner runs as many trials as they like, so VOTAT rigor is computed over the whole series instead of at most two trials.
  3. Only variables present in `variableSettings` can count as varied. Measured: an untouched settings object is `{}`, so no variable is varied and the VOTAT index is 0.
  4. `falsificationTrialCount` is derived, not claimed: it is the number of trials at odd indices.
  5. `finalHypothesisCapturesInvariant` is derived too: it is true when any anomalous submission's reaction is `theory_revision`.
  6. At most one anomalous submission is kept. It takes the lab's first anomaly, the learner's selected reaction and their explanation, and a lab with no anomaly leaves the submit with nothing to record.
- **Data:** none stored.
- **API and events:** none on the web app: the studio computes `metrics` and the `deck` in the browser from core.
- **UI:** the empirical trial tab appends one trial per run; the causal synthesis tab records the single anomalous submission.
- **Repo placement:** `apps/web/src/components/InquiryStudio.tsx` (`handleRunTrial`, `handleSubmitAnomaly`), `calculateInquiryMetrics` in `packages/core/src/inquiry/inquiry-engine.ts`.
- **Dependencies:** RSN-161.
- **Acceptance:**
  - [ ] Rigor is computed over the full trial list the learner ran, not over a pair.
  - [ ] Falsification count is derived from trials, not claimed.
  - [ ] An unknown lab id cannot be produced from the studio's select.
- **Test plan:** studio tests for the trial append, the metric recompute and a one-variable change.
- **Sources:** `apps/web/src/components/InquiryStudio.tsx` (read) and the engine (read).
- **Baseline:** [~] rigor, falsification count and invariant capture are derived from the trial list; the anomaly score still comes from the fixed weight table.
- **Arabic and RTL:** the default explanation text is English.

### RSN-163 Discovery index, bands and card scheduling

- **Parent / sub-features:** RSN-162. Children: none.
- **What it does:** blends four indicators into one index with a band, then sets initial FSRS values for the lab's seed cards.
- **Rules and edge cases:**
  1. VOTAT rigor is compliant pairs divided by pairs. One trial gives 1.0; no trials give 0.
  2. Confirmation bias index = (trials minus min(claimed falsifications, trials)) / trials. Measured: one trial with 5 claimed falsifications gives 0, and with a rigor of 1 the index is 91, the top band.
  3. Anomaly score is the mean reaction weight (ignore 0, reject 10, exclude 25, hold 40, reinterpretation 55, peripheral change 75, theory revision 100), with 70 when there are no submissions. An unknown reaction counts 50.
  4. Hypothesis alignment is 90 or 40 by the claim flag, then reduced by 20 (floor 20) when rigor is below 0.5.
  5. Index = round(0.35 x rigor x 100 + 0.3 x alignment + 0.2 x anomaly + 0.15 x (1 minus bias) x 100). Bands: 85 Master Empirical Scientist, 70 Methodical Investigator, 50 Emerging Experimenter, else Unsystematic Explorer. Measured: the all-defaults request gives 43, Unsystematic Explorer; a clean one-variable change with the default falsification claim gives 84, Methodical Investigator.
  6. Stability = 4 + 8 x index/100 days; difficulty = 8 minus 5 x index/100, limited to 2.5 to 8.5. Variable-control cards scale by rigor and anomaly cards by the anomaly score; causal-invariant cards keep the base. Measured at index 43: 7.4/5.9, 5.9/5.9 and 7.8/4.5 for the three cards.
- **Data:** type `InquiryMetrics`; deck is `CalibratedInquiryCard[]`.
- **API and events:** none on the web app: `metrics` and `deck` are computed in the browser.
- **UI:** the HUD shows band and diagnostics.
- **Repo placement:** `calculateInquiryMetrics`, `generateInquiryFSRSCards`.
- **Dependencies:** RSN-162.
- **Acceptance:**
  - [ ] A test pins the 85, 70 and 50 band edges.
  - [ ] Claimed falsifications above the trial count are rejected, not clipped.
  - [ ] A test fixes the default-request result of 43.
- **Test plan:** extend the two band tests and the stability test with the corner cases.
- **Sources:** engine and engine test (read).
- **Baseline:** [x] formulas shipped; input trust is [ ].
- **Arabic and RTL:** advice strings are English.
