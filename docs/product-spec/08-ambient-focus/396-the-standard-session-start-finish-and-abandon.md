# 08.396 Ambient focus: the standard session, start, finish and abandon

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The functions are `startFocusSession`, `finishFocusSession`, `abandonFocusSession`, `sumFocusMinutes` and `frictionByTrigger` in `packages/db/src/repos/focus-lock.ts`, called by `apps/server/src/routes/focus.ts`. The lock exit rules are AMB-39200 and the PIN gate is AMB-39500.

### AMB-39600 A finish call that can end a max focus lock

- **Parent / sub-features:** child of AMB-39500, children AMB-39600.1 (the mode), AMB-39600.2 (the reward), AMB-39600.3 (limits)
- **What it does:** Records that `finishFocusSession` takes any session id and does not read the session's mode, and sets the rule that a max session is finished only by its own path.
- **Rules and edge cases:**
  - 1. A finish call for a session whose mode is `max` is refused with a plain message that a lock ends by its own time or by the exit steps.
  - 2. The same refusal applies to the abandon call.
  - 3. The app never ends a lock through a route that skips the PIN and the 60 second wait.
  - 4. A max lock that reaches its end time is finished by the rule in AMB-39000, and that path pays its own reward.
  - 5. The refusal is a 409 and leaves the session as it was.
  - 6. A standard session finishes as it does now.
  - 7. A test finishes and abandons a max session and finds both refused and the lock still active.
- **Data:** the session's mode and end fields.
- **API and events:** `POST /focus/session/complete` and `POST /focus/session/abandon` on the server.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `finishFocusSession` and `abandonFocusSession`.
- **Dependencies:** AMB-39500.
- **Acceptance:**
  - [ ] Finish refused for a lock.
  - [ ] Abandon refused for a lock.
  - [ ] PIN path not skipped.
  - [ ] Own end paid by its own path.
  - [ ] Standard unchanged.
