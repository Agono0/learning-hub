# 08.392 Ambient focus: the early exit and the extension of a max focus lock

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The functions are `requestMaxFocusEarlyExit`, `confirmMaxFocusEarlyExit`, `cancelMaxFocusEarlyExit` and `extendMaxFocusSession` in `packages/db/src/repos/focus-lock.ts`. A lock that ran out while the app was closed is AMB-39000, and the site allowlist is AMB-39100.

### AMB-39200 A reflection checked at the door and not in the repo

- **Parent / sub-features:** child of AMB-39000, children AMB-39200.1 (the reflection), AMB-39200.2 (the log), AMB-39200.3 (limits)
- **What it does:** Records that the route schema requires a reflection of at least 20 characters while `confirmMaxFocusEarlyExit` accepts any string, and sets that the repo checks it too.
- **Rules and edge cases:**
  - 1. The exit asks for a written reflection of at least 20 characters after trimming before the confirm button works, as the route schema says.
  - 2. The repo refuses a reflection shorter than 20 characters too, so the command line and the server cannot store a short one.
  - 3. A reflection with only spaces counts as empty, since the schema trims it first.
  - 4. The text a person types is kept as typed, with no rewriting.
  - 5. A confirmed exit adds one to the session's leaks and logs one `max_focus_exit` row with `proceeded` true.
  - 6. The app never shows the reflection to anyone but the person who wrote it.
  - 7. A reflection of any length up to the field limit is accepted.
- **Data:** the friction row and the session's leak count.
- **API and events:** the confirm call carries the reflection and the PIN on the web route; one friction row is written.
- **UI:** the exit sheet; states: empty reflection, ready to confirm.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `confirmMaxFocusEarlyExit`.
- **Dependencies:** AMB-39000.
- **Acceptance:**
  - [ ] 20 characters required.
  - [ ] Repo checks too.
  - [ ] Spaces count as empty.
  - [ ] Kept as typed.
  - [ ] One leak, one row.
- **Test plan:** unit (call the repo with 5 characters, then read the friction rows), manual script (post a confirm with 19 characters).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` `focusExitActionSchema` in `packages/core/src/focus-lock/index.ts` sets `.trim().min(20, ...)` on `reflection`, and the function adds one to `leaks` and writes one friction row with `proceeded: true`; `[ ]` the repo function takes `reflection: string` and inserts it with no length check, so only the two routes protect it, at commit 37105ab.
- **Arabic and RTL:** The reflection field follows the language the person types in.

### AMB-39201 The cooldown that cannot be skipped

- **Parent / sub-features:** child of AMB-39200, children AMB-39201.1 (the wait), AMB-39201.2 (the count), AMB-39201.3 (limits)
- **What it does:** Records how the 60 second reflection wait is enforced by `exitGate` at confirm time, and what the person sees while it runs.
- **Rules and edge cases:**
  - 1. A confirm sent before the wait ends is refused with the seconds left in the message.
  - 2. The wait is counted from the stored `exitRequestedAt`, so closing the app does not restart it.
  - 3. A second request while one is pending changes nothing and keeps the first time.
  - 4. The count on screen comes from `cooldownRemainingSec` in the lock status, not from a timer started on the page.
  - 5. The app never lets a confirm skip the wait by any route.
  - 6. When the wait ends, the screen offers confirm and cancel together.
  - 7. A lock whose end time passes during the wait ends as finished, not as an early exit, on the rule in AMB-39000.
- **Data:** `exitRequestedAt` and `state`.
- **API and events:** the request call, the confirm call and the status read.
- **UI:** the exit sheet; states: waiting, can confirm.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `requestMaxFocusEarlyExit`.
- **Dependencies:** AMB-39200.
- **Acceptance:**
  - [ ] Early confirm refused.
  - [ ] Closing the app keeps the wait.
  - [ ] First time kept.
  - [ ] Count from the status.
  - [ ] Both choices at the end.
- **Test plan:** unit (request, confirm at 59 seconds, confirm at 61), manual script (request, close the app, return after a minute).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` a repeated request keeps `exitRequestedAt` because the update runs only `if (!session.exitRequestedAt)`; `[x]` an early confirm throws `Early exit cooldown active (Ns remaining)` at commit 37105ab.
- **Arabic and RTL:** The seconds use the reader's digits.

### AMB-39202 Changing your mind during the wait

