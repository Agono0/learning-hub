# 08.411 Ambient focus: the focus page timer, a restore that runs once, leaks that reset and a session the page forgets

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page is `apps/web/app/focus/page.tsx` (1378 lines; the timer state is at lines 293 to 372, the leak listener at 374, `armTimer` and `endSession` at 385 to 424, the tick at 426, the standard start at 449, the Max Focus start at 464, the restore at 595). The server side is `apps/web/src/server/handlers/focus/route.ts` (GET and the `[id]` PATCH). The global timer provider is `410` (AMB-41000) and the history list is `397`. The tab title is `122`, the detox wizard is `406`, the soundscape bar is `408`, and the native watchdog calls are covered by lane 25 and `407`. This file covers only the page's own timer and its server calls. All behaviour below is a reading of the code and nothing was run.

### AMB-41100 A restore that runs for one session id and never again

- **Parent / sub-features:** child of AMB-41000, children AMB-41100.1 (the ref), AMB-41100.2 (the Max Focus start), AMB-41100.3 (the second session)
- **What it does:** Sets when the page picks up a session the server says is running.
- **Rules and edge cases:**
  - 1. An effect reads `history.data.running`. When it exists and `restoredRef.current` is still null, it stores the id in the ref, sets the session, copies the task and arms the timer from the start time the server gave. After that the ref is never cleared, so the effect never restores a second session in the same visit.
  - 2. The Max Focus start (`startMaxSessionMutation`) does not set a session in its own `onSuccess`. It only shows a toast and refetches. The countdown for a Max Focus session shows up only because the refetch returns it as `running` and this restore picks it up. A person who ended a standard session and then starts a Max Focus session in the same visit has a non-null ref, so no countdown shows for the second session until the page reloads (a reading, not run).
  - 3. When the restore does run for a Max Focus session, the standard timer's tick ends it at zero with `endSession(true, ...)` and a PATCH to `/api/focus/:id`. So the page and the Max Focus lock both own the end of the session.
  - 4. The ref should hold the id of the session on screen and be cleared by `endSession`, so a later `running` row restores. The proposal changes the guard to compare ids, so the same row is not restored twice.
  - 5. Two tabs on the page both restore the same running session. The server pays XP once (the PATCH checks `endedAt`), and the second tab's PATCH rewrites leaks and the minutes (see AMB-41101).
  - 6. The restored `startedAt` comes from the server clock string and the countdown uses the browser clock, so a browser clock that is off by a minute shows a countdown that is off by a minute.
  - 7. A test starts a session, ends it, starts another with the page open and expects a countdown for the second one.
- **Data:** none new.
- **API and events:** `GET /api/focus` (the `running` row), `PATCH /api/focus/:id`.
- **UI:** the running panel on the Standard and Max Focus tabs.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-41000.
- **Acceptance:**
  - [ ] A second session in one visit shows a countdown.
  - [ ] The restore compares ids.
  - [ ] The Max Focus start sets the session itself.
  - [ ] One owner ends a Max Focus session.
  - [ ] A test covers two sessions in a row.
- **Test plan:** component test (mock `GET /api/focus` to return a running row twice with different ids), manual script (end a standard session, start Max Focus, do not reload).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/route.ts`.
- **Baseline:** `[x]` the single-use ref, the Max Focus `onSuccess` without a session and the shared standard tick as read; `[ ]` an id guard. The missing countdown is a reading of the effect order.
- **Arabic and RTL:** The countdown digits are locale digits. The panel layout mirrors.

### AMB-41101 Leaks that start from zero after a reload and overwrite the server count

- **Parent / sub-features:** child of AMB-41100, children AMB-41101.1 (the counter), AMB-41101.2 (the restore), AMB-41101.3 (the PATCH)
- **What it does:** Sets how a tab switch is counted and kept.
- **Rules and edge cases:**
  - 1. While a session runs, a listener on the page visibility event adds one to `leaksRef` each time the document becomes hidden. The count lives in a ref and a state value. It is zero only at a standard start and is not read from the server on restore.
  - 2. When a person reloads the page in the middle of a session, the restore sets the timer and leaves `leaksRef` at 0. At the end the PATCH sends `leaks: 0`. The server writes `body.leaks ?? existing.leaks`, so a zero from the page replaces any count the server held. Nothing sends the count before the end, so the server has no count to hold, and a reload loses it (the PATCH is the only place it goes).
  - 3. A leak is a hidden document. Switching to another window that stays visible, or a second monitor, is not counted. The page calls this "honest leak tracking" in its subtitle, so the text over-claims for those cases.
  - 4. A phone that locks its screen, or a laptop that sleeps, counts one leak per lock. A person who locks the phone on purpose counts as a leak.
  - 5. The proposal: send the count with a small PATCH at each increase (a throttle of 10 seconds), read it back on restore, and word the subtitle as "tab switches".
  - 6. The count shown by the gsap counter is the state value, and it goes back to 0 at the next start only after a success of the start request.
  - 7. A test hides the document twice, reloads and expects two leaks.
- **Data:** the existing `leaks` column.
- **API and events:** `PATCH /api/focus/:id` (an extra call during the session, as a proposal).
- **UI:** the leak counter in the running panel.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/[id]/route.ts`.
- **Dependencies:** AMB-41100.
- **Acceptance:**
  - [ ] A reload keeps the count.
  - [ ] The count is stored during the session.
  - [ ] The subtitle states what is counted.
  - [ ] Screen lock is stated in the help text.
  - [ ] A test covers a reload.
