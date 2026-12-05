# 08.410 Ambient focus: the global timer provider and the completion it can send twice

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The provider is `GlobalTimerProvider` in `apps/web/src/lib/use-global-timer.tsx` (307 lines). The state machine it drives is `packages/core/src/focus-timer/index.ts` (`advance`, `remainingSeconds`, `startBreak`). The Max Focus notice is a separate watcher (`409-the-max-focus-notifier-and-the-toasts-it-repeats-or-drops.md`), the device clock cases are `183-a-device-whose-clock-is-wrong.md`, and the pause case is `197-a-session-the-user-pauses.md`. Lane 25 holds the general contract of the provider (PLAT-991 family, wall-clock end time, reconcile on visibility). This file records the specific faults in the provider body that the contract does not name. All claims are a reading of the code and nothing was run.

### AMB-41000 Two listeners that both settle one finished block

- **Parent / sub-features:** child of AMB-40900, children AMB-41000.1 (the ref), AMB-41000.2 (the events), AMB-41000.3 (the guard)
- **What it does:** Sets how often one completion is handled.
- **Rules and edge cases:**
  - 1. The provider keeps its state in a ref (`stateRef`) that is assigned during render. The 1 second tick and the visibility handler both read `stateRef.current`, call `advance` and call the events handler when the result has events. Both then call `setState(next)`.
  - 2. `advance` does not change the state it is given. When a block ended while the tab was hidden, the next tick and the visibility handler both see the old `focusing` state until React renders again, because the ref is updated at render and not when `setState` is called.
  - 3. Returning to a tab fires `visibilitychange` and, on most browsers, a `window` focus event in the same moment, and the provider listens to both with the same handler. Each call reads the same old state, each gets `focus_complete`, and each calls the events handler.
  - 4. The events handler then PATCHes the session twice, sends the notice twice (the second may be removed by the cap) and shows the toast twice. It also logs twice to the notification log. The server's answer to a second PATCH of a finished session was not read (unverified).
  - 5. The 1 second tick has the same weakness against the visibility handler when both land in one frame.
  - 6. A ref holds the id of the last completed block (for example the server session id and the end time). Any handler that sees an event for that key does nothing more.
  - 7. A test fires `visibilitychange` and `focus` back to back on a block that ended and expects one PATCH, one notice and one toast.
- **Data:** none stored. A key in memory only.
- **API and events:** `PATCH /api/focus/{id}`, `POST /api/notifications/log`.
- **UI:** the toast and the notice.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-40900, PLAT-992.
- **Acceptance:**
  - [ ] One finished block gives one PATCH.
  - [ ] One notice and one toast are shown.
  - [ ] A completion key guards the handler.
  - [ ] The ref is updated when `setState` is called.
  - [ ] A test fires two events in one frame.
- **Test plan:** component test (fake timers, a finished block, both events, count the PATCH calls), manual script (start a one minute block, hide the tab for two minutes, return).
- **Sources:** `apps/web/src/lib/use-global-timer.tsx`, `packages/core/src/focus-timer/index.ts`.
- **Baseline:** `[x]` the ref assigned in render, the two handlers that share it, the pure `advance` and the events handler call before `setState` as read; `[ ]` a completion key. The double handling is a reading of React and browser event order, not run.
- **Arabic and RTL:** The toast and the notice text are translated.

### AMB-41001 A completed block that always reports its planned minutes and no leaks

- **Parent / sub-features:** child of AMB-41000, children AMB-41001.1 (the minutes), AMB-41001.2 (the leaks), AMB-41001.3 (the failure)
- **What it does:** Sets what the provider writes to the server when a block ends.
- **Rules and edge cases:**
  - 1. `settleSession` computes `actualMinutes` as the planned seconds minus `remainingSeconds(from, from.endsAt)`. The second argument is the end time itself, so the remaining seconds are zero, and the result is the planned minutes. A block that ran 25 minutes on a 25 minute plan is right, and a block that was paused for ten minutes still reports 25 (the pause is not a wall-clock cost here).
  - 2. The PATCH always sends `leaks: 0`. The timer does not know about distractions. The focus page's own flow (the self-reported claim recorded earlier, and the leaks of a Max Focus exit in `392`) is separate, so a block that ends through the global timer cannot record a leak.
  - 3. `completed` is true on every path that reaches `focus_complete`. The completion is by the clock only, and no check says the person was there.
  - 4. When the PATCH fails the error is swallowed with the comment that sync is best effort. There is no retry and no queue. The server row stays in its started state for good, and the XP for the block is never granted (the grading path is the PATCH). The toast still says "Focus session complete".
  - 5. When the session could not be created at the start (offline, the comment says "completion logs later"), `serverSessionId` is null and `settleSession` returns at once. Nothing logs later. A block run offline leaves no record at all.
  - 6. A failed PATCH is put in a small outbox in local storage with the body, and sent on the next focus or start. The toast says "Saved on this device" until it is sent.
  - 7. An offline start also writes the session on completion (a POST with the full block), so the comment is true.
