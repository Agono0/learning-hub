# 16.93 Productive failure studio

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the productive failure studio, read from `ProductiveFailureStudio.tsx` and the core engine. Test files exist by name. Research names in repo comments are claims and are unverified. By reading, not run: default inputs inflate the scores and the export button makes a false sync claim.

### PFS-001 Productive failure scores and their defaults

- **Parent / sub-features:** PFS-000 productive failure studio. Children PFS-002, PFS-003.
- **What it does:** The formulas, and how the studio's default inputs produce high scores before the learner does anything.
- **Rules and edge cases:**
  1. Verified `calculatePFMetrics`: generation diversity GDI = round(100 times (0.5 times min(1, representations / 3) + 0.5 times min(1, distinct features / 4))) / 100; features are trimmed and lowercased before counting.
  2. Verified impasse sensitivity ISS (only if an impasse is flagged): boundary score = min(40, tested boundaries times 15); gap score = 30 when the articulated gap has more than 15 characters else 15; affective score = rating / 5 times 30; ISS = round(0.4 times depth + 0.6 times (boundary + gap + affective)), clamped 0..100.
  3. Verified consolidation gain CIG = round(0.35 times feature alignment + 0.35 times parameter mapping + 0.3 times invariant grasp), clamped 0..100.
  4. Verified adaptive transfer ATS: probes weighted 1.0, 1.5, 2.0 by position; a correct answer earns weight times (0.8 + confidence / 5 times 0.2) times 100; wrong or unsubmitted earn 0; ATS = rounded weighted mean over all probes, so an unanswered probe counts as wrong, not as missing.
  5. Verified PFI = round(0.25 each of GDI times 100, ISS, CIG, ATS) plus 8 when GDI is at least 0.6 and ISS is at least 60 (capped at 100); bands: 80 and up Master Adaptive Transferer, 60 and up Consolidated Thinker, 35 and up Developing Explorer, else Novice Intuition.
  6. Verified defect by reading, not run: the studio sets `impasseEncountered = true` as a constant, and fills empty inputs with defaults: failure mode text, 2 boundary names ('Outlier distortion', 'Zero deviation'), a gap sentence longer than 15 characters, affective rating 4, depth 75, and sliders at 85, 80 and 85. With zero input from the learner, ISS = round(0.4 times 75 + 0.6 times (30 + 30 + 24)) = 80 and CIG = round(29.75 + 28 + 25.5) = 83, so the studio shows about 53 points of PFI (with GDI 0.5 and ATS 0) before any action, and the HUD cannot tell the learner from an empty session.
  7. Verified: when the learner has typed no representation, the studio shows the first 2 exemplar student representations from the scenario as if they were the learner's own and scores them (GDI counts them).
  8. Verified: failure to mastery ratio = ATS over max(10, mean formal validity of the representations), 30 when there are none; no clamp at the top, so a ratio above 3 is possible.
  9. Rule: scores that depend on unfilled inputs show 'Not started' and are left out of PFI; PFI shows only when GDI, ISS, CIG and ATS each have real input.
  10. Rule: the exemplar representations are labeled 'Example' and never count toward GDI.
  11. Rule: the Kapur and Sinha names in repo comments are claims and are unverified; the weights (0.25, 0.4, 0.6, 0.35) and the +8 bonus are the repo's own constants with no cited fit.
- **Data:** `PFMetrics` from core (GDI 0..1, ISS, CIG, ATS, PFI 0..100, ratio, mastery band); component state for inputs.
- **API and events:** `calculatePFMetrics`, `evaluateStudentRepresentation`, `generatePFFSRSCards`, `getCanonicalPFScenarios` (exist).
- **UI:** Shown by the studio and `ProductiveFailureHUD`.
- **Repo placement:** packages/core/src/productive-failure/pf-engine.ts (exists)
- **Dependencies:** PFS-002
- **Acceptance:**
  - [ ] With no learner input the HUD shows 'Not started' and no band.
  - [ ] 2 learner representations with 4 distinct features give GDI 0.83.
  - [ ] Depth 75, 2 boundaries, a 30 point gap and rating 4 give ISS 80.
  - [ ] Sliders 85, 80, 85 give CIG 83.
  - [ ] GDI 0.6 and ISS 60 add 8 to PFI.
  - [ ] Example representations do not count toward GDI.
