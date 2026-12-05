# 16.109 Focus friction gate

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the focus gate state machine, how the focus page runs it, and the small helpers for finish time, leaks and presets. Core outputs were observed by running a copy of the module, not the repo test runner; the page was read. Observed defects: dead ends in the gate, 0.4 minutes and Infinity accepted, NaN text in the finish line, no day marker, a timer rebuilt each tick, and a tick after abort that can throw.

### FRX-001 The friction gate: which steps exist, and the dead ends

- **Parent / sub-features:** FRX-000 focus friction gate. Children FRX-002, FRX-003.
- **What it does:** The state machine that slows a learner who wants to leave a focus session: armed, a 10 second countdown, three breaths, a written reason, then proceed or abort.
- **Rules and edge cases:**
  1. Verified: the phases are idle, focus_running, friction_armed, countdown, breathing, reflection and outcome; the actions are start_session, arm, disarm, begin_countdown, tick, reflect, abort, resume, complete_session and reset; an action in the wrong phase throws a `GateError` that names the action and the phase (`Action "tick" is not allowed in phase "idle"`).
  2. Observed: a full run is `idle, focus_running, friction_armed, countdown, breathing, reflection` and ends at outcome; from the armed phase it takes 68 ticks to reach the reflection (the first tick only begins the countdown, then 10 countdown ticks, then 3 breath cycles of 19 ticks each: 1 + 10 + 57), so the learner waits 67 seconds if each tick is one second, plus the one tick that starts it.
  3. Observed: `reflect` needs written text (white space only throws 'The reflection must be written before proceeding.'), trims it and gives outcome `proceeded`; `abort` is allowed only in the reflection phase; `resume` is allowed only after a `proceeded` outcome and returns to focus_running keeping the session and the reflection text.
  4. Observed dead ends: after `abort` the gate is in outcome `aborted` and accepts only `reset`: `resume`, `tick`, `complete_session` and `disarm` all throw; during the countdown and breathing phases `disarm` and `abort` throw, so the only action that leaves the 67 seconds early is `reset`, which returns to idle and discards the session and the reflection (observed: reset from the countdown gives idle with no session).
  5. Observed defect: `plannedMinutes` is rounded after the check, so `0.4` passes the `> 0` test and is stored as 0 minutes; `Infinity` passes and is stored as Infinity (shown as null once saved as JSON); only 0, negatives and NaN are refused.
  6. Observed defect: `createFrictionGate` makes an armed gate with no session when no session is given; a `disarm` on it succeeds and gives focus_running with an undefined session (the page passes a session, so this is a core level gap).
  7. Observed: a second round joins the reflections with a newline (`because` then `because\nagain`), so the reflection text grows over a session and is kept through `resume`, but `complete_session` returns plain idle and drops the reflection: the text is gone unless the page saved it (it posts each reflection to the friction route at once, see FRX-002).
  8. Observed: the trail list never shrinks and only skips a repeat of the same phase (reset adds `idle` even after idle), so a long session grows it by 5 or 6 entries per round; the list is not stored anywhere in the code read.
  9. Rule: `plannedMinutes` must be a finite number of at least 1 after rounding, and at most 600; otherwise the same message as today with the allowed range.
  10. Rule: an armed gate always has a session; `createFrictionGate` without one throws.
  11. Rule: the learner can leave the gate at any time with a visible 'Back to focus' action (disarm in the countdown and breathing phases), counted as `backed_out` in the friction record; the long wait is the friction, not a trap, and nothing about leaving is penalised.
  12. Rule: `abort` is allowed in the countdown and breathing phases too, and an aborted gate can go to idle by `complete_session` without losing the session summary.
  13. Rule: the trail keeps timestamps per entry (`{ phase, at }`) and is capped at 50 entries (proposal), and the final reflection text is returned to the caller on every exit, including reset and complete.
- **Data:** No stored field in core. The friction records are stored by the route in FRX-002.
- **API and events:** `createGate`, `createFrictionGate`, `tickGate(gate, action)` (exist in core).
- **UI:** A full screen gate with the phase name, the countdown number, a breath circle with the words inhale, hold and exhale, a text box for the reason, and 'Back to focus' at every phase.
- **Repo placement:** packages/core/src/focus.ts (exists)
- **Dependencies:** FRX-002, FRX-003
- **Acceptance:**
  - [ ] From armed, 68 ticks reach the reflection.
  - [ ] `plannedMinutes: 0.4` is refused.
  - [ ] `plannedMinutes: Infinity` is refused.
  - [ ] `createFrictionGate('x')` without a session throws.
  - [ ] 'Back to focus' works in the countdown without discarding the session.
  - [ ] An aborted gate can end with `complete_session` and keeps the session.
