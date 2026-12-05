# 19.39 Focus modes: pomodoro, flowtime, countdown

**Status:** reachable - `packages/core/src/tasks/focus-modes.ts` exists and the import graph reaches it; `packages/core/tests/tasks-focus-modes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/tasks/focus-modes.ts` (233 lines; header, schemas, defaults and the start of `advanceFocusMode` read): a pure state machine over the timer's wall-clock phase model, with the timer glue owning ticks and this module owning rules; three strategies: pomodoro (focus blocks, every `longBreakEvery`-th run earns the long break; defaults 25 focus, 5 break, 15 long break, every 4; focus 5 to 120, break 1 to 60, long 5 to 60, every 2 to 10), flowtime (the run ends when the user stops; break is elapsed times a ratio, default 20 percent within 10 to 50, minimum break default 5 within 1 to 30) and countdown (one fixed block, default 25, 1 to 240, and the task's remaining estimate by default); the state carries an optional bound task id so ticks are logged against that task with source focus; time is injected (`nowMs`) and phases end at a wall-clock instant for drift-free resume; flowtime parks its end 24 hours out; events phase_complete and long_break_start; `advanceFocusMode` is idempotent at the same instant.

### PLN-409 Three strategies, one state machine

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** Pomodoro, flowtime and countdown share one pure state machine.
- **Rules and edge cases:**
  - 1. Strategies are pomodoro, flowtime and countdown.
  - 2. The module owns the rules and the timer owns the ticks.
  - 3. Time is injected as `nowMs`, with no hidden clock.
  - 4. A phase ends at a wall-clock instant, so resume after a pause is drift free.
  - 5. The state is validated by a schema on every advance.
  - 6. The state is stored by the timer glue.
  - 7. The same state and time always give the same result.
  - 8. A test advances the same state at the same instant twice and asserts equal output.
- **Data:** the focus mode state.
- **API and events:** none.
- **UI:** a strategy picker.
- **Repo placement:** `packages/core/src/tasks/focus-modes.ts:23` and `:96`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] The machine is pure.
  - [ ] Resume is drift free.
- **Test plan:** a determinism test; a resume test; a schema test.
- **Sources:** `packages/core/src/tasks/focus-modes.ts:1` to `:21` and `:96` to `:110`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The picker mirrors.

### PLN-410 Pomodoro numbers

- **Parent / sub-features:** PLN-409.
- **What it does:** Pomodoro has set defaults and safe ranges.
- **Rules and edge cases:**
  - 1. Focus defaults to 25 minutes, in the range 5 to 120.
  - 2. Break defaults to 5, in the range 1 to 60.
  - 3. Long break defaults to 15, in the range 5 to 60.
  - 4. A long break comes every 4th focus run by default, in the range 2 to 10.
  - 5. All values are whole numbers.
  - 6. A value outside the range is refused with its range.
  - 7. The learner can change them and keep the choice.
  - 8. A test asserts the defaults and a refusal for focus 4 and for focus 121.
- **Data:** the pomodoro config.
- **API and events:** none.
- **UI:** a settings form.
- **Repo placement:** `packages/core/src/tasks/focus-modes.ts:30`.
- **Dependencies:** PLN-409.
- **Acceptance:**
  - [ ] Ranges are exact.
  - [ ] Defaults are exact.
- **Test plan:** a default test; a range test; a whole-number test.
- **Sources:** `packages/core/src/tasks/focus-modes.ts:30` to `:36`.
- **Baseline:** `[x]` exists, keeping the choice `[unverified]`.
- **Arabic and RTL:** The form uses the user's numerals.

### PLN-411 Flowtime earns its break

- **Parent / sub-features:** PLN-409.
- **What it does:** A flowtime break is a share of the time focused, with a floor.
- **Rules and edge cases:**
  - 1. The run ends when the learner stops.
  - 2. The break is the elapsed time times the ratio, default 20 percent.
  - 3. The ratio is a whole percent from 10 to 50.
  - 4. The break is at least the minimum, default 5 and range 1 to 30.
  - 5. The open phase end is parked 24 hours out.
  - 6. A run left open past 24 hours ends on its own, `[unverified]`.
  - 7. The learner is shown the earned break before it starts.
  - 8. A test with a 50 minute run asserts a 10 minute break, and a 10 minute run asserts the 5 minute floor.
- **Data:** the flowtime config.
- **API and events:** none.
- **UI:** a stop button with an earned-break line.
- **Repo placement:** `packages/core/src/tasks/focus-modes.ts:39` and `:102`.
- **Dependencies:** PLN-409.
- **Acceptance:**
  - [ ] The ratio and floor are exact.
  - [ ] The earned break is shown.