- **Test plan:** component test (two visibility events, a remount and a restore), manual script (switch tabs twice, reload, finish the session, read the history row).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/route.ts`.
- **Baseline:** `[x]` the hidden-only count, the zero start on restore and the server's overwrite with the sent value as read; `[ ]` a stored count. The lost count after a reload is a reading.
- **Arabic and RTL:** The counter is a locale digit. The help text is translated.

### AMB-41102 A session that the page drops when the end request fails

- **Parent / sub-features:** child of AMB-41100, children AMB-41102.1 (the finally), AMB-41102.2 (the retry), AMB-41102.3 (the server row)
- **What it does:** Sets what happens when the end request does not reach the server.
- **Rules and edge cases:**
  - 1. `endSession` sets a flag so it runs once, sends the PATCH, and then in a `finally` block clears the session, the timers, the gate and the reflection, and refetches. The `finally` runs when the request throws too, and the error is not caught here, so it goes up as an unhandled rejection from the tick or the gate.
  - 2. After a failed PATCH the page shows no session, while the server still has a running row. The refetch returns it as `running`, and the restore ref is non-null (AMB-41100), so it is not restored. The person sees an idle page, and the session stays open until something else ends it.
  - 3. The flag `endingRef` stays true after a failure until `armTimer` resets it, so the next try in the same visit is blocked as well.
  - 4. XP is shown only when the response says it was paid, so a failed completion shows nothing. The learner has finished 25 minutes and sees no reward and no error.
  - 5. The proposal: catch the error, keep the session and the flag reset, show a retry toast ("Could not save, trying again") and retry with a short back off. Clear the session only after a success or a clear refusal (a 404 or a 400).
  - 6. A running row that has passed its planned end by more than a day is ended by the server as abandoned (a proposal for the history rules in `397` to confirm).
  - 7. A test makes the PATCH fail once and expects a retry and one XP payment.
- **Data:** none.
- **API and events:** `PATCH /api/focus/:id`.
- **UI:** a toast and the running panel.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-41101.
- **Acceptance:**
  - [ ] A failed end keeps the session on screen.
  - [ ] The flag resets for the retry.
  - [ ] A toast tells the person.
  - [ ] XP is paid once.
  - [ ] A test covers one failure.
- **Test plan:** component test (the PATCH rejects, then succeeds), manual script (go offline at the end of a short session).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/route.ts`.
- **Baseline:** `[x]` the `finally` that clears everything, the uncaught error and the flag left true as read; `[ ]` a catch and a retry. The orphaned server row is a reading of the guards.
- **Arabic and RTL:** The toast is translated. The retry button sits at the end side.

### AMB-41103 A finish line frozen at the moment the minutes last changed

- **Parent / sub-features:** child of AMB-41100, children AMB-41103.1 (the effect), AMB-41103.2 (the text), AMB-41103.3 (the type)
- **What it does:** Sets the "done by" line and the session type the start form sends.
- **Rules and edge cases:**
  - 1. The finish line is computed in an effect with only `minutes` as a dependency. It uses `new Date()` at that moment, so a form left open for ten minutes still says "done by" a time that is ten minutes early. Pressing Start does not refresh it.
  - 2. The helper `finishTimeVisibility` in `packages/core/src/focus.ts` builds the string with a start now text and an arrow. It formats with the browser's hours and minutes in 24 hour style, so a 12 hour locale still shows 24 hour time. The arrow is a non-ascii character, and the string is English only.
  - 3. The type sent is chosen by length: up to 25 minutes is `pomodoro`, up to 50 is `deep`, and the rest is `custom`. A 25 minute session started from a free minutes box is a pomodoro even though the person did not pick it.
  - 4. A start with the finish line text of an old time has no effect on the server. The server records `plannedMinutes` and the page's own end time comes from the response time, so the line is display only.
  - 5. The proposal: refresh the line every 30 seconds while the form is open, write the time with the locale format and take the words from the translation table.
  - 6. The standard start does not require the phone protocol ticks (`protocol`), which are state with no gate. The Max Focus start gates on its pre-check (AMB-40600 covers the same habit in the detox wizard).
  - 7. A test uses fake timers, waits ten minutes and expects the line to move.