- **Test plan:** Tests (core; the repo tests cover the idle start and the full flow): `full_flow_trail_idle_to_reflection`, `ticks_to_reflection_is_68`, `wrong_phase_throws_named_error`, `reflect_blank_refused`, `reflect_trims_and_proceeds`, `abort_only_in_reflection_today` (documents), `abort_in_countdown_allowed` (fails today), `disarm_in_countdown_throws_today` (documents), `disarm_in_countdown_allowed` (fails today), `reset_discards_session_today` (documents), `aborted_gate_only_accepts_reset_today` (documents), `aborted_gate_can_complete` (fails today), `planned_minutes_0_4_accepted_today` (documents), `planned_minutes_0_4_refused` (fails today), `planned_minutes_infinity_accepted_today` (documents), `planned_minutes_infinity_refused` (fails today), `friction_gate_without_session_disarms_today` (documents), `friction_gate_requires_session` (fails today), `second_reflection_joined_with_newline`, `complete_session_drops_reflection_today` (documents), `trail_capped_at_50` (fails today).
- **Sources:** `packages/core/src/focus.ts` (all read), `packages/core/tests/focus.test.ts` (case names read: idle start, the full flow) and `apps/web/app/focus/page.tsx` (lines 313, 370 to 384, 436 to 452 and 538 to 600: the leak counter, the one second gate interval, `armGate` and `finishGate`); core outputs quoted here were observed by running a copy of the module (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner), the page facts are by reading, not run. Folders 14 and others mention the focus gate in general terms; these entries add observed behavior only. The header comments cite a 2017 study about phones and attention and a 4-7-8 breathing pattern; those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the gate states, the wrong phase error, reflection rule and the 67 second flow exist with tests (read and run); an exit during the wait, abort in more phases, a session check, a stricter minutes check, timestamps and a trail cap are `[ ]`; observed defects: dead ends, 0.4 minutes and Infinity accepted, an armed gate without a session.
- **Arabic and RTL:** The gate text, the breath words and the reflection prompt come from the translated strings; the breath circle is symmetric and does not mirror; the reflection box takes the text direction of what is typed.

### FRX-002 How the page runs the gate: the timer, the friction record and the abort path

- **Parent / sub-features:** FRX-001, FRX-003.
- **What it does:** The focus page's use of the gate: its clock, what it saves, and what happens when the learner gives up.
- **Rules and edge cases:**
  1. Verified (page): the gate is advanced by a `setInterval` of 1000 ms that sends a `tick`; the effect depends on the gate itself, so every tick creates a new gate object and the effect clears and recreates the interval each second (a timer that drifts a little each tick); a browser that slows timers in a background tab (commonly to once a second or slower, not measured here) stretches the 67 seconds, and a hidden tab can make the wait much longer than 67 seconds; the gate has no clock of its own.
  2. Verified (page): the gate is armed by `armGate(trigger)` with the session's planned minutes, the typed task and the start time; it records the moment of arming and sends the delay in whole seconds when it finishes.
  3. Verified (page): finishing posts to `/api/friction` the trigger, whether the learner proceeded, the reflection (only when proceeded, trimmed), the session id and the delay in seconds; a failed post is swallowed (`best-effort`), so a lost record is not shown.
  4. Verified (page): `proceeded` runs the gate's reflect step, posts, and clears the gate 600 ms later (before the next interval tick, which was recreated at 1000 ms); `aborted` runs the abort step, posts, and then ends the whole focus session through `endSession(false, leaks)`, so giving up at the gate ends the session as not completed (by reading, not run).
  5. Verified (page): during the posting after an abort the gate sits in the outcome phase while the one second interval keeps running; a tick in the outcome phase throws inside the state update, so if the post takes over a second the page can raise an error each second until the gate is cleared (by reading the code path, not run).
  6. Verified (page): reflection text typed by the learner is sent as written to the server; the reflection step in core also requires non empty trimmed text, so an empty box cannot proceed, but the page also trims (the same rule twice).
  7. Rule: the gate takes the time from the clock: each tick carries `now` and the gate computes seconds left from the start time of the phase, so a slowed timer does not stretch the wait; the interval is one effect that is not recreated per tick.
  8. Rule: a hidden tab pauses the gate and shows 'Paused while the tab was hidden' on return, since the wait is meant to be lived through (proposal).
  9. Rule: the friction record is sent with a retry (3 tries over 30 seconds) and the page keeps an unsent list; a failure shows a small 'Not saved' note, never an error that blocks proceeding.
  10. Rule: after an abort the gate is cleared at once and the end of the session runs; the interval stops when the phase is outcome; a tick in outcome is ignored, not thrown.
  11. Rule: abort ends the session as `abandoned`, with the reflection if one was typed (an abort before writing sends none), and the session summary says so.
  12. Rule: the record keeps the trigger name from a fixed list; unknown triggers are refused by the route.