- **Parent / sub-features:** child of AMB-39200, children AMB-39202.1 (the cancel), AMB-39202.2 (the log), AMB-39202.3 (limits)
- **What it does:** Records that `cancelMaxFocusEarlyExit` returns the lock to `locked` and logs a resisted row, and sets how many rows a person can add by pressing it.
- **Rules and edge cases:**
  - 1. Cancelling clears `exitRequestedAt`, sets the state back to `locked` and logs one row with `proceeded` false.
  - 2. A cancel with no exit pending logs nothing and returns the lock as it is.
  - 3. Requesting and cancelling many times adds one row per round, and the screen shows the count of resisted exits once, not per round.
  - 4. The app never shows a cancel as a win badge, since the log is a quiet record.
  - 5. A cancel after the lock has ended returns the status with no error.
  - 6. Each new request starts a full new wait.
  - 7. The friction summary counts resisted and confirmed exits apart.
- **Data:** the friction rows for the session.
- **API and events:** the cancel call; one friction row per real cancel.
- **UI:** the exit sheet; states: cancelled.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `cancelMaxFocusEarlyExit`.
- **Dependencies:** AMB-39201.
- **Acceptance:**
  - [ ] One row per real cancel.
  - [ ] No row when nothing pending.
  - [ ] Count shown once.
  - [ ] No badge.
  - [ ] New wait each time.
- **Test plan:** unit (cancel with and without a pending exit), manual script (request and cancel three times).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the function returns early when no open max session exists and writes the friction row only inside `if (session.exitRequestedAt)`; `[ ]` the stored reflection is a fixed English sentence, which a translated screen would not match, at commit 37105ab.
- **Arabic and RTL:** The fixed sentence is shown in the reader's language.

### AMB-39203 Adding time to a lock

- **Parent / sub-features:** child of AMB-39200, children AMB-39203.1 (the amount), AMB-39203.2 (the cap), AMB-39203.3 (limits)
- **What it does:** Records how `extendMaxFocusSession` adds minutes to `lockedUntil` up to the hard cap, and sets the rule that the amount must be a positive number.
- **Rules and edge cases:**
  - 1. An extension of zero, a negative number or a value that is not a number is refused before anything is written.
  - 2. The app never shortens a lock through the extend call.
  - 3. The new end is the old end plus the minutes, never past `hardCapAt`.
  - 4. A lock with no stored `hardCapAt` uses the start plus the hard cap in minutes.
  - 5. An extension while an exit is pending is refused with a message that tells the person to cancel it first.
  - 6. The screen shows the new end time after the call, not the old one.
  - 7. An extension that reaches the cap says the cap was reached.
- **Data:** `lockedUntil` and `hardCapAt`.
- **API and events:** the extend call returns the session and the lock status.
- **UI:** the lock screen; states: cap reached.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for `extendMaxFocusSession`.
- **Dependencies:** AMB-39200.
- **Acceptance:**
  - [ ] Bad amounts refused.
  - [ ] Never shortened.
  - [ ] Capped.
  - [ ] Pending exit blocks it.
  - [ ] New end shown.
- **Test plan:** unit (extend by minus ten, by zero and by a very large number), manual script (extend while an exit is pending).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the cap clamp and the pending-exit refusal exist; `[ ]` `extraMinutes` is not checked, so a negative value moves `lockedUntil` earlier, and `Number.isFinite(proposed)` makes a NaN amount jump straight to the cap, at commit 37105ab.
- **Arabic and RTL:** The new end time uses the reader's clock format.

### AMB-39204 Limits of the early exit and extension

- **Parent / sub-features:** child of AMB-39200, children AMB-39204.1 (the limits), AMB-39204.2 (the person), AMB-39204.3 (checks)
- **What it does:** Holds the limits for the exit and extension calls, and never lets one case weaken the lock.
- **Rules and edge cases:**
  - 1. Every call works only on a session whose mode is `max` and which has not ended.
  - 2. The app never lets a lock of the standard timer kind be ended through these calls.
  - 3. Each call runs in one transaction, so a failed friction write undoes the end of the session.
  - 4. The exit reason stored for a confirmed exit is `pin`, and a test pins that value.
  - 5. The reason `pin` is true on the web route, which checks the PIN first, and not on the server route, on the rule in AMB-39500.
  - 6. The app never reads the open session outside the transaction that changes it.
  - 7. A person who reports a stuck lock finds the friction rows and the state column to read.
- **Data:** the session row and friction rows.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts` for the four calls.
- **Dependencies:** AMB-39200.
- **Acceptance:**
  - [ ] Max sessions only.
  - [ ] Standard timer untouched.
  - [ ] One transaction.
  - [ ] Exit reason pinned by a test.
  - [ ] Stuck lock readable.
- **Test plan:** unit (call each function on a pomodoro session), manual script (read the rows after a failed confirm).
- **Sources:** `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` each function opens `withTransaction`, reads `getOpenFocusSession(tx)` and refuses a non-max session; the stored `exitReason: 'pin'` is set in `confirmMaxFocusEarlyExit` at commit 37105ab.
- **Arabic and RTL:** Direction independent.
