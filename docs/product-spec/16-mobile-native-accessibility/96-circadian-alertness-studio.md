# 16.96 Circadian alertness studio

**Status:** reachable - `apps/web/app/physiology/page.tsx` exists and the import graph reaches it; `packages/core/tests/circadian-alertness.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the circadian alertness studio on the physiology page, read from `alertness.ts`, the binaural presets and the studio. Test files exist by name. Numbers come from a Python port of the formulas, not the repo runner. By reading and calculation: the default curve has no peak zone, the wind down label is rarely reached, and the planner sync button ignores the peak window. The cited research is unverified.

### CAS-001 Alertness curve and cognitive windows: what it really outputs

- **Parent / sub-features:** CAS-000 circadian alertness studio. Children CAS-002, CAS-003.
- **What it does:** The 24 hour curve, the labels and the windows, with four mismatches found by calculation.
- **Rules and edge cases:**
  1. Verified formula in `simulateCircadianAlertness`: sleep hours (between bedtime and wake) score 10 with zone 'sleep'; other hours score drive - pressure - dip, where drive = 25 x sin((shifted hour - 9) / 24 x 2 pi) + 65, pressure = min(35, 2.2 x hours since waking), dip penalty 15 when 6 to 8 hours after waking; the result is rounded and clamped to 15 to 100; the chronotype shift is -2 hours for a lark, +3 for an owl, 0 otherwise.
  2. Verified zones: 'peak' at 75 or more; else 'dip' when in the dip hours or under 45; else 'wind_down' from 2 hours before bedtime; else 'optimal'.
  3. Worked values for the default (intermediate, wake 7, bed 23), by the Python port: hour 8 is 56, 10 is 65, 11 is 69, 12 is 72, 13 is 58 (dip), 14 is 59 (dip), 16 is 69, 18 is 58, 20 is 43, 21 is 34, 22 is 26.
  4. Defect by calculation: with the default schedule no hour reaches 75, so the 'peak' zone never appears; over wake hours 4 to 10 and bedtimes 21, 22, 23, 0 and 1 the highest values were 85 for a lark, 80 for intermediate and 72 for an owl, so an owl never sees a 'peak' zone at all, and the studio's headline 'Current State: PEAK' is rare while the window called 'working memory peak' (hours 10 to 13 by default) shows as 'optimal'.
  5. Defect by calculation: hours 20 to 22 score under 45 and are labeled 'dip', so the 'wind down' label (passive review, journaling) is reached only in a few cases (12 of 280 hours for intermediate across the schedules above, 1 for a lark); the user is told 'low load tasks' at 20:00 instead of the wind down advice.
  6. Defect by calculation: the dip zone in the curve is wake + 6 to wake + 8 (hours 13 to 15 for wake 7), but the dip window is wake + 6.5 to wake + 8.5 rounded (JavaScript rounds .5 up): 14 to 16; the curve and the window disagree by one hour; the dip window also ignores the chronotype shift while the other two windows apply it.
  7. Defect by reading, not run: the wind down test uses `h >= (bedtime - 2 + 24) % 24`; for a bedtime of 1 (after midnight) the start is 23, so hour 0 (one hour before bed) is not wind down, and with the 15 floor the result is 'dip'; if bedtime equals wake no hour is a sleep hour at all.
  8. Verified: windows are rounded to whole hours and wrap with modulo 24, so a window can read 22 to 1; the descriptions cite published studies (Schmidt 2007, Wieth and Zacks 2011, Rasch and Born 2013 and more); those citations are repo claims and unverified here.
  9. Rule: all numbers on screen are labeled 'a model, not a measurement of you'; no medical claim, no diagnosis.
  10. Rule: use the same hour set for the dip zone and the dip window (wake + 6 to wake + 8 inclusive) and apply the chronotype shift to both (proposal).
  11. Rule: wind down is tested before the low score label for the last 2 hours before bed (proposal), and the peak cut is relative: the top 4 hours of the waking curve are 'peak' when the max is under 75 (proposal).
  12. Rule: wake and bed inputs reject equal values and show 'Bedtime and wake time must differ'.
- **Data:** `HourlyAlertnessPoint {hour, alertness, zone, recommendedActivity}`, `CognitiveWindows`, `CircadianSimulationResult`; inputs `chronotype`, `wakeHour`, `bedtimeHour`.
- **API and events:** `simulateCircadianAlertness(chronotype, wakeHour, bedtimeHour)` (exists, pure).
- **UI:** Chronotype buttons, hour pickers, the curve, window cards, the live state banner (shows the real hour after mount only).
- **Repo placement:** packages/core/src/circadian/alertness.ts, apps/web/src/components/CircadianAlertnessStudio.tsx (exist)
- **Dependencies:** CAS-002, CAS-003
- **Acceptance:**
  - [ ] The default schedule shows at least 3 hours in the 'peak' zone, or the page says it has none.
  - [ ] The dip hours in the curve and in the dip window are the same.
  - [ ] Hours 21 and 22 on the default schedule are 'wind down'.
  - [ ] Bedtime 1 marks hour 0 as wind down.
  - [ ] Equal wake and bed times are refused.
  - [ ] The page says the curve is a model.
- **Test plan:** Tests (core; the existing file has cases for the 24 hour curve with chronotype shift and for caffeine; new names): `default_hour_10_is_65`, `default_hour_12_is_72`, `default_hour_21_is_34`, `default_curve_has_no_peak_documented_today`, `owl_never_peak_documented_today`, `dip_curve_hours_13_14_15`, `dip_window_14_16_documented_mismatch`, `dip_window_matches_curve` (fails today), `wind_down_hours_21_22` (fails today), `bedtime_1_hour_0_wind_down` (fails today), `equal_wake_bed_refused` (fails today), `windows_wrap_modulo_24`, `sleep_hours_score_10`, `floor_15_awake`; web: `live_banner_null_before_mount`, `model_disclaimer_present`.
- **Sources:** `packages/core/src/circadian/alertness.ts` (all 218 lines), `packages/core/src/circadian/index.ts` (lines 118 to 160), `apps/web/src/components/CircadianAlertnessStudio.tsx` (lines 1 to 262 and 765 to 800), `apps/web/app/physiology/page.tsx` (lines 135 to 160) and test names in `packages/core/tests/circadian-alertness.test.ts`; numeric examples below come from a Python port of the formulas run here, not from the repo test runner.
- **Baseline:** `[x]` the simulator and basic tests exist (verified by reading; numbers from a port, not the repo runner); the zone and window mismatches, relative peak, input guard and disclaimer are `[ ]`; the cited research is unverified.
- **Arabic and RTL:** Activity texts and window descriptions are English with citations; hour labels need Arabic digits and the 12 or 24 hour choice.

### CAS-002 Caffeine decay model and the bedtime risk

- **Parent / sub-features:** CAS-001.
- **What it does:** The caffeine numbers, with the one day wrap that understates daily use.
- **Rules and edge cases:**
  1. Verified: `simulateCaffeineDecay` computes for each hour of the day the sum over doses of dose x 0.5 ^ (elapsed hours / 5.5), where elapsed is the hours since the dose, wrapping once through midnight (a dose at hour 14 seen at hour 13 counts as 23 hours old); the half life is a parameter with default 5.5 hours.
  2. Worked values (Python port): the studio's default doses, 120 mg at 8 and 65 mg at 13, leave 36.6 mg at bedtime 23 (risk 'moderate', since 25 to 75), 13.3 mg at hour 7 and 76.1 mg at hour 12; a single 200 mg at 14 leaves 64.3 mg at 23 and 73.0 mg at 22.
  3. Verified risk cuts: under 25 mg minimal, 25 to 75 moderate, over 75 high; the cutoff hour is bedtime - 9 modulo 24 (the comment says 8 to 10 hours); the explanation texts cite sleep stage effects as facts (unverified).
  4. Defect by reading, not run: the model treats the day as one cycle with each dose counted at most once, so a user who has the same doses every day carries over a steady state that is not counted: the 8:00 dose of the day before is counted at hour 7 (23 hours old, 120 x 0.5 ^ (23 / 5.5) = 6.6 mg) but earlier days are not; the true steady state is larger (a standard geometric sum, not run here), so the bedtime numbers are low for daily drinkers.
  5. Defect by reading, not run: the dose list accepts any `mg` and `hour`; the number input has no stated maximum in the lines read, and a negative or huge value flows into the sum; the sorted list also re sorts the user's order on every add.
  6. Verified: the presets are Espresso 65 mg, Filter Coffee 120 mg, Matcha or Green Tea 40 mg, Energy Drink 160 mg; the preset adds a dose at the current hour (the real clock, set after mount) and the sums use those values as facts; the amounts are rough and unverified.
  7. Verified: a recommended cutoff is shown and nothing blocks the user; nothing is stored or sent.
  8. Rule: carry over the previous day (a toggle 'I drink this every day') by summing the 24 hour periods until the term is under 0.1 mg (proposal), and label the result 'estimate'.
  9. Rule: dose mg is limited to 10 to 400 and hour to 0 to 23; a cap of 12 doses.
  10. Rule: the page states it is not medical advice and that people clear caffeine at different speeds (half life 3 to 7 hours is a common range in popular sources, unverified; the half life is adjustable 3 to 8 hours).
- **Data:** `CaffeineDose {mg, hour}`, `CaffeineSimulationResult {hourlyRemainingMg[24], bedtimeRemainingMg, sleepDisruptionRisk, disruptionExplanation, recommendedCutoffHour}`; proposed half life input.
- **API and events:** `simulateCaffeineDecay(doses, bedtimeHour, halfLifeHours)` (exists).
- **UI:** Preset buttons, custom dose fields, dose list with remove, risk badge, cutoff hour.
- **Repo placement:** packages/core/src/circadian/alertness.ts, apps/web/src/components/CircadianAlertnessStudio.tsx (exist)
- **Dependencies:** CAS-001
- **Acceptance:**
  - [ ] The default doses show 36.6 mg and 'moderate' at bedtime 23.
  - [ ] A single 200 mg at 14 shows 64.3 mg at 23.
  - [ ] The every day toggle raises the bedtime amount for the default doses.
  - [ ] A dose of 5000 mg is refused.
  - [ ] The half life can be changed within 3 to 8 hours.
  - [ ] The page says the numbers are an estimate and not medical advice.
- **Test plan:** Tests (core; existing cases cover clearance and risk levels; new names): `default_doses_bedtime_36_6`, `default_doses_hour_12_76_1`, `single_200_at_14_bedtime_64_3`, `elapsed_wraps_once_23_hours`, `risk_24_9_minimal`, `risk_25_moderate`, `risk_75_moderate`, `risk_75_1_high`, `cutoff_bedtime_23_is_14`, `cutoff_bedtime_5_is_20`, `half_life_param_changes_result`, `daily_carry_over_larger_than_single_day` (fails today), `dose_mg_5000_refused` (fails today), `dose_cap_12`; web: `preset_adds_at_current_hour`, `remove_dose`.
- **Sources:** `packages/core/src/circadian/alertness.ts` (all 218 lines), `packages/core/src/circadian/index.ts` (lines 118 to 160), `apps/web/src/components/CircadianAlertnessStudio.tsx` (lines 1 to 262 and 765 to 800), `apps/web/app/physiology/page.tsx` (lines 135 to 160) and test names in `packages/core/tests/circadian-alertness.test.ts`; numeric examples below come from a Python port of the formulas run here, not from the repo test runner.
- **Baseline:** `[x]` the decay function, risk labels and tests exist (verified by reading; values from a port); the daily carry over, input limits, half life control and disclaimer are `[ ]`; amounts and the sleep claims are unverified.
- **Arabic and RTL:** Preset names, explanations and the disclaimer need Arabic; numbers use the chosen digits.

### CAS-003 Binaural audio and the planner sync that does not sync

- **Parent / sub-features:** CAS-001, CAS-002.
- **What it does:** What the audio part does, and what the 'Sync with Study Planner' button really does.
- **Rules and edge cases:**
  1. Verified: three modes exist: 40 Hz gamma (left 200 Hz, right 240 Hz), 10 Hz alpha (210 and 220) and delta (100 and 102.5, a beat of 2.5 Hz although the mode id says 2 Hz and the button text names the left and right values); the presets table in the core file names it '2.5Hz Delta Sleep'; the id 'delta_2hz' is therefore wrong by 0.5.
  2. Verified in the studio: starting a mode stops any current sound, creates an audio context, two sine oscillators, a channel merger (left and right) and a gain set to the volume (default 0.3); the volume slider runs 0.05 to 0.8 in steps of 0.05 and has a label for screen readers; the stop button closes the context; cleanup runs when the component unmounts.
  3. Verified: the studio creates its own audio context here and does not use the app's shared audio graph; elsewhere in the repo a shared context exists (`audio-graph`), and browsers limit concurrent contexts (a comment in `audio-engine.ts` says so); the context is not resumed after creation, so a suspended context would be silent (by reading, not run).
  4. Verified: binaural beats only work on headphones (a stereo split is needed); nothing on the screen in the lines read tells the user to use headphones; the claims about focus, flow and sleep effects (the repo cites Herrmann 2001) are unverified here and the evidence for them is mixed (general knowledge, not checked).
  5. Verified: the 40 Hz mode puts a 240 Hz tone against a 200 Hz tone: fine for a test but a long listening session at the top volume 0.8 is loud; no time limit exists and nothing stops the sound when the tab is hidden.
  6. Defect by reading, not run: `onSyncWithPlanner` is called with the working memory window, but the physiology page passes `() => router.push('/planner')`, which ignores the arguments, so the button only navigates and nothing about the peak hours reaches the planner; the label 'Sync' promises more.
  7. Rule: show 'Use headphones. This does not work on speakers.' before the first start, and a one time note 'Effects on focus and sleep are not proven'.
  8. Rule: cap the session at 60 minutes with a fade over 5 seconds, stop on hidden tab after 30 seconds, resume only on press (proposal); maximum volume 0.5 by default (proposal).
  9. Rule: rename the id to delta_2_5hz in a compatible way (keep a reader for the old id).
  10. Rule: use the shared audio context and resume it inside the click.
  11. Rule: 'Sync with Study Planner' saves the peak window (start, end) as a planner preference with a confirmation 'Peak hours 10:00 to 13:00 saved', or is renamed 'Open planner'; the planner reads that value (proposal, depends on the planner area).
- **Data:** `BinauralChannelFrequencies {carrierLeft, carrierRight, beatDelta, mode}`; proposed planner preference `peakWindow {start, end}`.
- **API and events:** `getBinauralFrequencies(mode)` (exists), Web Audio API, `onSyncWithPlanner({start, end})` (exists, ignored by the page).
- **UI:** Three mode cards, stop button, volume slider, headphone notice, sync button.
- **Repo placement:** packages/core/src/circadian/index.ts, apps/web/src/components/CircadianAlertnessStudio.tsx, apps/web/app/physiology/page.tsx (exist)
- **Dependencies:** CAS-001, CAS-002
- **Acceptance:**
  - [ ] A headphone notice shows before the first start.
  - [ ] The session stops at 60 minutes after a 5 second fade.
  - [ ] The sync button stores the peak window or is called Open planner.
  - [ ] The delta mode id and name agree.
  - [ ] The audio context is the shared one and is resumed on the click.
  - [ ] Hiding the tab stops the sound after 30 seconds.
- **Test plan:** Tests (core: the existing file does not cover binaural presets; new names): `gamma_left_200_right_240_beat_40`, `alpha_210_220_beat_10`, `delta_100_102_5_beat_2_5`, `none_returns_zero`, `delta_id_name_consistent` (fails today); web: `volume_range_0_05_to_0_8`, `stop_closes_context`, `unmount_stops_audio`, `headphone_notice_before_start` (fails today), `session_cap_60_min_fade_5s`, `hidden_tab_stops_after_30s`, `sync_passes_window_to_planner` (fails today), `suspended_context_resumed_on_click`, `none_mode_no_oscillators`.
- **Sources:** `packages/core/src/circadian/alertness.ts` (all 218 lines), `packages/core/src/circadian/index.ts` (lines 118 to 160), `apps/web/src/components/CircadianAlertnessStudio.tsx` (lines 1 to 262 and 765 to 800), `apps/web/app/physiology/page.tsx` (lines 135 to 160) and test names in `packages/core/tests/circadian-alertness.test.ts`; numeric examples below come from a Python port of the formulas run here, not from the repo test runner.
- **Baseline:** `[~]` the preset frequencies, two channel playback, volume and cleanup exist (verified by reading, not run); the headphone notice, limits, shared context, id fix and a real sync are `[ ]`; the effect claims are unverified.
- **Arabic and RTL:** Mode names and notices need Arabic; the stereo channels are physical left and right and do not mirror in a right to left layout (state this in the help text).