- **Test plan:** Tests (core: extend the existing `pf-engine.test.ts`, whose cases were not read; new names): `gdi_2_reps_4_features_0_83` (0.5 times 0.667 + 0.5 times 1 = 0.83), `gdi_features_case_insensitive` ('Mean' and 'mean' count once), `iss_defaults_80`, `iss_no_impasse_0`, `iss_gap_15_chars_gives_15_points` (exactly 15 characters is 15), `iss_gap_16_chars_gives_30_points`, `cig_85_80_85_is_83`, `ats_unanswered_counts_wrong`, `ats_far_probe_weight_2`, `ats_conf_5_factor_1`, `pfi_bonus_at_gdi_0_6_iss_60`, `pfi_no_bonus_gdi_0_59`, `band_cut_points_35_60_80`, `ratio_no_clamp_documented`, `empty_session_shows_not_started` (fails today, web).
- **Sources:** `apps/web/src/components/ProductiveFailureStudio.tsx` (lines 1 to 260, 1090 to 1100, plus greps over 1136 lines) and `packages/core/src/productive-failure/pf-engine.ts` (lines 245 to 345); test file names `pf-engine.test.ts` and `pf-studio-integration.test.ts` were seen by name only.
- **Baseline:** `[x]` the engine and formulas exist with tests (verified by name; not run); the not started state, example labeling and default removal are `[ ]`; the research grounds named in comments are unverified.
- **Arabic and RTL:** Band names, labels and the not started text need Arabic; numbers use the chosen digits.

### PFS-002 Studio flow, state and the export button

- **Parent / sub-features:** PFS-001.
- **What it does:** What the studio keeps and what its export button does.
- **Rules and edge cases:**
  1. Verified: tabs for exploration, impasse, consolidation and transfer, a scenario select (`Domain Challenge`) and a custom representation form with 4 fields (title, description, mechanism, features as comma separated text); a blank title is ignored without any message.
  2. Verified: all state is React state; nothing is saved; changing the scenario calls the full reset with no confirm, which wipes typed representations.
  3. Verified: feature text is split on commas, trimmed and empty parts dropped; so a feature with a comma in it becomes two.
  4. Verified defect by reading, not run: 'Export to Review Deck' only sets `deckExported` true and clears it after 3000 ms; no request is made and no card is created, yet the button reads 'Deck Synchronized!'. Same defect as the dynamic assessment studio (DAS-002).
  5. Verified: transfer answers are locked after submit (`handleSelectTransferOption` returns early) and the default confidence is 4 when none was set; the confidence default is applied when the first option is picked, not shown as a choice, so the learner may not know it was set.
  6. Verified: file has 0 `aria-` attributes in 1136 lines (grep), so the same keyboard and screen reader gaps as DAS-003 apply; the form fields do use `useId` with labels (6 ids), which is correct.
  7. Rule: the export creates real cards through the card create route and shows the real count and failures, or is renamed 'Preview deck' with no sync claim.
  8. Rule: a blank title shows 'Add a title first' as a status line.
  9. Rule: the confidence control is shown and starts empty; submit needs a choice (1 to 5).
  10. Rule: a scenario change with typed input asks 'Discard this session?'.
- **Data:** Component state; proposed local `pfSessions` at most 50 `{scenarioId, at, pfi, band}`.
- **API and events:** `generatePFFSRSCards(scenario, metrics)` (exists); card create (proposal).
- **UI:** Tabs, select, form, boundary toggles, probe options with confidence, export button.
- **Repo placement:** apps/web/src/components/ProductiveFailureStudio.tsx (exists)
- **Dependencies:** PFS-001
- **Acceptance:**
  - [ ] Export makes real cards and reports the real count, or no sync claim is shown.
  - [ ] A blank title shows a message.
  - [ ] Confidence must be chosen before submit.
  - [ ] Scenario change with input asks to discard.
  - [ ] A feature list 'a, b, c' gives 3 features.
