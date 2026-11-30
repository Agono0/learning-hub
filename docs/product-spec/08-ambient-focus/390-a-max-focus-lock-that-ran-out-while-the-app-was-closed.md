# 08.390 Ambient focus: a max focus lock that ran out while the app was closed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session that survives a restart is AMB-4700, focus lock on the ambient screen is 08.13, a device whose clock is wrong is 08.183, and the functions are `getOpenFocusSession` and `closeExpiredMaxSession` in `packages/db/src/repos/focus-lock.ts`.

### AMB-39000 A lock that ran out with nobody watching

- **Parent / sub-features:** child of AMB-4700, children AMB-39000.1 (the end time), AMB-39000.2 (the user), AMB-39000.3 (limits)
- **What it does:** Records that `closeExpiredMaxSession` ends a max session at the earlier of `lockedUntil` and `hardCapAt`, stamps `state` ended and `exitReason` timer, and does not mark it completed, and sets what the user sees on the next open.
- **Rules and edge cases:**
  - 1. A max session whose lock ran out is closed on the next open, on the rule in AMB-4700.
  - 2. The app never marks it completed, since completion and its XP come only from the session-end route, on the rule in AMB-39004.
  - 3. A user who opens the app sees the session ended by timer at the planned time, on the rule in AMB-39000.
  - 4. The app never shows the time of opening as the end time, on the rule in AMB-39000.
  - 5. A user who was away sees no reflection prompt, since no early exit took place, on the rule in AMB-39002.
  - 6. The app never awards XP for a session it closed on its own, on the rule in AMB-39004.
  - 7. A test closes a session whose lock ended an hour ago and finds the end set to the lock time, on the rule in AMB-39001.
- **Data:** the session's own end fields.
- **API and events:** none.
- **UI:** the session summary; states: ended by timer.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `closeExpiredMaxSession`.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] Closed on open.
  - [ ] Never completed.
  - [ ] Planned time shown.
  - [ ] No reflection prompt.
  - [ ] No XP.
- **Test plan:** unit (lock ended an hour ago), manual script (start a max session, close the app, reopen after the lock).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` `packages/db/src/repos/focus-lock.ts` closes at the earlier end, sets `exitReason: 'timer'` and leaves `completed` false at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39001 Actual minutes set to the planned minutes

- **Parent / sub-features:** child of AMB-39000, children AMB-39001.1 (the minutes), AMB-39001.2 (the user), AMB-39001.3 (limits)
- **What it does:** Records that the close writes `actualMinutes` as `plannedMinutes` even when the hard cap came first and so ended the session sooner, and sets the rule that the minutes match the real end.
- **Rules and edge cases:**
  - 1. The actual minutes of a closed session are measured from the start to the real end, on the rule in AMB-4700.
  - 2. The app never records the planned minutes when the cap ended the session sooner, on the rule in AMB-39004.
  - 3. A user whose session hit the cap sees the shorter time, on the rule in AMB-39001.
  - 4. The app never rounds the minutes up, on the rule in AMB-39001.
  - 5. A user whose lock ended as planned sees the planned minutes, on the rule in AMB-39002.
  - 6. The app never counts away time as focused time without a signal that the lock held, on the rule in AMB-39004.
  - 7. A test with the cap before the lock end finds the minutes equal to the cap time, on the rule in AMB-39000.
- **Data:** the session's own minutes.
- **API and events:** none.
- **UI:** the session summary; states: minutes shown.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `closeExpiredMaxSession`.
- **Dependencies:** AMB-39000.
- **Acceptance:**
  - [ ] Measured to the real end.
  - [ ] Cap time respected.
  - [ ] Shorter time shown.
  - [ ] No rounding up.
  - [ ] Planned time when planned.
- **Test plan:** unit (cap before lock end), manual script (set a cap shorter than the lock).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-lock.ts` sets `actualMinutes: session.plannedMinutes` whichever end came first at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39002 An open session is not completed and not ended

