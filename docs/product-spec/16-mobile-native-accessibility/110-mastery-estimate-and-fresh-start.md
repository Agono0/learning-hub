# 16.110 Mastery estimate and fresh start

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/bkt.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries add observed edge behavior for the mastery estimate (bkt.ts) and the fresh start nudge (freshStart.ts), by running copies of the real code. Observed defects: an estimate of exactly 1 can not fall, NaN and out of range values spread, an invalid date throws, the day flips at 02:00 or 03:00 in Cairo, Infinity window counts every old streak.

### BKX-001 Mastery estimate: what the update does at the edges

- **Parent / sub-features:** BKX-000 skill mastery estimate. Child BKX-002.
- **What it does:** The one step update of the chance that a skill is known, and the checks that turn it into mastered and unlock decisions.
- **Rules and edge cases:**
  1. Observed: with the default parameters (start 0.1, learn 0.15, guess 0.2, slip 0.1) a run of correct answers gives 0.433, 0.809, 0.958: the estimate passes 0.95 on the third answer; ten wrong answers in a row from 0.1 give 0.171 (the learning term lifts it a little each time), and alternating right and wrong for ten answers gives 0.406.
  2. Observed: one wrong answer from 0.5 gives 0.2444.
  3. Observed defect: an estimate of exactly 1 can never fall (a wrong answer from 1 returns 1.000) and an estimate of 0 with a correct answer returns only 0.15 (the learning term), so a skill marked fully known stays known whatever the learner does next; the rows that store the estimate must never be set to exactly 1 (the page that uses it was not read for clamping).
  4. Observed defect: the update does not check its input. `NaN` gives `NaN`; a negative value gives 2.7 for a correct answer (outside 0 to 1); 1.5 gives 1.5 for a correct answer and 1.068 for a mixed case, so one bad stored value spreads out of range; a parameter set with guess 0 and slip 0 divides zero by zero and gives `NaN`.
  5. Verified: `isMastered(pKnown, attempts, minAttempts = 5)` needs 0.95 and 5 answers; observed: (0.95, 5) true, (0.949, 9) false, (0.99, 4) false, (0.99, 5) true, (NaN, 9) false; so the third answer in a perfect run is not enough, the learner needs two more.
  6. Observed: `unlockProbability` returns 0 at 0.4 and 0.5, about 0.5 at 0.725 (0.49999999999999994, so not exactly 0.5), 1 at 0.95 and above and `NaN` for `NaN`; the ramp is linear, so 0.6 gives 0.22.
  7. Rule: the update clamps the input to the range 0.001 to 0.999 and refuses `NaN` (the previous value is kept); the result is clamped to the same range, so no skill is ever certain and a recovery after a run of slips is possible.
  8. Rule: parameters must satisfy 0 < guess < 0.5, 0 < slip < 0.5, 0 < learn < 1, so the division cannot be zero; invalid parameters fall back to the defaults and the call is logged once.
  9. Rule: `isMastered` also needs the last 3 answers to include at least 2 correct (proposal), so a skill reached by an early lucky run is rechecked; the 5 answer minimum stays.
  10. Rule: the mastery label shown to the learner is a band (`not yet`, `getting there`, `solid`, `mastered`) with the cut points 0.5, 0.8, 0.95 (proposal); the exact number is shown only in a detail view.
- **Data:** Per skill: `p_known` (real, 0.001 to 0.999), `attempts` (integer), `last_answers` (the last 3 outcomes; proposal, migration 091 placeholder). The four parameters are constants in code, not stored.
- **API and events:** `bktUpdate`, `isMastered`, `unlockProbability` (exist in core); no route is specified here.
- **UI:** A band label on each skill, a 'needs 2 more answers' line when the estimate is high but attempts are under 5, and a detail view with the number.
- **Repo placement:** packages/core/src/bkt.ts (exists); tests packages/core/tests/bkt.test.ts (exists, covered by 26/138)
- **Dependencies:** BKX-002
- **Acceptance:**
  - [ ] Three correct answers from 0.1 give 0.958 and `isMastered` is false until the fifth answer.
  - [ ] `bktUpdate(NaN, true)` returns the input unchanged.
  - [ ] `bktUpdate(1, false)` returns a value below 1.
  - [ ] `bktUpdate(0.5, false)` is 0.2444 to four places.
  - [ ] Parameters with guess 0 are replaced by the defaults.
  - [ ] `unlockProbability(0.6)` is 0.22 to two places.
