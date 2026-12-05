# 18.73 Peer instruction studio

**Status:** reachable - `apps/web/src/components/PeerInstructionStudio.tsx` exists and the import graph reaches it; `packages/core/tests/conceptest-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the peer instruction studio, read from `PeerInstructionStudio.tsx` and the ConcepTest engine. Test files exist by name. Research names in comments are claims and are unverified. By reading, not run: the studio feeds fixed class numbers, so the gain and band do not reflect the learner, and the export button makes a false sync claim.

### PIS-001 Peer instruction scores and the simulated classroom

- **Parent / sub-features:** PIS-000 peer instruction studio. Children PIS-002, PIS-003.
- **What it does:** The formulas, and the fact that the 'classroom' numbers are fixed, not measured.
- **Rules and edge cases:**
  1. Verified: `calculatePIMetrics` takes pre and post classroom percentages from optional parameters `simulatedClassroomAccuracyVote1` and `...Vote2`, and only when they are missing falls back to 65 or 35 (pre) and 82 or 45 (post) by the learner's own answer.
  2. Verified defect by reading and arithmetic, not run: the studio always passes pre = 38 and post = 82 after the learner submits the revote (45 before), whatever the learner answered. So the Hake gain is (82 - 38) / (100 - 38) = 0.71 once the revote is submitted, which is at or above 0.70 and puts the band at 'Exceptional Interactive Engagement' for a right and a wrong revote alike; before submit it is (45 - 38) / 62 = 0.11, 'Transmissionist Baseline'.
  3. Verified: the Mazur window action uses the pre percentage only: below 30 re explain, above 70 proceed, else peer discussion; with the fixed pre of 38 it is always 'peer_discussion' in the studio.
  4. Verified formulas: Hake gain = (post - pre) / max(1, 100 - pre) rounded to 2 decimals when post is at least pre, else (post - pre) / max(1, pre); bands at 0.70, 0.45 and 0.25; polarization = Shannon entropy of the suite's fixed classroom distribution over log2 of the option count (denominator at least 0.1); discussion convergence = 0.5 with no discussion, 0.9 when the revote is correct after discussion, else 0.4; transfer score = 100 or 25; calibration delta = signed revote confidence minus signed initial confidence (confidence counts positive when correct, negative when wrong).
  5. Verified: unanswered choices default to the first option for the initial vote, to the initial vote for the revote and to the first option for transfer, so the screen scores a learner who did nothing as having chosen option A; whether A is correct varies by suite (not read).
  6. Verified: Smith verification is true when the learner moved from wrong to right OR got the transfer question right; a learner who was right at the start and right at transfer passes, and one who is right at the start and wrong at transfer fails.
  7. Rule: the studio says 'Class numbers are an example, not your class' beside the Hake gain, and computes its own personal gain from the learner's answers instead: gain 1 when wrong then right, 0 when unchanged, -1 when right then wrong.
  8. Rule: unanswered steps show 'Not answered' and are left out of every metric; the band shows only after Q1 initial, revote and Q2 are answered.
  9. Rule: the research names (Mazur, Smith, Hake) in repo comments are claims; the 30 and 70 percent window and the band cut points are the repo's constants and are unverified as published values.
- **Data:** `PIMetrics {hakeNormalizedGain, mazurPolarizationIndex, peerDiscussionConvergence, isomorphicTransferScore, confidenceCalibrationDelta, mazurWindowRecommendedAction, engagementBand, smithLearningVerification, qualitativeSummary, pedagogicalAdvice}`.
- **API and events:** `calculatePIMetrics`, `generatePIFSRSCards`, `getCanonicalConcepTestSuites` (exist); proposed `personalGain(initialCorrect, revoteCorrect)`.
- **UI:** Shown by the studio and `PeerInstructionHUD`.
- **Repo placement:** packages/core/src/peer-instruction/conceptest-engine.ts (exists)
- **Dependencies:** PIS-002
- **Acceptance:**
  - [ ] pre 38 and post 82 give gain 0.71 and a note that the class numbers are an example.
  - [ ] A wrong revote does not show 'Exceptional Interactive Engagement'.
  - [ ] Unanswered steps show 'Not answered' and no band.
  - [ ] Personal gain is 1 for wrong then right, 0 unchanged, -1 right then wrong.
  - [ ] The Mazur window action is shown with its 30 and 70 percent cut points.
- **Test plan:** Tests (core: the existing file has cases for the suites, bands, a persistent misconception, the Mazur window, polarization and card calibration; new names): `hake_38_82_is_0_71`, `hake_38_45_is_0_11`, `hake_regression_negative` (60 to 30 gives -0.5), `hake_pre_100_denominator_1`, `window_29_re_explain`, `window_30_peer_discussion`, `window_70_peer_discussion`, `window_71_proceed`, `calibration_delta_wrong_conf3_to_right_conf4_is_7` (4 - (-3)), `convergence_no_discussion_0_5`, `smith_right_then_right_transfer_wrong_false`, `personal_gain_cases`; web: `wrong_revote_not_exceptional` (fails today), `unanswered_shows_not_answered` (fails today).
- **Sources:** `apps/web/src/components/PeerInstructionStudio.tsx` (lines 1 to 135, 795 to 800, plus greps over 837 lines) and `packages/core/src/peer-instruction/conceptest-engine.ts` (lines 187 to 300); test names in `packages/core/tests/conceptest-engine.test.ts` and `apps/web/tests/pi-studio-integration.test.ts`.
- **Baseline:** `[x]` the engine, its formulas and tests exist (verified by name; not run); the studio feeds fixed class numbers (verified by reading); personal gain, not answered states and the example note are `[ ]`; the cited research is unverified.
- **Arabic and RTL:** Band names, notes and the not answered text need Arabic; numbers use the chosen digits.

### PIS-002 Studio flow, state and the export button

- **Parent / sub-features:** PIS-001.
- **What it does:** What the five steps keep and what the export does.
- **Rules and edge cases:**
  1. Verified: tabs run initial vote, peer discussion, revote, transfer and deck; the discussion step is satisfied by one 'acknowledged' flag and a selected peer index, so the 'peer' is a scripted card chosen from a list, not a person or a model.
  2. Verified: all state is React state (votes, confidences, submitted flags, flipped card); nothing is saved; a suite change or reset clears it; the default confidences are 3 (initial) and 4 (revote), set before the learner chooses.
  3. Verified defect by reading, not run: 'Export to Review Deck' sets `deckExported` and clears it after 3000 ms; no request is made, yet the button reads 'Deck Synchronized!'. Same defect as DAS-002 and PFS-002.
  4. Verified: the file has 0 `aria-` attributes in 837 lines (grep); the suite select has a label with `htmlFor`.
  5. Rule: the discussion step is honest about what it is: 'A sample peer explanation, not a live person'; when a real group mode exists, it is a separate feature.
  6. Rule: confidence starts unset and must be chosen (1 to 5) before submit.
  7. Rule: the export creates real cards through the card create route and shows the real count and failures, or becomes 'Preview deck' with no sync claim.
  8. Rule: a finished run is kept locally (last 20: suite id, date, personal gain, transfer result) so the learner can see change over time.
  9. Rule: the same keyboard rules as DAS-003 apply: answers as a radio group, results announced, selected suite with `aria-pressed`.
- **Data:** Component state only; proposed local `piRuns` at most 20.
- **API and events:** Card create (proposal).
- **UI:** Five tabs, option lists, confidence control, scripted peer cards, export button.
- **Repo placement:** apps/web/src/components/PeerInstructionStudio.tsx (exists)
- **Dependencies:** PIS-001, PIS-003
- **Acceptance:**
  - [ ] Export creates real cards and reports the real count, or no sync claim is shown.
  - [ ] Confidence must be chosen before submit.
  - [ ] The peer card is labeled as a sample.
  - [ ] A finished run is listed.
  - [ ] Answers are a radio group with announced results.
- **Test plan:** Tests (extend `pi-studio-integration.test.ts` by names): `export_calls_create_cards` (fails today), `export_text_real_count`, `confidence_required`, `peer_card_labeled_sample`, `runs_kept_last_20`, `reset_clears_state`, `suite_change_confirms_when_dirty`, `options_radiogroup`, `result_announced`, `button_text_resets_after_3s_documented`.
- **Sources:** `apps/web/src/components/PeerInstructionStudio.tsx` (lines 1 to 135, 795 to 800, plus greps over 837 lines) and `packages/core/src/peer-instruction/conceptest-engine.ts` (lines 187 to 300); test names in `packages/core/tests/conceptest-engine.test.ts` and `apps/web/tests/pi-studio-integration.test.ts`.
- **Baseline:** `[~]` tabs, suites, votes and card generation exist (verified); real export, confidence choice, sample label and saved runs are `[ ]`.
- **Arabic and RTL:** All text is English in the component and needs Arabic; scripted peer text is English (unverified for other languages).

### PIS-003 Use of the Mazur window in a solo study app

- **Parent / sub-features:** PIS-001, PIS-002.
- **What it does:** The 30 to 70 percent window assumes a class. This entry says what a single learner should see instead.
- **Rules and edge cases:**
  1. Verified: the window action needs a class accuracy percentage; the app has no class and the studio fakes it (PIS-001).
  2. Rule: a solo learner uses their own history instead: the share of correct first answers on this suite family over the last 10 runs (proposal); below 30 percent 'Re-read the explanation first', 30 to 70 percent 'Discuss it: explain your answer to someone or to the notes', above 70 percent 'Move on'.
  3. Rule: with fewer than 5 runs the window shows 'Not enough runs yet' and the suggestion is 'Try the discussion step'.
  4. Rule: the cut points 30 and 70 are shown as the repo's constants, labeled 'proposal, not validated for solo study'.
  5. Rule: if a group feature is added later (several real learners vote), the class percentage comes from real votes with a minimum of 5 voters and a note when fewer.
  6. Rule: no learner data leaves the device for this feature; no names are stored with votes.
- **Data:** Local `soloHistory` last 10 first answers per suite family; proposed constants `WINDOW_LOW` 30, `WINDOW_HIGH` 70, `MIN_RUNS` 5.
- **API and events:** Pure `soloWindowAction(history)` (new).
- **UI:** A line under the revote step with the action and the number of runs it is based on.
- **Repo placement:** packages/core/src/peer-instruction/conceptest-engine.ts (exists)
- **Dependencies:** PIS-001, PIS-002
- **Acceptance:**
  - [ ] With 10 runs and 2 correct (20 percent) the action is re-read.
  - [ ] With 4 runs the line says not enough runs.
  - [ ] With 5 runs and 3 correct (60 percent) the action is discuss.
  - [ ] The line shows how many runs it uses.
  - [ ] No data leaves the device.
- **Test plan:** Tests (new): `solo_20_percent_re_read`, `solo_30_percent_discuss`, `solo_70_percent_discuss`, `solo_71_percent_move_on` (counts 7.1 of 10 is not possible, so use 10 runs with 7 correct = 70 percent discuss and 8 correct = 80 percent move on), `solo_4_runs_not_enough`, `solo_5_runs_ok`, `solo_uses_last_10_only`, `solo_history_not_sent` (no network call), `constants_labeled_proposal`.
- **Sources:** `apps/web/src/components/PeerInstructionStudio.tsx` (lines 1 to 135, 795 to 800, plus greps over 837 lines) and `packages/core/src/peer-instruction/conceptest-engine.ts` (lines 187 to 300); test names in `packages/core/tests/conceptest-engine.test.ts` and `apps/web/tests/pi-studio-integration.test.ts` and our design.
- **Baseline:** `[ ]` solo window and history (the engine's window uses a class percentage, verified).
- **Arabic and RTL:** Action lines need Arabic; percentages use the chosen digits.
