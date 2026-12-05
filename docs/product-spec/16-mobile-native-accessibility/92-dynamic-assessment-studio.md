# 16.92 Dynamic assessment studio

**Status:** reachable - `apps/web/app/zpd/page.tsx` exists and the import graph reaches it; `packages/core/tests/zpd-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the /zpd studio, read from `DynamicAssessmentStudio.tsx`, the ZPD engine in core and the page. One test file exists by name for the studio and API. Research names in code comments are claims and are unverified. By reading, not run: the export button makes a false sync claim.

### DAS-001 Scores the studio feeds the engine

- **Parent / sub-features:** DAS-000 dynamic assessment studio (route /zpd). Children DAS-002, DAS-003.
- **What it does:** The studio does not measure ability; it feeds fixed numbers to the engine. This entry records which.
- **Rules and edge cases:**
  1. Verified in the studio: pre test score is 85 for the right option and 20 for a wrong one, and 25 before any answer; post test score is 90 right, 40 wrong, and (pre + 15) before any answer; each transfer probe is 100 right and 25 wrong, and 60 when none was answered.
  2. Verified: these are fixed constants in the component, so a learner who guesses right gets 85 and the same engine output as one who has mastered the topic; the single question per phase gives only 2 possible scores per phase.
  3. Verified: before any answer the screen already shows numbers (adl 25, pdl 40, transfer 60) computed from defaults, so a fresh page shows a ZPD bandwidth of 15 points for a learner who did nothing. Fix: show 'No data yet' until the pre test is submitted.
  4. Verified `calculateZpdMetrics`: adl = pre clamped 0..100; pdl = post clamped to be at least adl; bandwidth = pdl - adl; Budoff gain LPS = (pdl - adl) / (100 - adl), 1.0 when adl is 100; prompt efficiency = 1 - hints/5 (hints clamped 0..5); transfer autonomy = mean transfer / 100, or 0.5 when no scores; CMI = ((pdl - adl) / (1 + 1+2+...+hints)) times (0.5 + 0.5 transfer), divided by 15 and clamped to 1.
  5. Verified: decay rate comes from the log of the first hint time over the last hint time when 2 or more hints were used (clamped -1 to 2), else 0.8 times efficiency; with 1 hint the value is not measured but estimated, and the screen does not say so.
  6. Verified typology cut points: adl at least 75 is high achiever; else LPS at least 0.45 high potential gainer; else LPS at least 0.18 moderate gainer; else emerging learner. Frustration horizon = pdl + max(8, 0.4 (100 - pdl)), capped at 100.
  7. Verified: the divisor 15 in the CMI and the cut points 0.45 and 0.18 are constants in the engine; the code names Budoff, Feuerstein, Campione and Brown, and Sternberg as grounds, which are claims in repo text and are unverified here.
  8. Rule: the screen says 'Estimate from one question per phase, not a test result' beside the typology, and never uses the typology word as a label for the person in saved data.
- **Data:** `ZpdMetrics {actualDevelopmentalLevel, potentialDevelopmentalLevel, zpdBandwidth, learningPotentialScore, cognitiveModifiabilityIndex, promptEfficiencyScore, transferAutonomyScore, promptsConsumedCount, scaffoldingDecayRate, typology, typologyDescription, frustrationHorizon}`; numbers rounded to 1 to 3 decimals.
- **API and events:** `calculateZpdMetrics(pre, post, hints, transferScores, promptEvents)` (exists); `GET` and `POST /api/zpd` (named in the existing test, not read here).
- **UI:** Shown by the studio and `DynamicAssessmentHUD`.
- **Repo placement:** packages/core/src/dynamic-assessment/zpd-engine.ts (exists)
- **Dependencies:** DAS-002
- **Acceptance:**
  - [ ] pre 20, post 90, 0 hints, transfer [100] gives bandwidth 70 and LPS 0.875.
  - [ ] pre 85 and post 90 gives LPS 0.333 and typology high achiever (adl at least 75).
  - [ ] No answers shows 'No data yet' instead of numbers.
  - [ ] pre 100 gives LPS 1.0.
  - [ ] The estimate note is visible beside the typology.
- **Test plan:** Tests (new, `packages/core/tests/zpd-engine.test.ts`; the web test `zpd-studio-integration.test.ts` renders the studio and calls the API but no engine arithmetic was seen): `lps_20_90_is_0_875` ((90-20)/80), `lps_pre_100_is_1`, `pdl_never_below_adl` (pre 80, post 60 gives pdl 80), `hints_clamped_5` (7 hints gives efficiency 0), `efficiency_2_hints_0_6`, `cmi_0_hints_20_90_transfer_100` (70/1 times 1 = 70, over 15 clamps to 1), `cmi_3_hints_weights_6` (divisor 7), `transfer_empty_gives_0_5`, `decay_two_hints_log_ratio` (4000 ms and 1000 ms gives 1.39), `decay_one_hint_uses_efficiency` (3 hints gives 0.32), `typology_cut_points` (LPS 0.45, 0.18 and adl 75 boundaries), `frustration_horizon_pdl_90_gives_100`, `no_answers_shows_no_data` (fails today).
- **Sources:** `apps/web/src/components/DynamicAssessmentStudio.tsx` (lines 1 to 200 and 1055 to 1075, plus greps over the 1140 lines), `packages/core/src/dynamic-assessment/zpd-engine.ts` (lines 225 to 375), `apps/web/app/zpd/page.tsx` and the test names in `apps/web/tests/zpd-studio-integration.test.ts` (read).
- **Baseline:** `[x]` the engine and its formulas exist (verified by reading, not run); fixed scores, the no data state, the estimate note and the engine tests are `[ ]`; the claimed research grounds are unverified.
- **Arabic and RTL:** Typology text, labels and the note need Arabic; numbers use the chosen digits.

### DAS-002 Studio flow, state and the export button

- **Parent / sub-features:** DAS-001.
- **What it does:** What the studio keeps, loses and claims.
- **Rules and edge cases:**
  1. Verified: the studio has 4 tabs (sandwich workbench, ZPD radar, transfer crucible, FSRS deck), a scenario selector with `CANONICAL_ZPD_SCENARIOS` (35 `id: '` lines in the content file; the on screen count is the array length), and a 3 step sandwich: pre test, mediated with up to 5 graduated hint tiers, post test.
  2. Verified: all state is React state in the component (answers, revealed prompts, hint events, flipped card); nothing is saved, so a reload or a scenario change loses it; picking another scenario calls the full reset and returns to step 1 with no confirm.
  3. Verified: hint tier reveal is capped at 5; each reveal records the tier, the time stamp and the milliseconds since the last reveal, and the first reveal's time counts from page load or reset, so thinking time before the first hint is part of it.
  4. Verified defect by reading, not run: the button 'Export Deck to Review Queue' only sets a local flag `deckExported`; it makes no network call and writes no cards, yet the screen then says 'Successfully synchronized N mediated review cards into your ...' and the button reads 'Deck Synchronized with FSRS'. The message is false. Fix: either call the real card create path and show the real count, or rename the button to 'Preview deck' and remove the claim.
  5. Verified: `generateFSRSZpdDeck` builds cards from the scenario and metrics; the first card's stability is 3.5 days times (0.8 + 0.4 LPS + 0.3 transfer autonomy) and difficulty 5.5; these day values are proposals of the repo, not tested against real review data (unverified).
  6. Rule: the scenario change asks 'Discard this session?' when any answer exists.
  7. Rule: the export button creates cards through the existing card create route, one request per card or one batch, shows the real result ('Added 4 cards, 1 failed'), and is not disabled after success so a failed card can be retried.
  8. Rule: save a finished session summary (scores, hints used, typology date) locally so the learner can compare 2 sessions (proposal).