- **Test plan:** a 10 minute test; a floor test; a 24-hour test.
- **Sources:** `packages/core/src/tasks/focus-modes.ts:11` to `:15` and `:39` to `:45` and `:98` to `:105`.
- **Baseline:** `[x]` the config exists, the earned-break maths `[unverified]` since the later lines were not opened.
- **Arabic and RTL:** The line uses the user's numerals.

### PLN-412 Countdown from a task's remainder

- **Parent / sub-features:** PLN-409.
- **What it does:** A countdown is one fixed block that defaults to what is left of the task.
- **Rules and edge cases:**
  - 1. Minutes default to 25, in the range 1 to 240.
  - 2. The default for a task is its remaining estimate.
  - 3. A remainder over 240 is cut to 240.
  - 4. A remainder under 1 gives 1.
  - 5. A task with no estimate uses 25.
  - 6. The learner can change the minutes before starting.
  - 7. A countdown ends with one event.
  - 8. A test with a remainder of 300 asserts 240 and a missing estimate asserts 25.
- **Data:** the countdown config.
- **API and events:** none.
- **UI:** a minutes field.
- **Repo placement:** `packages/core/src/tasks/focus-modes.ts:48` and `countdownMinutesFor`.
- **Dependencies:** PLN-409.
- **Acceptance:**
  - [ ] The range is exact.
  - [ ] A missing estimate gives 25.
- **Test plan:** a cut test; a floor test; a default test.
- **Sources:** `packages/core/src/tasks/focus-modes.ts:47` to `:51` and `:15`.
- **Baseline:** `[x]` the config exists, `countdownMinutesFor` details `[unverified]`.
- **Arabic and RTL:** The field uses the user's numerals.

### PLN-413 Binding focus time to a task

- **Parent / sub-features:** PLN-409.
- **What it does:** A focus run can log its time against one task and nothing else.
- **Rules and edge cases:**
  - 1. The state holds an optional task id.
  - 2. While a mode runs, ticks are logged against that task with source focus.
  - 3. Without a task id the mode is untracked.
  - 4. Binding a task does not change the task's due date or status.
  - 5. A task deleted mid-run turns the run into an untracked one.
  - 6. Time is logged on the device.
  - 7. The learner can unbind at any time.
  - 8. A test runs a bound mode for 25 minutes and asserts 25 minutes logged with source focus.
- **Data:** time entries.
- **API and events:** none.
- **UI:** a task chip on the timer.
- **Repo placement:** `packages/core/src/tasks/focus-modes.ts:17` and `:60`.
- **Dependencies:** PLN-409.
- **Acceptance:**
  - [ ] Bound ticks log to one task.
  - [ ] An untracked mode logs none.
- **Test plan:** a log test; an untracked test; a deleted-task test.
- **Sources:** `packages/core/src/tasks/focus-modes.ts:17` to `:20` and `:62` to `:64`.
- **Baseline:** `[x]` the field exists, the logging glue `[unverified]`.
- **Arabic and RTL:** The chip mirrors.

### PLN-414 Events fire once per transition

- **Parent / sub-features:** PLN-409.
- **What it does:** Each phase change gives its events once, however often the timer ticks.
- **Rules and edge cases:**
  - 1. Events are phase_complete and long_break_start.
  - 2. A phase that ends starts the next at once with a new end time.
  - 3. A long break gives long_break_start too.
  - 4. Advancing again at the same instant gives no new event.
  - 5. A long pause past several phases is reconciled in one call, `[unverified]` how many events.
  - 6. Events tell the glue to log and notify.
  - 7. A notification follows the learner's quiet hours.
  - 8. A test advances twice at one instant and asserts events only the first time.
- **Data:** none.
- **API and events:** the events `focus.phase.completed` (`new`).
- **UI:** a notice at a phase end.
- **Repo placement:** `packages/core/src/tasks/focus-modes.ts:68` and `:96`.
- **Dependencies:** PLN-409.
- **Acceptance:**
  - [ ] Events are idempotent.
  - [ ] A long break is marked.
- **Test plan:** an idempotent test; a long-break test; a quiet-hours test.
- **Sources:** `packages/core/src/tasks/focus-modes.ts:66` to `:70` and `:90` to `:110`.
- **Baseline:** `[x]` exists, the multi-phase pause behaviour `[unverified]`.
- **Arabic and RTL:** The notice mirrors.