- **Test plan:** Tests (core): `ten_wrong_from_0_1_is_0_171`, `three_correct_gives_0_433_0_809_0_958`, `one_wrong_from_0_5_is_0_2444`, `wrong_from_1_stays_1_today` (documents), `wrong_from_1_falls` (fails today), `correct_from_0_gives_0_15_today` (documents), `nan_input_gives_nan_today` (documents), `nan_input_keeps_previous` (fails today), `negative_input_gives_2_7_today` (documents), `negative_input_clamped` (fails today), `guess_0_slip_0_gives_nan_today` (documents), `invalid_params_fall_back` (fails today), `is_mastered_0_95_with_5`, `is_mastered_0_99_with_4_false`, `is_mastered_nan_false`, `unlock_ramp_0_6_is_0_22`, `unlock_at_0_95_is_1`, `unlock_nan_is_nan_today` (documents), `unlock_nan_is_0` (fails today).
- **Sources:** `packages/core/src/bkt.ts` and `packages/core/src/freshStart.ts` (both read in full) and `apps/web/app/page.tsx` (lines 18, 160 to 161 and 228: the dashboard's use of the fresh start); outputs below were observed by running a copy of the two modules with `dayKey` and the mastery constant (0.95, from `types.ts` line 210) stubbed in (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner). Files 25/235, 26/138, 26/152 and 06/408 already cover these modules in general terms; these entries add only observed edge behavior. The header comments name a 2014 study and BKT literature; those are repo text, unverified, not used as sources.
- **Baseline:** `[x]` the update, `isMastered`, `unlockProbability`, the defaults and the 0.95 gate exist (read, run); input clamping, parameter checks, a recent answers check and band labels are `[ ]`; observed defects: 1 can not fall, NaN and out of range values spread, degenerate parameters give NaN.
- **Arabic and RTL:** Band labels and the 'needs more answers' line are translated; the number in the detail view uses the learner's digit setting.

### BKX-002 The estimate in use: promoting, unlocking and what a stored value can break

- **Parent / sub-features:** BKX-001.
- **What it does:** How the mastery numbers feed unlock decisions and which stored values would stall them.
- **Rules and edge cases:**
  1. Verified (read in the module comment): `unlockProbability` is meant for the dependency graph gating, so a skill's dependents open when its estimate rises from 0.5 to 0.95; the function itself returns 0 below 0.5, so a skill at 0.45 and a skill at 0.05 are the same to the graph.
  2. Observed: a skill that reaches mastery in three correct answers has not passed the five answer gate; the graph (using `unlockProbability` alone) would see 1 at 0.958 after three answers while `isMastered` is false, so the two rules disagree for answers 3 and 4 of a perfect run.
  3. Observed: every update adds the learning term, so even ten wrong answers raise an estimate that started at 0.1 to 0.171; a learner who answers only wrong never falls below the start value, and the label would say 'not yet' with an estimate that went up.
  4. Rule: the graph uses one function: dependents unlock when `isMastered` is true; `unlockProbability` is used only to draw the partial fill of the lock icon.
  5. Rule: a `NaN` or out of range stored estimate is repaired on read to the default 0.1 and counted in a `repaired` field of the response so the cause can be found (no silent hiding).
  6. Rule: after a break of 30 days the estimate is decayed toward the start value by 10 percent of the gap per 30 days (proposal; the repo has no decay), and the learner can ask for a quick check to bring it back.
  7. Rule: a manual 'I know this' sets the estimate to 0.9, not 1 (so a wrong answer can still lower it) and does not meet the 5 answer gate by itself.
- **Data:** Response field `repaired` (integer, count of values fixed on read; proposal). Setting `mastery.decayDays` (default 30; proposal).
- **API and events:** No route read; proposed `GET /api/skills/{id}/mastery` returns `{ pKnown, attempts, band, mastered, unlockFill, repaired }`.
- **UI:** A lock icon with a partial fill, the band label and a 'quick check' action after a long break.
- **Repo placement:** packages/core/src/bkt.ts (exists); a mastery read in the handlers (not read)
- **Dependencies:** BKX-001
- **Acceptance:**
  - [ ] Answers 3 and 4 of a perfect run show a partly filled lock, not an open one.
  - [ ] A stored `NaN` reads as 0.1 and `repaired` is 1.
  - [ ] 'I know this' stores 0.9.
  - [ ] A skill unused for 60 days is closer to 0.1 than before (by 19 percent of the gap).
- **Test plan:** Tests (core and handler): `graph_and_mastered_disagree_at_answer_3_today` (documents), `unlock_uses_is_mastered` (fails today), `all_wrong_never_below_start_today` (documents), `nan_repaired_on_read` (fails today), `i_know_this_sets_0_9`, `decay_60_days_is_19_percent_of_gap` (proposal), `quick_check_after_break`.
- **Sources:** `packages/core/src/bkt.ts` and `packages/core/src/freshStart.ts` (both read in full) and `apps/web/app/page.tsx` (lines 18, 160 to 161 and 228: the dashboard's use of the fresh start); outputs below were observed by running a copy of the two modules with `dayKey` and the mastery constant (0.95, from `types.ts` line 210) stubbed in (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner). Files 25/235, 26/138, 26/152 and 06/408 already cover these modules in general terms; these entries add only observed edge behavior. The header comments name a 2014 study and BKT literature; those are repo text, unverified, not used as sources.
- **Baseline:** `[~]` the unlock ramp and the mastery gate exist as separate functions (read, run); one unlock rule, repair on read, decay and a manual 'I know this' are `[ ]`; the graph code that calls them was not read.
- **Arabic and RTL:** The lock fill is not mirrored (it fills clockwise from the top in both directions); labels are translated.

### FSN-001 Fresh start dates: which landmark wins and where the day is cut

- **Parent / sub-features:** FSN-000 fresh start nudge. Child FSN-002.
- **What it does:** Which clean slate day the dashboard offers and the rules for a day that depends on a time zone and a bad date.
- **Rules and edge cases:**
  1. Observed (UTC dates): 2026-11-30 (a Monday) returns itself with the Monday label; 2026-12-01 returns itself with the month label; 2026-12-02 returns 2026-12-07 (Monday); 2026-12-31 returns 2027-01-01 with the year label; 2027-01-01 returns itself with the year label; 2026-11-29 returns 2026-11-30; 2026-12-28 (a Monday) returns itself.
  2. Verified: when the first of the month or January 1 is also a Monday the bigger landmark wins (year over month over week), because the candidates are listed that way and sorted by time with a stable sort.
  3. Observed defect: an invalid date throws `RangeError: Invalid time value` (from the day key formatter); the dashboard passes `new Date()`, so only a bad clock or a test value reaches it, but nothing catches it.
  4. Verified: the days are UTC, so for a learner in Cairo (UTC plus 2, or plus 3 in summer) the landmark flips at 02:00 or 03:00 local time, not at midnight. Observed: 2026-12-27 at 23:30 UTC is already Monday 28 in Cairo, but the code sees a Sunday and returns Monday the 28th as the next landmark, so the learner is told Monday is ahead while it is already Monday for them; the UTC rule is stated in the module comment.
  5. Observed: the label strings contain a long dash character (the module's own text); the product copy rule is no long dashes, so the labels are replaced by two parts, a short date phrase and the sentence, joined by a colon.
  6. Rule: the landmark is computed on the learner's local day (a `timeZone` argument or the account time zone), so the nudge changes at local midnight; the stored streak day keys stay as they are and are converted for the comparison.
  7. Rule: an invalid date returns `null` and the dashboard shows no nudge.
  8. Rule: the label strings come from translation keys (`freshStart.newWeek`, `freshStart.newMonth`, `freshStart.newYear`) and contain no long dash.
  9. Rule: one nudge only, shown on the dashboard (as today, read at `app/page.tsx` line 228), never a push or a banner on other pages; the learner can hide it for 7 days.
- **Data:** Setting `freshStart.hiddenUntil` (ISO day key, device local; proposal). The account time zone is read from the existing settings (not read here).
- **API and events:** `nextFreshStart(from)` returns `{ date, label }` (exists); proposed `nextFreshStart(from, timeZone)` returning `null` for an invalid date.
- **UI:** A calm one line card on the dashboard with the date and the sentence and a 'hide for a week' link.
- **Repo placement:** packages/core/src/freshStart.ts (exists); apps/web/app/page.tsx (line 160 to 161 uses it)
- **Dependencies:** FSN-002
- **Acceptance:**
  - [ ] 2026-12-02 gives 2026-12-07.
  - [ ] 2027-01-01 gives the year label.
  - [ ] An invalid date gives no nudge and no error.
  - [ ] For Cairo at 2026-12-27 22:30 UTC (Monday 00:30 local) the landmark is today.
  - [ ] No label contains a long dash.
  - [ ] After 'hide for a week' the card is gone for 7 days.
- **Test plan:** Tests (core; the repo has a fresh start test file covered by 26/152): `dec_2_gives_dec_7`, `dec_31_gives_jan_1_year_label`, `jan_1_wins_over_month_and_week`, `first_of_month_wins_over_monday`, `monday_returns_itself`, `invalid_date_throws_today` (documents), `invalid_date_returns_null` (fails today), `cairo_local_midnight_boundary` (fails today), `labels_have_no_long_dash` (fails today), `hide_for_a_week_sets_hidden_until`.
- **Sources:** `packages/core/src/bkt.ts` and `packages/core/src/freshStart.ts` (both read in full) and `apps/web/app/page.tsx` (lines 18, 160 to 161 and 228: the dashboard's use of the fresh start); outputs below were observed by running a copy of the two modules with `dayKey` and the mastery constant (0.95, from `types.ts` line 210) stubbed in (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner). Files 25/235, 26/138, 26/152 and 06/408 already cover these modules in general terms; these entries add only observed edge behavior. The header comments name a 2014 study and BKT literature; those are repo text, unverified, not used as sources.
- **Baseline:** `[x]` the landmark choice, the tie rule, the UTC day rule and the dashboard card exist (read, run); a local day, null on bad input, label keys without long dashes and a hide control are `[ ]`; observed defects: an invalid date throws, the day flips at 02:00 or 03:00 in Cairo, labels contain a long dash.
- **Arabic and RTL:** Labels come from the translations; the date follows the learner's calendar and digit settings; the card text starts at the reading side.

### FSN-002 When a streak counts as recently broken

- **Parent / sub-features:** FSN-001.
- **What it does:** The check that decides whether the nudge shows: a streak that broke between 2 and 7 days ago.
- **Rules and edge cases:**
  1. Observed (today 2026-11-30): last active 2026-11-30 and 2026-11-29 give false (alive), 2026-11-28 gives true (broke yesterday, 2 days gap), 2026-11-23 gives true (7 days), 2026-11-22 gives false (8 days); empty, blank, null and unparseable text give false.
  2. Observed: a last active date with a time part (`2026-11-28T23:59:00Z`) is cut to its first 10 characters and gives true.
  3. Observed: a date that does not exist (`2026-13-45`) gives false without an error; a last active date in the future (`2026-12-05`) gives false.
  4. Observed: `withinDays` of 0 and of -1 give false, and `Infinity` gives true for any broken streak, however old (so a caller that passes a missing number as Infinity shows the nudge for streaks that broke a year ago).
  5. Verified (read): the nudge shows only when the dashboard has no nudge already (`!d.freshStart`) and the streak broke within the window.
  6. Defect (by reading): the gap is counted in UTC days, so a learner who was active at 23:00 local on a day whose UTC day is already the next one can look one day more recent than they are; the same UTC rule as FSN-001.
  7. Rule: the window is an integer from 2 to 30; any other value uses 7.
  8. Rule: the last active date is a day key of the learner's local day (the same change as FSN-001).
  9. Rule: a streak that has never started (no date) gets a different, gentler prompt ('Start a streak today'), not the fresh start line.
- **Data:** No stored field; reads `lastActiveDate` from the streak row (a day key string).
- **API and events:** `streakBrokeWithinDays(lastActiveDate, today, withinDays = 7)` (exists).
- **UI:** The same dashboard card as FSN-001, plus a 'Start a streak today' line for a new learner.
- **Repo placement:** packages/core/src/freshStart.ts (exists)
- **Dependencies:** FSN-001
- **Acceptance:**
  - [ ] The eight day gap shows no nudge, the seven day gap shows one.
  - [ ] `withinDays` Infinity uses 7.
  - [ ] A new learner sees 'Start a streak today'.
  - [ ] A date with a time part gives the same answer as the date alone.
- **Test plan:** Tests (core): `gap_2_true`, `gap_7_true`, `gap_8_false`, `alive_today_false`, `alive_yesterday_false`, `blank_null_garbage_false`, `time_part_cut_to_10_chars`, `impossible_date_false`, `future_date_false`, `within_days_infinity_true_today` (documents), `within_days_clamped_to_7` (fails today), `never_started_gentle_prompt` (fails today).
- **Sources:** `packages/core/src/bkt.ts` and `packages/core/src/freshStart.ts` (both read in full) and `apps/web/app/page.tsx` (lines 18, 160 to 161 and 228: the dashboard's use of the fresh start); outputs below were observed by running a copy of the two modules with `dayKey` and the mastery constant (0.95, from `types.ts` line 210) stubbed in (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner). Files 25/235, 26/138, 26/152 and 06/408 already cover these modules in general terms; these entries add only observed edge behavior. The header comments name a 2014 study and BKT literature; those are repo text, unverified, not used as sources.
- **Baseline:** `[x]` the gap rule and the input handling exist (read, run); a window range check, a local day and a first day prompt are `[ ]`; observed defect: `Infinity` makes every old streak count.
- **Arabic and RTL:** The prompt is translated; dates in the card use the learner's calendar.