- **Data:** Component state only today; proposed local `zpdSessions` at most 50 `{scenarioId, at, adl, pdl, hints}`.
- **API and events:** `getGraduatedPromptAtTier(problem, tier)`, `generateFSRSZpdDeck` (exist); a card create call (proposal, not checked here).
- **UI:** Tabs, scenario grid (44 px min height), step panels, hint reveal button, export button, success panel.
- **Repo placement:** apps/web/src/components/DynamicAssessmentStudio.tsx (exists)
- **Dependencies:** DAS-001, DAS-003
- **Acceptance:**
  - [ ] The export button either creates real cards and reports the real count, or is a preview with no sync claim.
  - [ ] Changing scenario with answers asks for confirmation.
  - [ ] Hint tier 6 cannot be revealed.
  - [ ] A finished session is listed with its date.
  - [ ] The success text names the count the server accepted.
- **Test plan:** Tests (new): `export_calls_create_cards` (fails today: no call is made), `export_success_text_uses_real_count`, `export_partial_failure_shows_failed_count`, `export_retry_after_failure`, `scenario_change_confirms_when_dirty`, `scenario_change_no_prompt_when_clean`, `hint_cap_5`, `hint_event_records_ms_since_last`, `first_hint_time_from_reset`, `reload_loses_state_documented`, `deck_first_card_stability_3_5_when_multiplier_1`. Existing test names seen: 'renders DynamicAssessmentStudio with tabs, scenario buttons, and interactive controls' and the GET and POST `/api/zpd` checks.
- **Sources:** `apps/web/src/components/DynamicAssessmentStudio.tsx` (lines 1 to 200 and 1055 to 1075, plus greps over the 1140 lines), `packages/core/src/dynamic-assessment/zpd-engine.ts` (lines 225 to 375), `apps/web/app/zpd/page.tsx` and the test names in `apps/web/tests/zpd-studio-integration.test.ts` (read).
- **Baseline:** `[~]` tabs, scenarios, the 3 steps, 5 hint tiers and deck generation exist (verified); real export, confirm on change, saved sessions are `[ ]`; the export claim is false today (by reading).
- **Arabic and RTL:** All studio text is English in the component; it needs Arabic text; scenario content is English (unverified for other languages).