- **Test plan:** repo test (finish and abandon a max session), manual script (post complete with a lock's session id).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `apps/server/src/routes/focus.ts`.
- **Baseline:** `[ ]` both functions read the row by id and check only `existing.endedAt`, then write `endedAt`, `actualMinutes` and `completed` with no `mode` check, and the server's complete schema takes any `sessionId`, so this reading of the code is that a lock could be ended with a reward; no test of it was run here, at commit 37105ab.
- **Arabic and RTL:** The refusal is translated.

### AMB-39601 Reward for a session that lasted no time

- **Parent / sub-features:** child of AMB-39600, children AMB-39601.1 (the minutes), AMB-39601.2 (the reward), AMB-39601.3 (limits)
- **What it does:** Records that a finish call pays the fixed focus reward whatever the minutes, and that `actualMinutes` may be sent by the caller, and sets a floor for a reward.
- **Rules and edge cases:**
  - 1. A reward is paid only when the session lasted at least a stated share of its planned time, and the share is set by the owner of the reward rules.
  - 2. A session finished in a few seconds is saved as completed with no reward and no streak day.
  - 3. The minutes the caller sends cannot be more than the time that passed since the start.
  - 4. The app never pays twice for one session, as the code ensures now by returning 0 on an ended session.
  - 5. The reward and the streak day are written in the same transaction as the end of the session, as they are now.
  - 6. A caller who sends no minutes gets the elapsed minutes to one decimal.
  - 7. A test finishes a 25 minute session after one second and finds no reward.
- **Data:** the session, the reward and the streak day.
- **API and events:** the complete call returns `xpAwarded`.
- **UI:** the finish screen; states: finished too soon.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `finishFocusSession`.
- **Dependencies:** AMB-39600.
- **Acceptance:**
  - [ ] Floor on reward.
  - [ ] Quick finish pays nothing.
  - [ ] Minutes capped by elapsed time.
  - [ ] One payment per session.
  - [ ] One transaction.
- **Test plan:** repo test (finish after one second, finish with minutes of 9999), manual script (start and complete at once).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the function returns `xpAwarded: 0` when `existing.endedAt` is set and writes the end, `awardXp` and `updateStreakInTx` inside one `withTransaction`; `[ ]` it returns `XP_REWARDS.focusSession` for any elapsed time and uses `opts.actualMinutes` as sent, at commit 37105ab.
- **Arabic and RTL:** The finish line is translated.

### AMB-39602 More than one session open at once

- **Parent / sub-features:** child of AMB-39600, children AMB-39602.1 (the start), AMB-39602.2 (the open one), AMB-39602.3 (limits)
- **What it does:** Records that `startFocusSession` inserts a row without looking for an open one, while the max start refuses when one is open, and sets one rule.
- **Rules and edge cases:**
  - 1. A standard start while another session is open answers 409 with the open session's id, as the max start does now.
  - 2. The check and the insert run in one transaction.
  - 3. The app never has two open sessions, since the running view reads one.
  - 4. A session left open from an earlier day is offered to finish or abandon before a new one starts.
  - 5. The planned minutes are 1 to 600 on the server route, and the repo checks the same bounds.
  - 6. A task label is trimmed, and an empty one is stored as none, as the code does.
  - 7. A test starts two sessions in a row and finds the second refused.
- **Data:** the session rows.
- **API and events:** `POST /focus/session/start` answers 201 or 409.
- **UI:** the start screen; states: one already running.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `startFocusSession`.
- **Dependencies:** AMB-39600.
- **Acceptance:**
  - [ ] Second start refused.
  - [ ] One transaction.
  - [ ] Never two open.
  - [ ] Old open session offered.
  - [ ] Bounds in the repo.
- **Test plan:** repo test (start twice), manual script (post two starts).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `apps/server/src/routes/focus.ts`.
- **Baseline:** `[x]` the server schema bounds `plannedMinutes` to 1 through 600 and the repo trims `task` with `input.task?.trim() || null`; `[ ]` `startFocusSession` is one `insert` with no read of `getOpenFocusSession`, at commit 37105ab.
- **Arabic and RTL:** The task label keeps its script.

### AMB-39603 What the minutes and the friction counts mean

- **Parent / sub-features:** child of AMB-39600, children AMB-39603.1 (the window), AMB-39603.2 (the counts), AMB-39603.3 (limits)
- **What it does:** Records that `sumFocusMinutes` counts only completed sessions in a window on the start time, while `frictionByTrigger` counts all time, and sets how the insights answer is labeled.
- **Rules and edge cases:**
  - 1. The insights answer's `windowDays` applies to the friction counts too, or the counts are labeled all time.
  - 2. The minutes count only completed sessions, and the screen says abandoned minutes are left out.
  - 3. A negative stored minutes value counts as zero, as the SQL does with `max(actual_minutes, 0)`.
  - 4. The window is on `startedAt`, so a session that began before the window and ended in it is left out, and the spec says so.
  - 5. A session that crosses midnight counts on the day it began.
  - 6. The minutes are a whole sum in one query and are not summed in the page.
  - 7. A test counts one completed and one abandoned session and finds only the first.
- **Data:** the session minutes and the friction rows.
- **API and events:** `GET /focus/insights?days=` returns `completedMinutes` and `frictionByTrigger`.
- **UI:** the insights panel; states: window label.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `sumFocusMinutes` and `frictionByTrigger`, and the insights handler.
- **Dependencies:** AMB-39600.
- **Acceptance:**
  - [ ] Same window for both.
  - [ ] Abandoned left out and said.
  - [ ] Negative counts as zero.
  - [ ] Start time rule stated.
  - [ ] One query.
- **Test plan:** repo test (one completed, one abandoned, one negative), manual script (read insights for 1 and 365 days).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `apps/server/src/routes/focus.ts`.
- **Baseline:** `[x]` `sumFocusMinutes` filters `completed = true` and `startedAt >= since` and sums `max(actual_minutes, 0)`; `[ ]` `focusInsights` calls `frictionByTrigger()` with no window while it returns `windowDays`, at commit 37105ab.
- **Arabic and RTL:** The window label uses the reader's digits.

### AMB-39604 Limits of the standard session

- **Parent / sub-features:** child of AMB-39600, children AMB-39604.1 (the limits), AMB-39604.2 (the person), AMB-39604.3 (checks)
- **What it does:** Holds the limits for the standard session calls, and the abandon rules.
- **Rules and edge cases:**
  - 1. An abandon stamps the end, keeps `completed` false and records leaks, one if the caller sends none.
  - 2. An abandon pays no reward and no streak day.
  - 3. An abandon of an ended session returns it as it is and changes nothing.
  - 4. A caller's leak count is a whole number of zero or more, and a huge count is refused above a stated limit.
  - 5. A finish or abandon of an unknown id answers 404 through the error mapping, which reads the words `not found` in the message.
  - 6. The mapping by message text is fragile, and a typed error is used instead.
  - 7. The recent list is newest first, defaults to 10 and is capped at 200 by the route.
- **Data:** none stored beyond the session.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` and `apps/server/src/routes/focus.ts`.
- **Dependencies:** AMB-39600.
- **Acceptance:**
  - [ ] Abandon pays nothing.
  - [ ] Ended session unchanged.
  - [ ] Leak limit stated.
  - [ ] Unknown id gives 404.
  - [ ] Typed errors.
- **Test plan:** repo test (abandon twice), route test (an unknown id and a leak count of a million).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `apps/server/src/routes/focus.ts`.
- **Baseline:** `[x]` abandon sets `leaks: opts.leaks ?? 1` with `completed: false` and returns the row unchanged for an ended session, and `repoErrorToApi` picks 404 when the message includes `not found`; `[ ]` the schema gives `leaks` a minimum of 0 and no maximum, at commit 37105ab.
- **Arabic and RTL:** Direction independent.
