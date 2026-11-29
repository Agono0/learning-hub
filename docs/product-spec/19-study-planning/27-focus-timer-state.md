# 19.27 Focus timer state across restarts

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/focus-timer/index.ts` (`TIMER_PHASES` idle, focusing, breaking, paused, awaiting_break at line 29, `FocusTimerState` line 39, `TIMER_EVENTS` line 61, `timerStartConfigSchema` line 69, `persistedTimerStateSchema` line 102, `deserializeTimerState` line 107, `serializeTimerState` line 113, `idleTimerState` line 118, `startFocus` line 145).

### PLN-338 A timer survives a restart

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A running timer is saved and restored with the time it had.
- **Rules and edge cases:**
  - 1. 1. `serializeTimerState` makes the saved form and `deserializeTimerState` returns the state or null.
  - 2. 2. A null result gives `idleTimerState`, never a crash.
  - 3. 3. A restored focusing state shows the time left computed from stored end time, not a count that stopped.
  - 4. 4. If the end time passed while the app was closed, the state is shown as complete once, and the focus time counts for the elapsed span.
  - 5. 5. A saved state from a different version that fails the schema is dropped and a notice shown.
  - 6. 6. A paused state restores paused and its time left does not move.
  - 7. 7. The saved state holds no learner text.
  - 8. 8. A test serializes each of the five phases, restores each, and asserts equal state.
- **Data:** the persisted state per `persistedTimerStateSchema`.
- **API and events:** none. Events: `timer.restored` (`new`).
- **UI:** a restored timer view.
- **Repo placement:** `packages/core/src/focus-timer/index.ts`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] Each phase round-trips.
  - [ ] A stale end time completes once.
- **Test plan:** a five-phase round-trip test; a stale-end test; a bad-schema test.
- **Sources:** `packages/core/src/focus-timer/index.ts:107`.
- **Baseline:** `[x]` serialize and restore exist, UI behaviours `[unverified]`.
- **Arabic and RTL:** Time left uses the user's numerals.

### PLN-339 Start configuration limits

- **Parent / sub-features:** PLN-338.
- **What it does:** A focus session starts only from a valid config.
- **Rules and edge cases:**
  - 1. 1. `timerStartConfigSchema` validates the lengths and counts, and the allowed ranges are recorded when read at implementation, `[unverified]` here.
  - 2. 2. An invalid config is refused with the field named.
  - 3. 3. A config comes from the learner's saved defaults, which can be changed per start.
  - 4. 4. A session length of 0 or a negative value is refused.
  - 5. 5. A very long length is refused, with the maximum shown.
  - 6. 6. A refused start leaves the timer idle.
  - 7. 7. The config used is stored with the session record.
  - 8. 8. A test starts with five bad configs and asserts a named field each time.
- **Data:** the config on the session row.
- **API and events:** none.
- **UI:** a start form with field errors.
- **Repo placement:** `packages/core/src/focus-timer/index.ts`.
- **Dependencies:** PLN-338.
- **Acceptance:**
  - [ ] The refusal names the field.
  - [ ] The idle state is kept.
- **Test plan:** a five-bad-config test; a stored-config test; a max test.
- **Sources:** `packages/core/src/focus-timer/index.ts:69`.
- **Baseline:** `[x]` the schema exists.
- **Arabic and RTL:** Field errors are in both languages.

### PLN-340 The break that waits for the learner

- **Parent / sub-features:** PLN-338.
- **What it does:** The awaiting_break phase holds until the learner starts the break.
- **Rules and edge cases:**
  - 1. 1. After `focus_complete` the state is `awaiting_break`, if the config asks for a manual break, `[unverified]`.
  - 2. 2. The state shows how long it has waited.
  - 3. 3. A wait of more than 30 minutes ends the cycle and records the wait, `proposal`.
  - 4. 4. Starting the break moves to `breaking`.
  - 5. 5. Skipping the break goes to idle and records the skip.
  - 6. 6. The phase is saved so a restart keeps it.
  - 7. 7. A reminder for the break is sent once.
  - 8. 8. A test waits past the limit and asserts the cycle ends with the wait recorded.
- **Data:** wait seconds on the session row (`new`).
- **API and events:** none. Events: `timer.break.skipped` (`new`).
- **UI:** a break prompt.
- **Repo placement:** `packages/core/src/focus-timer/index.ts`.
- **Dependencies:** PLN-338.
- **Acceptance:**
  - [ ] A long wait ends the cycle.
  - [ ] A skip is recorded.
- **Test plan:** a wait-limit test; a skip test; a restart test.
- **Sources:** `packages/core/src/focus-timer/index.ts:29`.
- **Baseline:** `[~]` the phase exists, the rules are unverified.
- **Arabic and RTL:** The prompt mirrors.

### PLN-341 Pausing and resuming

- **Parent / sub-features:** PLN-338.
- **What it does:** A pause stops the clock and a resume continues without gain or loss.
- **Rules and edge cases:**
  - 1. 1. Pause is allowed only in focusing and breaking.
  - 2. 2. A pause stores the time left at that moment.
  - 3. 3. A resume sets a new end time from the stored time left.
  - 4. 4. A pause longer than 60 minutes ends the session as abandoned, `proposal`.
  - 5. 5. Pause counts are stored and shown to the learner only.
  - 6. 6. A pause never counts as focus time.
  - 7. 7. Phase changes outside the allowed table are refused.
  - 8. 8. A test pauses for ten minutes and asserts the end time moved by exactly ten.
- **Data:** pause total on the session row.
- **API and events:** none.
- **UI:** pause and resume controls.
- **Repo placement:** `packages/core/src/focus-timer/index.ts`.
- **Dependencies:** PLN-338.
- **Acceptance:**
  - [ ] The end moves by the pause length.
  - [ ] Illegal changes are refused.
- **Test plan:** a ten-minute test; a long-pause test; an illegal-change test.
- **Sources:** `packages/core/src/focus-timer/index.ts:145`.
- **Baseline:** `[~]` the functions exist, rules `[unverified]`.
- **Arabic and RTL:** Control labels are in both languages.

### PLN-342 Timer events feed the log

- **Parent / sub-features:** PLN-338.
- **What it does:** Each focus_complete and break_complete writes one record once.
- **Rules and edge cases:**
  - 1. 1. `TIMER_EVENTS` has two values and each is handled.
  - 2. 2. A record has the session id, the phase and the minutes.
  - 3. 3. A repeated event with the same id writes nothing.
  - 4. 4. A restart between the event and the write retries the write.
  - 5. 5. The record is local and not sent.
  - 6. 6. Minutes are rounded down to the minute, and zero minute sessions are not logged.
  - 7. 7. The log is readable by the learner as a list.
  - 8. 8. A test fires the same event twice and asserts one row.
- **Data:** a timer log table (`new`).
- **API and events:** none.
- **UI:** a session list.
- **Repo placement:** `packages/core/src/focus-timer/log.ts` (`new`).
- **Dependencies:** PLN-338.
- **Acceptance:**
  - [ ] A duplicate writes nothing.
  - [ ] A retry after restart works.
- **Test plan:** a duplicate test; a restart test; a rounding test.
- **Sources:** `packages/core/src/focus-timer/index.ts:61`.
- **Baseline:** `[ ]` no timer log found.
- **Arabic and RTL:** Minutes use the user's numerals.

### PLN-343 The timer and the plan agree

- **Parent / sub-features:** PLN-338.
- **What it does:** A finished focus session can complete a plan item only when the learner says so.
- **Rules and edge cases:**
  - 1. 1. A session may be linked to a plan item at start.
  - 2. 2. A linked session adds its minutes to the item.
  - 3. 3. The item is not marked done by time alone.
  - 4. 4. The learner confirms done or not done at the end of the session.
  - 5. 5. A not-done answer keeps the item in the Today list.
  - 6. 6. A session with no link adds minutes to the day only.
  - 7. 7. A deleted item keeps its minutes in the day total.
  - 8. 8. A test runs a linked session and asserts minutes added and item not done until confirmed.
- **Data:** a link from session to plan item.
- **API and events:** none.
- **UI:** a confirm prompt at session end.
- **Repo placement:** `packages/core/src/planning/timer-link.ts` (`new`).
- **Dependencies:** PLN-338.
- **Acceptance:**
  - [ ] Time never completes an item alone.
  - [ ] Deleted items keep minutes in the day total.
- **Test plan:** a linked-session test; a delete test; a no-link test.
- **Sources:** `packages/core/src/focus-timer/index.ts:39`.
- **Baseline:** `[ ]` no link found.
- **Arabic and RTL:** The prompt mirrors.