### DAS-003 Keyboard and screen reader gaps in the studio

- **Parent / sub-features:** DAS-002.
- **What it does:** How the studio works without a mouse or screen, from a read of the file.
- **Rules and edge cases:**
  1. Verified by grep: 0 `aria-` attributes in all 1140 lines; 18 button elements and 19 `onClick` handlers; answer options are buttons without `aria-pressed`, so the chosen answer, the right answer and the wrong answer are shown only by color and icon.
  2. Verified: the reveal of a new hint, the result of a submitted answer and the metrics change are not in a live region (the file imports no announcer), so a screen reader user does not hear that a hint appeared or whether an answer was right.
  3. Verified: the scenario buttons have 44 px minimum height; the selected scenario is shown by border color and ring only, not by `aria-pressed` or `aria-current`.
  4. Verified: the tabs come from the shared `Tabs` component (its own keyboard behavior was not read for this entry; unverified).
  5. Verified: the page also uses a scroll reveal gated by `motionOK()` (see `app/zpd/page.tsx`), which is correct for reduced motion.
  6. Rule: answer options are a radio group (`role=radiogroup`, each `role=radio` with `aria-checked`) with arrow key movement; after submit each option adds visible text 'Correct' or 'Not correct' and the chosen one is marked.
  7. Rule: after a submit, a reveal or a step change one polite message is announced: 'Hint 2 of 5 shown', 'Correct', 'Not correct, the answer is ...', 'Step 2 of 3: mediated'.
  8. Rule: the selected scenario has `aria-pressed` true; its title is the accessible name.
  9. Rule: charts in the radar tab have a text table with the same numbers (adl, pdl, bandwidth, LPS, CMI).
- **Data:** No stored data.
- **API and events:** `announce` from the shared announcer (exists).
- **UI:** Radio groups, announcements, text table for the radar.
- **Repo placement:** apps/web/src/components/DynamicAssessmentStudio.tsx (exists)
- **Dependencies:** DAS-002
- **Acceptance:**
  - [ ] A keyboard user can choose an option with arrows and submit with Enter.
  - [ ] After submit the result is announced and shown as text.
  - [ ] The selected scenario has `aria-pressed`.
  - [ ] The radar numbers are available as a table.
  - [ ] The count of `aria-` attributes in the file is above 0 and a test checks key ones.
- **Test plan:** Tests (new): `options_are_radiogroup`, `arrow_moves_option`, `submit_with_enter`, `result_text_correct_not_color_only`, `hint_reveal_announced_hint_2_of_5`, `step_change_announced`, `scenario_aria_pressed`, `radar_table_matches_metrics` (adl, pdl, LPS values equal), `aria_attribute_count_ratchet` (baseline 0), `reduced_motion_page_reveal_static`.
- **Sources:** `apps/web/src/components/DynamicAssessmentStudio.tsx` (lines 1 to 200 and 1055 to 1075, plus greps over the 1140 lines), `packages/core/src/dynamic-assessment/zpd-engine.ts` (lines 225 to 375), `apps/web/app/zpd/page.tsx` and the test names in `apps/web/tests/zpd-studio-integration.test.ts` (read).
- **Baseline:** `[ ]` the aria wiring, announcements and radar table (0 `aria-` in the file, verified by grep); the 44 px buttons and the gated page reveal exist (verified).
- **Arabic and RTL:** Announcements and labels need Arabic; the option letters and numbers use the chosen digits; the radar axis labels are text in the table too.
