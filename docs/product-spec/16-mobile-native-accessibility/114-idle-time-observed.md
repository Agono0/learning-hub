# 16.114 Idle time observed behavior

**Status:** reachable - `apps/web/src/components/tasks/IdleClassifyDialog.tsx` exists and the import graph reaches it; `packages/core/tests/tasks-idle.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record observed behavior of the idle gate (idle.ts, run as a copy), the Windows idle reader (read) and the classify dialog (read). Observed defects: a discard leaves hours of dead time, thresholds can be in the wrong order, NaN prompts, idle time works on Windows only, and by search nothing in the web app calls the reader or the dialog.

### IDQ-001 The idle gate: thresholds, the order of the checks and the subtract cap

- **Parent / sub-features:** IDQ-000 idle time on a tracked task. Children IDQ-002, IDQ-003.
- **What it does:** The pure rule that decides whether a gap away from the keyboard is ignored, offered as a break, or offered for discard, and how much a discard removes.
- **Rules and edge cases:**
  1. Observed (defaults 2 minutes and 10 minutes): idle 0, 1.9 minutes and 119,999 ms give `active`; exactly 2 minutes and up to 599,999 ms give `suggest-break` with nothing to subtract; exactly 10 minutes gives `suggest-discard` with 600,000 ms to subtract; Max Focus gives `active` with the reason `max-focus` for any gap (observed for 30 minutes).
  2. Observed defect: the cap defeats the purpose. A discard never subtracts more than the discard threshold: idle of 60 minutes subtracts 10, and every longer gap subtracts the same 10 minutes (the run used a gap of 480 hours, the result is the same for any gap over 10 minutes, including 8 hours), so an overnight forgotten timer keeps all but 10 minutes of the dead time. The header says the gap is not tracked; the comment on the cap says a forgotten session must not wipe a day's log, but the cap leaves hours of idle time on the task.
  3. Observed defect: a wrong order of thresholds is accepted: ignore 20 minutes with discard 10 minutes is valid, and an idle of 15 minutes then returns `active` (the ignore check comes first), so the discard threshold is never reached between 10 and 20 minutes.
  4. Observed: validation exists for single values: a discard under 60 seconds is refused (`Too small: expected number to be >=60000`) and a fractional ignore value is refused (expected int); an ignore of 0 prompts at idle 0 (`suggest-break` for a gap of 0 ms); an ignore equal to the discard value goes straight to discard.
  5. Observed: an `undefined` override keeps the default (the default is applied by the schema), a negative gap is treated as 0, `NaN` gives `suggest-break` with an idle of NaN (null in JSON) and Infinity gives `suggest-discard` with a subtract of 10 minutes.
  6. Observed: `applyIdleSubtraction` subtracts only for the action `discard`, never goes below 0 (a tracked 3 minutes with a 10 minute discard gives 0; a negative tracked value gives 0), and a NaN tracked value stays NaN; a `discard` action on a `suggest-break` classification subtracts nothing (observed 10 minutes stays 10), so a caller that offers discard for a break verdict has no effect.
  7. Rule: the discard subtracts the whole gap, capped at the time since the task's own last tracked tick (not at a fixed 10 minutes), so the maximum is what the session actually recorded; the task's tracked day total never goes below 0.
  8. Rule: thresholds must satisfy ignore < discard, with at least 30 seconds between them; otherwise both fall back to the defaults and a settings message names the rule.
  9. Rule: an ignore of 0 is refused (minimum 30 seconds); `NaN` and Infinity gaps are treated as an unknown gap: no prompt and a log line.
  10. Rule: the thresholds are settings the learner can change (ignore 30 seconds to 10 minutes, discard 2 to 60 minutes), shown with the default marked.
- **Data:** Settings: `idle.ignoreSeconds` (default 120; range 30 to 600) and `idle.discardMinutes` (default 10; range 2 to 60). Classification result fields (existing): verdict, idleMs, subtractMs, suppressedBy.
- **API and events:** `classifyIdle`, `applyIdleSubtraction` and `idleThresholdsSchema` (exist in core).
- **UI:** Two number fields in the time tracking settings with the defaults shown and an error line for a wrong order.
- **Repo placement:** packages/core/src/tasks/idle.ts (exists)
- **Dependencies:** IDQ-002, IDQ-003
- **Acceptance:**
  - [ ] A gap of 480 minutes discards up to the time the session recorded, not 10 minutes.
  - [ ] Ignore 20 and discard 10 minutes are replaced by the defaults with a message.
  - [ ] An ignore of 0 is refused.
  - [ ] A `NaN` gap gives no prompt.
  - [ ] A gap of 2 minutes prompts for a break; 119 seconds does not.
  - [ ] Max Focus gives no prompt for any gap.
- **Test plan:** Tests (core): `gap_119s_is_active`, `gap_2min_suggests_break`, `gap_10min_suggests_discard`, `max_focus_suppresses_any_gap`, `discard_capped_at_10_min_today` (documents: 480 minutes subtracts 10), `discard_capped_at_recorded_time` (fails today), `ignore_above_discard_accepted_today` (documents: 15 minutes is active), `ignore_above_discard_refused` (fails today), `ignore_zero_prompts_at_zero_today` (documents), `ignore_zero_refused` (fails today), `nan_gap_prompts_break_today` (documents), `nan_gap_no_prompt` (fails today), `infinity_gap_discards_10_min_today` (documents), `apply_never_below_zero`, `apply_nan_tracked_stays_nan_today` (documents), `discard_on_break_verdict_subtracts_nothing_today` (documents), `fractional_ignore_refused`, `discard_under_60s_refused`.
- **Sources:** `packages/core/src/tasks/idle.ts` (read in full), `apps/native/src-tauri/src/idle.rs` (lines 1 to 90 read: the Windows reader and the command), `apps/web/src/components/tasks/IdleClassifyDialog.tsx` (read in full) and a search of `apps` and `packages` for callers; core outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the Rust and the dialog are by reading, not run. The search found no web code that calls the Tauri command or the dialog, so the wiring claims are by search, not by running the app. The header comments name another product's behavior; repo text, not used as a source.
- **Baseline:** `[x]` the three outcomes, the Max Focus suppression, the single value limits and the zero floor exist (read, run); a recorded time cap, an order check, a minimum for ignore, NaN handling and learner settings are `[ ]`; observed defects: a discard leaves hours of dead time, thresholds can be in the wrong order, an ignore of 0 prompts at 0, NaN prompts.
- **Arabic and RTL:** Settings labels and the error line are translated; numbers use the learner's digit setting.

### IDQ-002 Reading the idle time: Windows only, and nothing in the web app calls it

- **Parent / sub-features:** IDQ-001.
- **What it does:** The one native command that reports time since the last keyboard or mouse input, and where it is and is not wired.
- **Rules and edge cases:**
  1. Verified (by reading): the Rust command `system_idle_ms` returns the milliseconds since the last input and an `available` flag; on Windows it reads the last input time from the operating system and the tick count with a wrapping subtraction (correct across the 49.7 day counter wrap); the unit is whole seconds multiplied by 1000, so the resolution is 1 second.
  2. Verified (by reading): on every other target (Android, a browser) it returns 0 and `available: false` and the comment says the webview hides the gate; so idle time works for the Windows installer only, and the Android build and the web app never prompt.
  3. Verified (by search, not run): the command is registered in the native shell, but no code under `apps/web` calls it (searching for the command name and the dialog name found only the dialog's own file and the native and core comments), so the pieces exist but the loop that reads the idle time, calls the gate and opens the dialog was not found; by reading, the feature is not wired.
  4. Verified (by reading): a failed read of the OS call returns 0 idle and `available: false`, which is indistinguishable from the other platforms for the caller; no log is written.
  5. Rule: a web side hook `useIdleGate` polls `system_idle_ms` every 15 seconds while a task is tracked and the window is visible (never while the tab is hidden), calls `classifyIdle` once when the idle falls back to under 2 seconds (the learner returned), and opens the dialog once per gap.
  6. Rule: on a platform without the command, the hook uses a visibility heuristic: when the tab was hidden for at least the ignore threshold while tracking, it offers the same dialog on return with the label 'Away (tab hidden)'.
  7. Rule: a read failure shows nothing to the learner but writes one log line per session; a screen lock counts as idle (Windows reports the last input, so a locked screen counts).
  8. Rule: the polling stops when no task is tracked, during Max Focus and while the idle dialog is open.
- **Data:** No stored field; the hook keeps `awaySinceMs` in memory. Existing command result `{ idle_ms, available }`.
- **API and events:** Existing Tauri command `system_idle_ms` returning `{ idle_ms, available }`; proposed web hook `useIdleGate`.
- **UI:** No screen of its own; the dialog of IDQ-003 opens when the learner returns.
- **Repo placement:** apps/native/src-tauri/src/idle.rs (exists) and apps/web/src/lib/use-idle-gate.ts (new)
- **Dependencies:** IDQ-001, IDQ-003
- **Acceptance:**
  - [ ] On Windows, 12 minutes without input while tracking opens the dialog once on return.
  - [ ] On Android a hidden tab of 12 minutes opens the dialog with the hidden tab label.
  - [ ] Polling is every 15 seconds and stops when no task is tracked.
  - [ ] A failed read logs one line and shows nothing.
  - [ ] The dialog does not open during Max Focus.
- **Test plan:** Tests (web with a fake command; Rust with a fake clock): `command_returns_ms_in_whole_seconds` (Rust, by reading), `wrap_subtraction_across_counter_wrap`, `non_windows_returns_unavailable`, `no_web_caller_today` (documents, by search), `hook_polls_every_15s_while_tracking`, `hook_stops_without_tracking`, `hook_opens_dialog_once_per_gap`, `hook_fallback_uses_hidden_tab_time`, `read_failure_logs_once`, `max_focus_no_dialog`.
- **Sources:** `packages/core/src/tasks/idle.ts` (read in full), `apps/native/src-tauri/src/idle.rs` (lines 1 to 90 read: the Windows reader and the command), `apps/web/src/components/tasks/IdleClassifyDialog.tsx` (read in full) and a search of `apps` and `packages` for callers; core outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the Rust and the dialog are by reading, not run. The search found no web code that calls the Tauri command or the dialog, so the wiring claims are by search, not by running the app. The header comments name another product's behavior; repo text, not used as a source.
- **Baseline:** `[~]` the Windows reader with a wrap safe subtraction and an availability flag exist and are registered in the shell (read); the polling hook, the call to the gate, the fallback for other platforms and the logging are `[ ]`; by search, nothing in the web app calls the command today.
- **Arabic and RTL:** No text of its own; the hidden tab label in the dialog is translated.

### IDQ-003 The classify dialog: what it says after a long absence

- **Parent / sub-features:** IDQ-001, IDQ-002.
- **What it does:** The sheet that asks what happened during the gap: keep, break or discard.
- **Rules and edge cases:**
  1. Verified (by reading): the title is 'Away for N min' where N is the idle time in whole minutes rounded, at least 1 (a gap of 29 seconds shows 1, a gap of 90 seconds shows 2); an 8 hour gap shows 'Away for 480 min' with no hours, and a 24 hour gap shows 1440 minutes.
  2. Verified (by reading): three actions: 'Keep tracking' (assign), 'It was a break' (log nothing extra) and, only for a discard verdict with a positive subtract, 'Discard N min of dead time' where N comes from the capped subtract, so after 8 hours the button says 'Discard 10 min', which is what it does (the cap of IDQ-001) and looks wrong next to 'Away for 480 min'.
  3. Verified (by reading): 'Decide later' closes the sheet and does nothing; the gap is not remembered, so the question is not asked again for that gap; the choice buttons run the action and close.
  4. Verified (by reading): the sheet opens only when the verdict is not `active`; a suppressed Max Focus verdict never opens it, and the line about Max Focus pausing idle detection can only appear if the sheet is opened with such a verdict (it never opens, so that line is unreachable through the normal path).
  5. Verified (by reading): 'Keep tracking' and 'It was a break' both subtract nothing in the core math; they differ only in what the page logs (the page that persists them was not found).
  6. Rule: the title shows hours and minutes above 90 minutes ('Away for 8 h 0 min'); the discard button names the exact amount and, when the amount is capped, says so ('Discard 10 min of 8 h, the rest stays').
  7. Rule: the sheet offers 'Discard all 8 h' when the recorded time covers the gap; the learner never sees a button that does less than the title suggests.
  8. Rule: 'Decide later' keeps the gap in a small banner on the timer ('Away 8 h: decide') until it is resolved or a new tracking session starts.
  9. Rule: every button has a visible text label and the sheet traps focus, announces the title when it opens and closes with Escape as 'Decide later'.
- **Data:** No stored field; the gap is held in memory for the banner. The chosen action is logged on the task's session log (append only, existing log in the time tracking module; not read here).
- **API and events:** No route; props: `classification`, `taskTitle`, `onResolve(action)`, `onClose`.
- **UI:** A bottom sheet with a title, three actions, a 'Decide later' footer button, and a timer banner for an unresolved gap.
- **Repo placement:** apps/web/src/components/tasks/IdleClassifyDialog.tsx (exists)
- **Dependencies:** IDQ-001, IDQ-002
- **Acceptance:**
  - [ ] A gap of 480 minutes shows 'Away for 8 h 0 min'.
  - [ ] A capped discard says how much stays.
  - [ ] 'Decide later' leaves a banner on the timer.
  - [ ] Escape acts as 'Decide later'.
  - [ ] A gap of 29 seconds never opens the sheet (the gate does not prompt under 2 minutes).
  - [ ] Focus moves into the sheet on open and returns on close.
- **Test plan:** Tests (web component): `title_90s_is_2_min`, `title_29s_is_1_min_if_opened` (the floor, by reading), `title_480_min_today` (documents: 'Away for 480 min'), `title_shows_hours_over_90_min` (fails today), `discard_button_shows_capped_amount_today` (documents), `discard_button_says_rest_stays` (fails today), `decide_later_closes_without_action_today` (documents), `decide_later_leaves_banner` (fails today), `max_focus_line_unreachable_today` (documents), `escape_is_decide_later`, `focus_trapped_and_restored`, `break_and_assign_pass_their_action`.
- **Sources:** `packages/core/src/tasks/idle.ts` (read in full), `apps/native/src-tauri/src/idle.rs` (lines 1 to 90 read: the Windows reader and the command), `apps/web/src/components/tasks/IdleClassifyDialog.tsx` (read in full) and a search of `apps` and `packages` for callers; core outputs were observed by running a copy of the module (Node 22, type stripping, zod linked, not the repo test runner); the Rust and the dialog are by reading, not run. The search found no web code that calls the Tauri command or the dialog, so the wiring claims are by search, not by running the app. The header comments name another product's behavior; repo text, not used as a source.
- **Baseline:** `[~]` the sheet with the three actions, the minute title, the capped discard label and 'Decide later' exist (read); hours in the title, a capped amount note, a banner for an undecided gap and focus handling are `[ ]`; the page that calls it was not found.
- **Arabic and RTL:** The title and buttons are translated; the sheet mirrors in right to left; numbers use the learner's digit setting.
