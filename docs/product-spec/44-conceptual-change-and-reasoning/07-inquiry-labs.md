# 44.7 Scientific inquiry labs and the discovery index (AS-BUILT)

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
- **Repo placement:** `runInquiryTrial` in the engine; handler above.
- **Dependencies:** PLAT-1484, DISC-661 (structure only).
- **Acceptance:**
  - [ ] An unknown lab id fails a content test, not a silent constant.
  - [ ] Settings outside a variable's declared range return 400.
  - [ ] Zero varied variables is reported as "no change", not as a VOTAT violation.
- **Test plan:** the existing tests cover pendulum, enzyme and induction; add photosynthesis, QE and the unknown id.
- **Sources:** engine, `packages/core/tests/inquiry-engine.test.ts`, handler (read); `apps/web/tests/inquiry-studio-integration.test.ts` renders UI.
- **Baseline:** [~] works for the five shipped labs.
- **Arabic and RTL:** variable names and units are English.

### RSN-162 Handler builds a two-trial sequence

- **Parent / sub-features:** RSN-161. Children: none.
- **What it does:** `calculate_metrics` (the default) and `generate_deck` score a fixed two-trial sequence that the handler assembles.
- **Rules and edge cases:**
  1. `labId` defaults to `lab-pendulum-period`; an unknown id silently uses the first lab, and the response reports the lab that was used.
  2. Trial 0 uses `previousSettings` when given, otherwise each variable's `defaultValue`. Trial 1 uses `variableSettings` and compares with trial 0.
  3. Only variables present in `variableSettings` can count as varied. Measured: the all-defaults request sends `{}`, so no variable is varied, and the VOTAT index is 0.
  4. `falsificationTrialCount` (default 1) and `finalHypothesisCapturesInvariant` (default true) are claimed by the caller. They are not derived from any trial.
  5. At most one anomalous submission is built, from `anomalousReaction` and the first anomaly of the lab. The explanation defaults to "Restructured schema". `trialIndex` is used only by `run_trial`.
  6. Whatever the learner did before, the handler never sees more than two trials, so VOTAT rigor can only be 0 or 1 here.
- **Data:** none stored.
- **API and events:** none on the web app: the studio computes `metrics` and the `deck` in the browser from core.
- **UI:** the studio posts trial pairs.
- **Repo placement:** the POST in the handler above.
- **Dependencies:** RSN-161.
- **Acceptance:**
  - [ ] The handler accepts the full trial list, so rigor is computed over real trials.
  - [ ] Falsification count is derived from trials, not claimed.
  - [ ] An unknown lab id returns 404.
- **Test plan:** handler tests for empty body, mismatched lab id and a one-variable change.
- **Sources:** handler and engine (read).
- **Baseline:** [~] works as a demo; scores rest on caller claims.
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