- **Data:** an outbox list in local storage (proposal).
- **API and events:** `PATCH /api/focus/{id}`, `POST /api/focus`.
- **UI:** the toast copy for a failed sync.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-41000.
- **Acceptance:**
  - [ ] A failed PATCH is retried.
  - [ ] The toast says when a block is not synced.
  - [ ] An offline block is saved at its end.
  - [ ] Paused time is not counted as focus.
  - [ ] A test covers a failed PATCH and an offline start.
- **Test plan:** unit (the minutes with a pause in the middle), component test (a PATCH that rejects, then a later success).
- **Sources:** `apps/web/src/lib/use-global-timer.tsx`, `packages/core/src/focus-timer/index.ts`.
- **Baseline:** `[x]` the zero remaining seconds in the minutes formula, the fixed `leaks: 0`, the swallowed errors and the null id return as read; `[ ]` a retry, an outbox and an offline write. The pause case depends on how the core state keeps the end time (not read here, unverified).
- **Arabic and RTL:** None beyond the toast text.

### AMB-41002 Cancelling a break that closes the finished block as not completed

- **Parent / sub-features:** child of AMB-41000, children AMB-41002.1 (the phase), AMB-41002.2 (the id), AMB-41002.3 (the minutes)
- **What it does:** Sets what cancel sends to the server.
- **Rules and edge cases:**
  - 1. After a block ends with auto break on, `advance` spreads the old state and changes the phase to `breaking`. `serverSessionId` is kept in the state (the object spread leaves it as it was).
  - 2. `cancel` PATCHes the session when the phase is `focusing`, `paused` or `breaking`. In the `breaking` phase the session is the block that was just settled as completed.
  - 3. The body sends `completed: false` and `actualMinutes` as the planned minutes minus the rounded remaining minutes of the break. The remaining time of the break (for example 4 minutes) is taken away from the block's planned minutes (25), so a 25 minute block is reported as 21 minutes and not completed.
  - 4. Whether the server accepts the change on a row that is already completed was not read (unverified). If it does, the person who skips a break loses the XP and the completed mark for the block they finished. If it does not, the PATCH fails and is swallowed.
  - 5. The `paused` phase has the same issue when the pause was taken in a break: `pausedPhaseWasBreak` is in the state and `cancel` does not read it.
  - 6. Cancel in a break sends nothing to the server, and only clears the local state. The id is cleared when the break begins.
  - 7. A test cancels in each of the four phases and lists the PATCH calls.