- **Data:** The friction record fields sent: trigger, proceeded, reflection, sessionId, delaySec. Proposed: `outcome` (`proceeded`, `aborted`, `backed_out`) and `hiddenSeconds` (migration 091 placeholder if the route's table lacks them; the table was not read).
- **API and events:** Existing `POST /api/friction` (route not read; its fields are as the page sends them) and `endSession(false, leaks)` in the page.
- **UI:** The gate screen, a 'Paused' note, a 'Not saved' note, and the session summary line for an abandoned session.
- **Repo placement:** apps/web/app/focus/page.tsx (exists) and apps/web/src/server/handlers/ (the friction route, not read)
- **Dependencies:** FRX-001, FRX-003
- **Acceptance:**
  - [ ] A tab hidden for 30 seconds does not shorten the wait.
  - [ ] The interval is created once per gate.
  - [ ] Aborting clears the gate immediately and no tick error is raised.
  - [ ] A failed friction post is retried and then shown as 'Not saved'.
  - [ ] An aborted session is stored as abandoned.
  - [ ] The 67 second wait takes 67 seconds of visible time within one second.
- **Test plan:** Tests (web, component with fake timers; the repo has no gate page test that was read): `interval_recreated_each_tick_today` (documents, by reading), `interval_created_once` (fails today), `slow_timer_stretches_wait_today` (documents), `wait_follows_clock_with_slow_timer` (fails today), `hidden_tab_pauses_gate`, `proceeded_clears_gate_after_600ms`, `abort_posts_then_ends_session`, `tick_in_outcome_throws_today` (documents), `tick_in_outcome_ignored` (fails today), `friction_post_failure_swallowed_today` (documents), `friction_post_retried_and_noted` (fails today), `reflection_sent_trimmed_only_when_proceeded`, `abort_sends_no_reflection`, `delay_seconds_rounded`.
- **Sources:** `packages/core/src/focus.ts` (all read), `packages/core/tests/focus.test.ts` (case names read: idle start, the full flow) and `apps/web/app/focus/page.tsx` (lines 313, 370 to 384, 436 to 452 and 538 to 600: the leak counter, the one second gate interval, `armGate` and `finishGate`); core outputs quoted here were observed by running a copy of the module (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner), the page facts are by reading, not run. Folders 14 and others mention the focus gate in general terms; these entries add observed behavior only. The header comments cite a 2017 study about phones and attention and a 4-7-8 breathing pattern; those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[~]` arming, one second ticks, the friction post, a proceed path and an abort path that ends the session exist on the page (read); clock based timing, pause when hidden, retries, tick safety in outcome and an abandoned status are `[ ]`; observed defects by reading: the interval is rebuilt each tick, timer throttling stretches the wait, a tick after abort can throw.
- **Arabic and RTL:** The gate screen follows the page direction; the countdown number is shown in the learner's digit setting; the reflection box accepts Arabic and sets its own direction.

### FRX-003 Finish time, leaks and presets: the small helpers around a focus session

- **Parent / sub-features:** FRX-001, FRX-002.
- **What it does:** The finish time line, the leak count and the three timer presets, tested for bad input and day changes.
- **Rules and edge cases:**
  1. Verified: `finishTimeVisibility(now, minutes)` returns `start now → done by HH:MM` using the device's local clock (the arrow is a real character in the string); observed: 10:05 plus 25 minutes gives `done by 10:30`, 10:00 with 0.4 minutes gives `done by 10:00` (rounded to 0), and a negative number is treated as 0.
  2. Observed defect: `NaN` and `Infinity` minutes give `done by NaN:NaN`, which the page would show as text; the page sends the planned minutes it holds (line 313), so a cleared minutes box could reach it.
  3. Observed defect: the line has no day marker: 23:50 plus 25 minutes gives `done by 00:15` and 10:00 plus 1500 minutes gives `done by 11:00`, so a session that ends tomorrow looks like one that ends today; across a clock change the local result is correct for the local clock but is not checked.
  4. Verified: `computeLeakCount(events)` counts the events whose `hidden` is true (observed: hidden, hidden, visible, hidden gives 3; visible only gives 0), so two hidden events in a row count twice and a quick glance and a ten minute absence both count one; the timestamp field is ignored.
  5. Verified (page): the focus page does not call `computeLeakCount`; it counts hidden changes itself in a visibility handler while the timer runs (increments a reference and a state value), so the tested helper and the live counter are two copies of one rule.
  6. Verified: the presets are Classic 25 and 5, Deep 50 and 10, Ultradian 90 and 20 (focus and break minutes) with ids `classic`, `deep` and `ultradian`; the phone checklist has five items (phone in another room, notifications off, grayscale, water, one task) with a source line that names a 2017 paper (repo text, unverified).
  7. Rule: the finish line returns `null` for a minutes value that is not a finite number of at least 1; the page then shows no line; the string carries the weekday when the end is on another day (`done by tomorrow 00:15`, with the day name from the learner's language).
  8. Rule: the time uses the learner's 12 or 24 hour setting and a locale aware formatter, not a fixed `HH:MM`, so Arabic digits and AM or PM markers follow the settings.
  9. Rule: leaks are counted as a hide followed by a return, with the time away: a hide shorter than 3 seconds is not a leak (a notification peek), and the summary shows the count and the total seconds away; the live counter uses the one shared function.
  10. Rule: the preset ids are stable keys; the labels come from the translated strings; the learner can add a preset (focus 5 to 180 minutes, break 1 to 60) and the three built ins cannot be deleted.
  11. Rule: the phone checklist labels come from the translated strings and the source line is shown only when the learner opens 'Why'; the checklist state is per session.
- **Data:** Proposed settings key `focus.presets` (array of `{ id, focus, breakMinutes }` for the learner's own presets); per session `leak_count` and `away_seconds` (the first exists in the page's end call as `leaks`; the second is proposed, migration 091 placeholder).
- **API and events:** `finishTimeVisibility`, `computeLeakCount`, `POMODORO_PRESETS`, `phoneProtocolChecklist` (exist in core).
- **UI:** A finish time line under the timer, a leak badge with the count and seconds away, a preset picker, and the checklist before the session.
- **Repo placement:** packages/core/src/focus.ts and apps/web/app/focus/page.tsx (exist)
- **Dependencies:** FRX-001, FRX-002
- **Acceptance:**
  - [ ] `NaN` minutes show no finish line.
  - [ ] 23:50 plus 25 minutes shows 'tomorrow'.
  - [ ] A 2 second hide is not counted as a leak.
  - [ ] The page and the helper give the same leak count for the same events.
  - [ ] A custom preset of 40 and 8 can be added and the built ins cannot be removed.
  - [ ] The finish time uses the 12 hour setting when it is on.
- **Test plan:** Tests (core and web; the repo tests were not read beyond their names): `finish_10_05_plus_25_is_10_30`, `finish_zero_point_four_rounds_to_zero_today` (documents), `finish_nan_text_today` (documents), `finish_nan_returns_null` (fails today), `finish_infinity_returns_null` (fails today), `finish_past_midnight_no_day_marker_today` (documents), `finish_past_midnight_says_tomorrow` (fails today), `finish_uses_12_hour_setting` (fails today), `leak_count_counts_every_hidden_today` (documents: hidden, hidden, visible, hidden is 3), `leak_short_hide_not_counted` (fails today), `leak_away_seconds_summed`, `page_uses_shared_leak_function` (fails today), `presets_three_built_in_values`, `custom_preset_range_5_to_180_and_1_to_60`, `built_in_presets_not_deletable`, `checklist_has_five_items`.
- **Sources:** `packages/core/src/focus.ts` (all read), `packages/core/tests/focus.test.ts` (case names read: idle start, the full flow) and `apps/web/app/focus/page.tsx` (lines 313, 370 to 384, 436 to 452 and 538 to 600: the leak counter, the one second gate interval, `armGate` and `finishGate`); core outputs quoted here were observed by running a copy of the module (Node 22, type stripping, time zone Africa/Cairo, not the repo test runner), the page facts are by reading, not run. Folders 14 and others mention the focus gate in general terms; these entries add observed behavior only. The header comments cite a 2017 study about phones and attention and a 4-7-8 breathing pattern; those are repo text, recorded as unverified claims and not used as sources.
- **Baseline:** `[x]` the finish line, the leak count helper, the three presets and the five item checklist exist (read, core part run); input checks, a day marker, a locale formatter, timed leaks, a shared counter, custom presets and translated labels are `[ ]`; observed defects: NaN and Infinity give a broken line, no day marker, short glances count as leaks.
- **Arabic and RTL:** Times use the Arabic digit and AM or PM settings of the learner; the arrow in the finish line points toward the reading end in right to left (a right to left arrow is used there).