- **Data:** none.
- **API and events:** `POST /api/focus` with the planned minutes and the type.
- **UI:** the Standard tab starter.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `packages/core/src/focus.ts`.
- **Dependencies:** AMB-41102.
- **Acceptance:**
  - [ ] The line refreshes while the form is open.
  - [ ] The time follows the locale.
  - [ ] The text is translated and ascii-safe in the source.
  - [ ] The type rule is stated.
  - [ ] A test uses fake timers.
- **Test plan:** unit (the helper for 25 and 90 minutes at two times), component test (advance the clock by ten minutes), manual script (leave the form open and read the line).
- **Sources:** `apps/web/app/focus/page.tsx`, `packages/core/src/focus.ts`.
- **Baseline:** `[x]` the one-dependency effect, the 24 hour format and the length based type as read; `[ ]` a refresh and a locale format. Nothing was run.
- **Arabic and RTL:** The time uses locale digits and the locale clock. The arrow glyph flips or is replaced by a word in RTL.

### AMB-41104 A tab that snaps back, a lock that shows a shield it may not have and a screen that stays awake

- **Parent / sub-features:** child of AMB-41100, children AMB-41104.1 (the tab), AMB-41104.2 (the native apply), AMB-41104.3 (the presentation)
- **What it does:** Sets what the tabs do during a lock and what the Max Focus start leaves behind when part of it fails.
- **Rules and edge cases:**
  - 1. An effect switches to the Max Focus tab whenever a Max Focus lock is active and the tab is not Max Focus. A person who taps "Standard Focus" during a lock is switched back at the next render, so the tab seems dead. The tab buttons show no pressed state to a reader, and the active tab is shown by colour and a ring only.
  - 2. The lock query polls every 2 seconds while a lock is active and every 10 seconds otherwise, so the auto switch can lag by 10 seconds after a start from another device.
  - 3. The start function asks for fullscreen and keep awake first and then posts to the server. When the post fails, `onError` only shows a toast, and nothing releases the fullscreen and the screen wake lock. The release runs only in the exit gate's callback.
  - 4. On desktop the native apply call runs after the server accepted the lock. If it throws, the error goes to the console as a warning and the toast still says "Locked for N minutes. Distractions shielded." The server lock is real and the native watchdog is not applied, so the shield claim is not true for that case. The call also passes `strict: false` as a fixed value.
  - 5. The proposal: add `role="tablist"`, `aria-selected` and the tab keys, let a person view the Standard tab during a lock with a banner that says the lock is active, release the presentation on a failed start, and change the toast text to say when the native watchdog did not apply.
  - 6. The pairing token is read from the bridge query, and when that query has not loaded the call gets an empty token and fails the same way, so a fast click after load can hit this.
  - 7. A test fails the native call and expects a toast without the shield claim.
- **Data:** none.
- **API and events:** `POST /api/focus/max`, `GET /api/focus/max`.
- **UI:** the two tabs, the Max Focus start button and the toast.
- **Repo placement:** `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-41103.
- **Acceptance:**
  - [ ] Tabs have roles and a selected state.
  - [ ] A person can view the Standard tab during a lock.
  - [ ] A failed start releases the screen.
  - [ ] The toast reports a failed native apply.
  - [ ] A test covers the failed apply.
- **Test plan:** component test (the lock query returns active and the Standard tab is pressed, and the native call rejects), manual script (start Max Focus with the desktop watchdog stopped).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/max/route.ts`.
- **Baseline:** `[x]` the snap back effect, the 2 and 10 second polling, the console-only native error and the release only on exit as read; `[ ]` the roles, the release on failure and the honest toast. The native side is lane 25's, and was not run.
- **Arabic and RTL:** The tab order and arrow keys mirror in RTL. The toast is translated.