- **Test plan:** Tests (new, extend `pf-studio-integration.test.ts` by names): `export_calls_create_cards` (fails today), `export_text_uses_real_count`, `blank_title_shows_status`, `features_split_on_commas_trimmed`, `empty_feature_parts_dropped`, `confidence_required_before_submit`, `confidence_default_not_silent`, `transfer_locked_after_submit`, `scenario_change_confirms_when_dirty`, `reset_clears_all_state`, `deck_button_text_resets_after_3s_documented`.
- **Sources:** `apps/web/src/components/ProductiveFailureStudio.tsx` (lines 1 to 260, 1090 to 1100, plus greps over 1136 lines) and `packages/core/src/productive-failure/pf-engine.ts` (lines 245 to 345); test file names `pf-engine.test.ts` and `pf-studio-integration.test.ts` were seen by name only.
- **Baseline:** `[~]` tabs, scenarios, the form, locked transfer and card generation exist (verified); real export, messages, confidence control and confirm are `[ ]`; the export claim is false today (by reading).
- **Arabic and RTL:** All studio text is English in the component and needs Arabic; typed representations keep their own direction.

### PFS-003 Two phase order and the learner's honesty

- **Parent / sub-features:** PFS-001, PFS-002.
- **What it does:** Rules so the screen follows the order that productive failure needs: try first, then see the canonical solution.
- **Rules and edge cases:**
  1. Verified: the tabs can be opened in any order and the 'impasse' and 'consolidation' buttons move forward without a check; the learner can open consolidation (the canonical solution) before writing any representation of their own.
  2. Verified: the consolidation ratings (alignment, mapping, invariant) are self ratings by sliders that start at 85, 80 and 85, so 'how well did you match' is a number the learner did not choose.
  3. Rule: the consolidation tab shows the canonical solution only after at least 1 own representation exists (or after the learner chooses 'Skip, show me', which sets a flag `skippedGeneration` that excludes GDI and PFI from the summary).
  4. Rule: the sliders start unset and the consolidation gain shows only after all 3 are set.
  5. Rule: the impasse tab asks 'Did you get stuck?' with Yes and No; No sets the impasse inputs aside and ISS is 0 and shown as 'No impasse reported', not hidden.
  6. Rule: the summary says plainly 'Self rated, one session, not a test'.
  7. Rule: the productive failure research claims in the repo are unverified; the screen never says 'proven' and cites nothing it has not shown.
  8. Rule: nothing is shamed: a low score is shown with the next step ('write one more representation'), never with a negative word.
- **Data:** Proposed state `skippedGeneration`, `impasseReported` booleans; sliders `null` until touched.
- **API and events:** Existing engine; new guard in the studio.
- **UI:** Locked consolidation tab with a 'Skip' option, unset sliders, impasse question, summary note.
- **Repo placement:** apps/web/src/components/ProductiveFailureStudio.tsx (exists)
- **Dependencies:** PFS-001, PFS-002
- **Acceptance:**
  - [ ] Consolidation is locked until 1 own representation exists or Skip is chosen.
  - [ ] Sliders start unset and the gain shows after all 3 are set.
  - [ ] No impasse gives ISS 0 with the text 'No impasse reported'.
  - [ ] A skipped session shows no PFI.
  - [ ] The summary note is visible.
- **Test plan:** Tests (new): `consolidation_locked_before_generation`, `skip_unlocks_and_flags`, `skipped_session_has_no_pfi`, `sliders_start_unset`, `cig_hidden_until_all_three_set`, `impasse_no_gives_iss_0_text`, `summary_note_visible`, `low_score_next_step_text`, `no_negative_words_in_low_score_copy` (copy review).
- **Sources:** `apps/web/src/components/ProductiveFailureStudio.tsx` (lines 1 to 260, 1090 to 1100, plus greps over 1136 lines) and `packages/core/src/productive-failure/pf-engine.ts` (lines 245 to 345); test file names `pf-engine.test.ts` and `pf-studio-integration.test.ts` were seen by name only and our design.
- **Baseline:** `[ ]` the order guard, unset sliders and the honesty note (tabs are open in any order, verified).
- **Arabic and RTL:** Texts need Arabic; sliders mirror in right to left.
