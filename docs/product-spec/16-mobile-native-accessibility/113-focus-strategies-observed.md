# 16.113 Focus strategies observed behavior

**Status:** reachable - `packages/core/src/tasks/focus-modes.ts` exists and the import graph reaches it; `packages/core/tests/tasks-focus-modes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed edge behavior of the pomodoro, flowtime and countdown machine (focus-modes.ts, run as a copy). Observed defects: a long absence needs one call per phase and inflates completed runs, early completion earns 285 minutes outside flowtime, no cap on the earned break, a long estimate fails the machine's own limit, a countdown repeats, a bad stored state throws every tick.

### FMD-001 Catching up after a closed tab: one phase per call and events for work that never happened

- **Parent / sub-features:** FMD-000 focus strategy machine. Children FMD-002, FMD-003.
- **What it does:** How the pomodoro, flowtime and countdown machine behaves when the clock has moved on by hours.
- **Rules and edge cases:**
  1. Verified: the machine moves by wall clock, so a closed tab does not drift; each call to `advanceFocusMode` completes at most one phase and starts the next one from the OLD phase end (not from now), and an unchanged state comes back when now is before the end; at the same instant the call is idempotent (observed: a second call at the same instant gave no events).
  2. Observed: a pomodoro (25 and 5, long break every 4) started and then looked at 3 hours later needs 10 calls to catch up, one phase each (about 10 seconds if the caller ticks every second); it records 5 completed runs, fires 5 `phase_complete` events and 1 `long_break_start`, and ends in a focus phase with 5 minutes left.
  3. Observed: after a 24 hour gap the same machine needs 88 calls, records 44 completed runs and fires 11 long break events; none of those runs were done by the learner: a laptop asleep overnight with a running timer adds 44 completed runs.
  4. Observed: one call after the 3 hour gap gives a break phase that ended 150 minutes ago, so the display shows an expired phase for as long as the caller has not finished catching up, and a notification per event (if the caller sends one) would arrive in a burst.
  5. Observed: the order of events in a normal run is `phase_complete` at each focus end and `phase_complete` plus `long_break_start` at the 4th, 8th and so on; a break end gives no event (the next focus starts silently).
  6. Rule: a call applies all missed phases in one step and returns one summary event `caught_up` with `skippedPhases` and no per phase events; completed runs count only the phases that ended while the page was alive or while the machine was told the learner was active (a heartbeat of the caller, see below).
  7. Rule: when the gap is more than one full cycle (2 hours for the default pomodoro), the machine stops at the current phase boundary and returns to idle with a note 'Timer paused while the app was closed' and does not count the missed runs.
  8. Rule: the phase display never shows a negative time; an expired phase shows 'Ended' until the catch up is applied.
  9. Rule: notifications are sent for the latest phase only, never a burst.
- **Data:** Proposed state fields `lastActiveAtMs` (integer) and `countedRuns` (integer, only active runs); event `caught_up` with `skippedPhases` (integer).
- **API and events:** `advanceFocusMode(state, nowMs)` returns `{ state, events }` (exists in core); the proposed `caught_up` event is added to the event list.
- **UI:** A paused note after a long absence, an 'Ended' label on an expired phase, one notification per catch up.
- **Repo placement:** packages/core/src/tasks/focus-modes.ts (exists)
- **Dependencies:** FMD-002, FMD-003
- **Acceptance:**
  - [ ] After 3 hours away a pomodoro shows one summary and at most the runs the learner was active for.
  - [ ] After 24 hours away the completed run count does not grow by 44.
  - [ ] A single call applies all missed phases.
  - [ ] No negative time is shown.
  - [ ] One notification is sent for a catch up.
  - [ ] A call at the same instant changes nothing.
- **Test plan:** Tests (core): `idempotent_at_same_instant`, `one_phase_per_call_today` (documents), `apply_all_missed_in_one_call` (fails today), `three_hour_gap_takes_10_calls_today` (documents: 10 calls, 5 runs, 1 long break event), `twenty_four_hour_gap_counts_44_runs_today` (documents), `gap_over_one_cycle_pauses_and_counts_none` (fails today), `catch_up_event_summarizes` (fails today), `long_break_on_4th_8th_run`, `break_end_has_no_event`, `negative_time_never_shown` (fails today).
- **Sources:** `packages/core/src/tasks/focus-modes.ts` (read in full); outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, a fixed clock, not the repo test runner). The timer code that calls it (`use-global-timer`) was not found under `apps/web/src` by name and was not read, so claims about the caller are conditional. Folder 19 (`39-focus-modes.md`, PLN-409 to PLN-414) covers the strategies in general terms; these entries add only observed edge behavior. The header comments name another product's modes; repo text, not used as a source.
- **Baseline:** `[x]` the wall clock phases, the long break cadence, the idempotent call and the two events exist (read, run); a one step catch up, active run counting, a pause after a long absence and one notification are `[ ]`; observed defects: one phase per call, completed runs inflated by absence, an event burst.
- **Arabic and RTL:** Notes and the 'Ended' label are translated; phase times use the learner's digit setting.

### FMD-002 Flowtime and early completion: the earned break and the wrong elapsed time for other modes

- **Parent / sub-features:** FMD-001.
- **What it does:** The manual stop of a flowtime run, the break it earns, and what the same call does in the other two modes.
- **Rules and edge cases:**
  1. Observed (20 percent, minimum 5): elapsed 0, 1, 10 and 25 minutes earn 5; 60 earns 12; 90 earns 18; 600 earns 120; 1,500 earns 300; 1,600 earns 320; there is no maximum, so a run left open for a day earns a 5 hour break, and the earned break is a whole number rounded down of the percent.
  2. Observed: a call before the start time earns the minimum 5 (the negative elapsed is cut to 0).
  3. Observed defect: the elapsed time is always computed from a fixed 24 hour offset before the phase end, which is only right for flowtime; `completeFocusRunEarly` has no check of the strategy, so on a pomodoro or a countdown that has run 10 minutes it reports an earned break of 285 minutes and starts a 285 minute break (observed for both modes).
  4. Observed: the call is refused only during a break phase (the message names the phase rule); a manual stop in a focus phase counts as a completed run for every strategy.
  5. Observed: a flowtime focus phase that reaches its parked 24 hour end rolls into the minimum break (5 minutes) with one `phase_complete` event, as the comment says, and the next focus is open ended again.
  6. Rule: early completion is valid for flowtime only (a pomodoro and a countdown have 'stop early' without an earned break: the break is the normal one or none, by the learner's choice); other strategies throw a named error.
  7. Rule: the earned break has a cap of 60 minutes (proposal) and a note when the cap was applied; the focus run's elapsed time comes from a stored start time, not from the parked end.
  8. Rule: a run shorter than 5 minutes is not counted as a completed run (it was a false start) and earns no break beyond the minimum.
  9. Rule: the flowtime run ends and asks 'Still working?' after 3 hours without any activity signal, and stops the clock at the last activity.
- **Data:** Proposed state field `focusStartedAtMs` (integer) for all strategies; setting `flowtime.maxBreakMinutes` (default 60; range 5 to 120).
- **API and events:** `completeFocusRunEarly(state, nowMs)` returns `{ state, earnedBreakMinutes }` (exists in core).
- **UI:** A 'Stop and take a break' button in flowtime that shows the earned minutes before starting the break, and a 'Stop' button in other modes without that label.
- **Repo placement:** packages/core/src/tasks/focus-modes.ts (exists)
- **Dependencies:** FMD-001
- **Acceptance:**
  - [ ] A flowtime run of 60 minutes earns 12.
  - [ ] A run of 1,600 minutes earns 60 with the cap note.
  - [ ] A pomodoro stopped at 10 minutes does not earn 285.
  - [ ] A run under 5 minutes counts no completed run.
  - [ ] A call in a break phase is refused.
  - [ ] A stored start time is used for the elapsed value.
- **Test plan:** Tests (core): `flow_60_min_earns_12`, `flow_0_to_25_earn_5`, `flow_1600_earns_320_today` (documents), `flow_capped_at_60` (fails today), `flow_before_start_earns_minimum`, `pomodoro_early_earns_285_today` (documents), `pomodoro_early_throws_named_error` (fails today), `countdown_early_earns_285_today` (documents), `refused_in_break_phase`, `parked_24h_end_rolls_to_min_break`, `run_under_5_min_not_counted` (fails today), `elapsed_from_stored_start` (fails today).
- **Sources:** `packages/core/src/tasks/focus-modes.ts` (read in full); outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, a fixed clock, not the repo test runner). The timer code that calls it (`use-global-timer`) was not found under `apps/web/src` by name and was not read, so claims about the caller are conditional. Folder 19 (`39-focus-modes.md`, PLN-409 to PLN-414) covers the strategies in general terms; these entries add only observed edge behavior. The header comments name another product's modes; repo text, not used as a source.
- **Baseline:** `[x]` the earned break rule, its minimum, the refusal in a break and the parked end rollover exist (read, run); a strategy check, a break cap, a stored start time, a false start rule and an activity check are `[ ]`; observed defects: other modes earn 285 minutes, no cap on the earned break.
- **Arabic and RTL:** The earned break text is translated; numbers use the learner's digit setting.

### FMD-003 Countdown from a task's remainder and the mode's input checks

- **Parent / sub-features:** FMD-001.
- **What it does:** The countdown default taken from a task's estimate, the countdown's strange second life, and the settings limits.
- **Rules and edge cases:**
  1. Observed: a task with no estimate gives no default (null); a 30 minute estimate gives 30; 10 minutes already tracked gives 20; 40 tracked on a 30 minute estimate gives the minimum 5; a 2 minute estimate gives 5; an estimate of 0 gives 5; a 90 second estimate with a minimum of 0 gives 2 (rounded).
  2. Observed defect: a 10 hour estimate gives 36,000 minutes, and the state limit for a countdown is 240 minutes, so the picker's default can fail the machine's own validation (a countdown of 241 minutes is rejected, observed); an estimate of `NaN` gives `NaN`.
  3. Observed defect: a countdown is described as one fixed block, but after its focus phase it starts a 5 minute break (the flowtime minimum, a setting of another strategy) and after the break a new 25 minute focus phase starts (the countdown's own minutes, shown here as the default), so a countdown repeats until cancelled and counts a completed run each time (observed: after the first block a break of 5, then a focus of 25, with 1 run counted).
  4. Verified (input checks, observed): focus minutes below 5 or not whole are rejected (`Too small: expected number to be >=5`, `expected int`), a long break every 1 run is rejected (minimum 2), a countdown of 241 minutes, a flowtime ratio of 9 percent, a task id of 0 and a phase end of 0 or 1.5 are all rejected with a plain validation message; the schema is checked on every advance call, so a bad stored state throws on each tick instead of being repaired.
  5. Verified: cancelling returns the state to a fresh focus phase ending now with 0 completed runs, keeping the strategy, the three settings and the task id; nothing is logged.
  6. Rule: the default countdown is the remainder capped to 240 minutes (a longer remainder shows 'Long task: pick a block up to 240 minutes'); `NaN` or a negative estimate is treated as no estimate.
  7. Rule: a countdown ends after its one block; the learner is asked 'Take a 5 minute break or finish?' and the break length comes from a countdown setting `breakMinutes` (default 5), not from the flowtime setting.
  8. Rule: a stored state that fails validation is replaced by the default for its strategy with a notice, not thrown on every tick.
  9. Rule: the completed run count of a countdown is 1 when its block ends and the learner finishes.
- **Data:** Proposed countdown setting `breakMinutes` (integer 1 to 30, default 5); state field `finished` (boolean) for a countdown that has ended.
- **API and events:** `countdownMinutesFor(task, today, minMinutes)`, `cancelFocusMode`, `defaultFocusModeState` (exist in core).
- **UI:** A countdown picker showing the remainder with a cap note, an end prompt with 'Take a break' and 'Finish', and a notice for a repaired state.
- **Repo placement:** packages/core/src/tasks/focus-modes.ts (exists)
- **Dependencies:** FMD-001
- **Acceptance:**
  - [ ] A 10 hour estimate gives 240 and a cap note.
  - [ ] A countdown ends after one block and asks what to do.
  - [ ] The countdown break length comes from its own setting.
  - [ ] A stored state with 241 minutes is replaced by the default with a notice, once.
  - [ ] `NaN` estimate gives no default.
  - [ ] Cancel keeps the strategy and task.
- **Test plan:** Tests (core): `remainder_30_minus_10_is_20`, `overspent_gives_minimum_5`, `no_estimate_gives_null`, `estimate_zero_gives_5`, `ten_hour_estimate_gives_36000_today` (documents), `ten_hour_estimate_capped_at_240` (fails today), `nan_estimate_gives_nan_today` (documents), `nan_estimate_gives_null` (fails today), `countdown_repeats_after_break_today` (documents), `countdown_ends_after_one_block` (fails today), `countdown_break_uses_flowtime_setting_today` (documents), `countdown_break_has_own_setting` (fails today), `bad_state_throws_each_tick_today` (documents), `bad_state_repaired_once` (fails today), `schema_limits_5_to_120_2_to_10_1_to_240`, `cancel_keeps_strategy_settings_task`.
- **Sources:** `packages/core/src/tasks/focus-modes.ts` (read in full); outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, a fixed clock, not the repo test runner). The timer code that calls it (`use-global-timer`) was not found under `apps/web/src` by name and was not read, so claims about the caller are conditional. Folder 19 (`39-focus-modes.md`, PLN-409 to PLN-414) covers the strategies in general terms; these entries add only observed edge behavior. The header comments name another product's modes; repo text, not used as a source.
- **Baseline:** `[x]` the remainder default, the minimum, the schema limits and cancel exist (read, run); a cap on the default, a one block countdown, its own break setting and state repair are `[ ]`; observed defects: a long estimate fails the machine's own limit, NaN passes through, a countdown repeats, a bad stored state throws every tick.
- **Arabic and RTL:** Picker texts and notices are translated; minutes use the learner's digit setting.