- **Parent / sub-features:** child of AMB-39000, children AMB-39002.1 (the open rule), AMB-39002.2 (the user), AMB-39002.3 (limits)
- **What it does:** Records that `getOpenFocusSession` returns the newest session that is not completed and has no `endedAt`, so an abandoned or early-exited session is never open, and sets the rule that only one session is open at a time.
- **Rules and edge cases:**
  - 1. The open session is the newest one not completed and not ended, on the rule in AMB-4700.
  - 2. The app never treats an abandoned session as open because completed is false, on the rule in AMB-39004.
  - 3. A user who exits early starts a new session without a stale one blocking it, on the rule in AMB-39002.
  - 4. The app never shows two open sessions at once, on the rule in AMB-39002.
  - 5. A user with two stale open rows sees only the newest and the older closed, on the rule in AMB-39003.
  - 6. The app never closes a session that is still within its lock, on the rule in AMB-39004.
  - 7. A test with an abandoned and a live row returns the live one, on the rule in AMB-39001.
- **Data:** the session's own completed and ended fields.
- **API and events:** none.
- **UI:** the start screen; states: open session found.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `getOpenFocusSession`.
- **Dependencies:** AMB-39000.
- **Acceptance:**
  - [ ] Newest open one.
  - [ ] Abandoned not open.
  - [ ] No stale block.
  - [ ] One at a time.
  - [ ] Live lock kept.
- **Test plan:** unit (abandoned and live rows), manual script (exit early and start again).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` `packages/db/src/repos/focus-lock.ts` filters on `completed = false` and `endedAt` null, newest id first, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39003 A session with no readable end time

- **Parent / sub-features:** child of AMB-39000, children AMB-39003.1 (the bad date), AMB-39003.2 (the user), AMB-39003.3 (limits)
- **What it does:** Records that when neither `lockedUntil` nor `hardCapAt` parses to a number the function returns false and leaves the session open, and sets the rule that such a session is not left open for ever.
- **Rules and edge cases:**
  - 1. A session with no readable end time is closed after its planned minutes, on the rule in AMB-4700.
  - 2. The app never leaves it open for ever, on the rule in AMB-39004.
  - 3. A user who finds one is told its end time could not be read, on the rule in AMB-39003.
  - 4. The app never invents an end from the clock of the opening, on the rule in AMB-39003.
  - 5. A session in another mode than max is left alone, on the rule in AMB-39002.
  - 6. The app never closes a session that already has an end, on the rule in AMB-39004.
  - 7. A test with two bad date strings finds the planned-minutes fallback used, on the rule in AMB-39001.
- **Data:** the session's own date fields.
- **API and events:** none.
- **UI:** the session summary; states: end unreadable.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `closeExpiredMaxSession`.
- **Dependencies:** AMB-39000.
- **Acceptance:**
  - [ ] Closed after planned minutes.
  - [ ] Not open for ever.
  - [ ] User told.
  - [ ] No invented end.
  - [ ] Other modes untouched.
- **Test plan:** unit (two bad date strings), manual script (corrupt a lock date and reopen).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-lock.ts` returns false when no candidate end is finite at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39004 Limits of the lock close

- **Parent / sub-features:** child of AMB-39000, children AMB-39004.1 (the limits), AMB-39004.2 (the user), AMB-39004.3 (checks)
- **What it does:** Holds the limits for closing a lock, and never lets one case widen what the app records as focused.
- **Rules and edge cases:**
  - 1. The lock close follows the limits here, on the rule in AMB-4700.
  - 2. The app never records focus the user did not do, on the rule in AMB-39004.
  - 3. A reader of the spec finds the limits in plain words, on the rule in AMB-39004.
  - 4. The app never changes a limit for one user, on the rule in AMB-39000.
  - 5. A tester who hits a limit sees which one, on the rule in AMB-39001.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-39003.
  - 7. A tester who reports a limit finds it logged, on the rule in AMB-39002.
- **Data:** the close's own limits.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for the close.
- **Dependencies:** AMB-39000.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No unearned focus.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the close).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-lock.ts` holds the close at commit 37105ab and no rule covers its limits.
- **Arabic and RTL:** Direction independent.