- **Data:** none.
- **API and events:** `PATCH /api/focus/{id}`.
- **UI:** the cancel button in the timer widget and on the focus page.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`, `packages/core/src/focus-timer/index.ts`.
- **Dependencies:** AMB-41001.
- **Acceptance:**
  - [ ] Cancel in a break sends no PATCH.
  - [ ] Cancel in a paused break sends no PATCH.
  - [ ] Cancel in a block sends a partial result.
  - [ ] The id is cleared at the start of a break.
  - [ ] A test covers all four phases.
- **Test plan:** unit (each phase with a mock for the API), manual script (finish a block, skip the break, open the session list).
- **Sources:** `apps/web/src/lib/use-global-timer.tsx`, `packages/core/src/focus-timer/index.ts`.
- **Baseline:** `[x]` the kept `serverSessionId` in `advance`, the three phases tested in `cancel` and the minutes formula as read; `[ ]` a break guard. The server's answer was not read and nothing was run.
- **Arabic and RTL:** None.

### AMB-41003 Notification prefs that are read once and a cap that never counts

- **Parent / sub-features:** child of AMB-41000, children AMB-41003.1 (the cache), AMB-41003.2 (the cap), AMB-41003.3 (the gate)
- **What it does:** Sets how the completion notices read the person's settings.
- **Rules and edge cases:**
  - 1. The comment in `notify` says prefs are fetched "fresh at fire time (the user may have changed them mid-session)". The code reads `prefsRef.current` first and fetches only when it is empty. After the first notice the prefs are kept in the ref for the life of the provider, which is the life of the page.
  - 2. A person who turns the focus channel off, or starts Do Not Disturb, after the first notice of the day keeps getting notices until a reload. The comment and the code disagree.
  - 3. The cached branch returns `deliveredToday: 0`, so the daily cap (default 8) is checked against zero after the first notice and a cap of 1 never stops a second. The first notice can be stopped by the cap only when the count from the server is already at the limit.
  - 4. The Max Focus watcher (409) fetches prefs for every decision. The two watchers read the same settings in two ways.
  - 5. The decision is logged by a POST whose errors are dropped. The count of the day comes from those rows (the prefs route counts them), so a dropped log row lowers the count.
  - 6. The prefs are fetched on each notice, and the cap uses the count from the same answer.
  - 7. A test sets a cap of 1, ends two blocks, and expects one notice and one suppress result.
- **Data:** none.
- **API and events:** `GET /api/notifications/prefs`, `POST /api/notifications/log`.
- **UI:** none.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-41002, AMB-40902.
- **Acceptance:**
  - [ ] Prefs are read at fire time.
  - [ ] The cap uses the server count.
  - [ ] A muted channel stays muted after a change.
  - [ ] One helper serves both watchers.
  - [ ] A test covers a cap of 1.
- **Test plan:** unit (the notify helper with a cached ref and a changed pref), manual script (end a block, turn the channel off, end another).
- **Sources:** `apps/web/src/lib/use-global-timer.tsx`, `apps/web/src/lib/use-max-focus-notifier.tsx`, `packages/core/src/notification-center/index.ts`.
- **Baseline:** `[x]` the ref first read, the fixed zero count and the contradicting comment as read; `[ ]` a fresh read and a shared helper. Nothing was run.
- **Arabic and RTL:** None.

### AMB-41004 A restore that a development double mount can wipe

- **Parent / sub-features:** child of AMB-41003, children AMB-41004.1 (the order), AMB-41004.2 (the start), AMB-41004.3 (the key)
- **What it does:** Sets how a saved session is restored on load.
- **Rules and edge cases:**
  - 1. On mount, one effect reads the saved state and sets it. A second effect writes the current state to local storage on every change, and runs on the first commit with the idle state, since the restore has not yet taken effect.
  - 2. In one pass this is safe, because the first effect has already read the saved value before the second overwrites it, and the restore's `setState` triggers a write of the right state.
  - 3. When React runs effects twice in development (strict mode, which the Next app router turns on by default unless the config says otherwise, unverified for this app), the second run of the restore effect reads the storage after the idle write, and finds idle. A reload during a running block then starts idle, in development only.
  - 4. The start of `start()` waits on the network call for the session before the timer begins, so a slow server delays the first second. The person presses start and nothing moves until the call returns or fails. There is no pending state.
  - 5. A start while a block is already running creates a second server session and replaces the state, and the first session is never settled.
  - 6. The restore is done in a lazy state function, and the persist effect skips its first run. A running block cannot be wiped by the order of effects.
  - 7. `start` shows a pending state, and refuses when a block is running or asks the person first.
- **Data:** the key `lh-focus-timer-state`.
- **API and events:** `POST /api/focus`.
- **UI:** the start button.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-41003.
- **Acceptance:**
  - [ ] A reload in development keeps the block.
  - [ ] The start button has a pending state.
  - [ ] A second start is refused or confirmed.
  - [ ] The first session is settled if replaced.
  - [ ] A test mounts twice in strict mode.
- **Test plan:** component test (strict mode with a saved running block), manual script (start a block, double click start).
- **Sources:** `apps/web/src/lib/use-global-timer.tsx`.
- **Baseline:** `[x]` the two effects in that order, the awaited create call in `start` and the missing guard for a running block as read; `[ ]` a lazy restore, a pending state and a start guard. The strict mode loss is a reading, not run, and the app's strict mode setting was not read.
- **Arabic and RTL:** The pending label is translated.
