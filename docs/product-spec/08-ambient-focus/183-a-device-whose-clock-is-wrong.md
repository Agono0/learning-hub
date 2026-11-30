# 08.183 Ambient focus: a device whose clock is wrong

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The time left is AMB-7900 and a session that reaches its length is AMB-13600. The session clock lives in `apps/web/src/lib/use-global-timer.tsx`.

### AMB-18300 A device whose clock is wrong

- **Parent / sub-features:** child of AMB-7900, children AMB-18300.1 (the clock), AMB-18300.2 (the session), AMB-18300.3 (limits)
- **What it does:** Keeps a session's own length counting even when the device's clock jumps.
- **Rules and edge cases:**
  - 1. A session on a device whose clock jumps forward keeps counting from where it was and the app never ends at once.
  - 2. A clock that jumps back does not restart the session and the app never sets the time left back to the full length.
  - 3. The app counts the session by the time it has run and the app never counts it by the device's wall clock, on the rule in AMB-13600.
  - 4. The app never shows a line about a clock.
  - 5. The app keeps the session's own length and its own record.
  - 6. The app never asks the user to fix the device's clock.
  - 7. A device whose clock is set by its network behaves the same as one set by hand.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: clock steady, clock jumped.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-7900, AMB-13600.
- **Acceptance:**
  - [ ] Counting continues.
  - [ ] No reset on a backward jump.
  - [ ] Time run counted.
  - [ ] No clock line.
  - [ ] Length and record kept.
- **Test plan:** unit (clock jump), manual script (change the device clock during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and no rule covers a device clock that jumps.
- **Arabic and RTL:** The time follows the page's direction and the user's own digits.

### AMB-18301 A session's record on a wrong clock

- **Parent / sub-features:** child of AMB-18300, children AMB-18301.1 (the record), AMB-18301.2 (the day), AMB-18301.3 (limits)
- **What it does:** Keeps a session's own length right in its record even when the device's clock was wrong.
- **Rules and edge cases:**
  - 1. A session run on a wrong clock records its own length as it ran and the app never records a negative or an empty length.
  - 2. The app never moves a session to another day for a clock that was wrong, on the rule in AMB-13200.
  - 3. The app keeps the session's own start and end in the order they happened.
  - 4. The app never shows a line about a wrong clock in the record.
  - 5. The app keeps a habit day marked once, on the rule in AMB-13200.
  - 6. The app never deletes a session whose times look impossible.
  - 7. A record read later shows the same length the session had on the screen.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the record; states: wrong clock.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-18300, AMB-13200.
- **Acceptance:**
  - [ ] Real length recorded.
  - [ ] Day not moved.
  - [ ] Start before end.
  - [ ] No clock line.
  - [ ] Session kept.
- **Test plan:** unit (record with a clock jump), manual script (change the clock mid session and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` stores sessions at commit 37105ab and no rule covers a wrong clock in a record.
- **Arabic and RTL:** Direction independent.

### AMB-18302 A session that crosses a clock change for daylight

- **Parent / sub-features:** child of AMB-18300, children AMB-18302.1 (the change), AMB-18302.2 (the session), AMB-18302.3 (limits)
- **What it does:** Keeps a session's own length right when the device's clock moves for the season.
- **Rules and edge cases:**
  - 1. A session that crosses a change of hour keeps its own length and the app never adds or loses an hour.
  - 2. The app keeps the session's own start and end in the order they happened.
  - 3. The app never shows a line about a change of hour.
  - 4. The app keeps the habit day as the user's own day, on the rule in AMB-13200.
  - 5. The app never moves a session to the next day for a change of hour.
  - 6. The app keeps the session's own scene and volume.
  - 7. A user whose device does not change its hour sees the same behaviour.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: hour change.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-18300, AMB-13200.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Start before end.
  - [ ] No line shown.
  - [ ] Day unchanged.
  - [ ] Scene and volume kept.
- **Test plan:** unit (hour change), manual script (run a session across a change of hour).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session across a change of hour at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18303 A time left shown on a wrong clock

- **Parent / sub-features:** child of AMB-18300, children AMB-18303.1 (the time left), AMB-18303.2 (the screen), AMB-18303.3 (limits)
- **What it does:** Keeps the time left counting down without jumping when the device's clock moves.
- **Rules and edge cases:**
  - 1. The time left counts down once a second and the app never jumps it for a clock that moves.
  - 2. The app never shows a time left longer than the session's own length, on the rule in AMB-7900.
  - 3. The app never shows a time left below zero.
  - 4. The app keeps the same figure on a second device, on the rule in AMB-5600.
  - 5. The app never shows a line about the time.
  - 6. The app keeps the figure in the user's own digits, on the rule in AMB-5200.
  - 7. A session paused by the user shows the same figure it had when it paused.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: counting.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-18300, AMB-7900, AMB-5600.
- **Acceptance:**
  - [ ] Counts once a second.
  - [ ] Never above the length.
  - [ ] Never below zero.
  - [ ] Same on a second device.
  - [ ] User's digits used.
- **Test plan:** unit (countdown with a clock jump), manual script (change the clock and watch the time left).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers the time left with a wrong clock at commit 37105ab.
- **Arabic and RTL:** The figure keeps the page's direction and the user's own digits.

### AMB-18304 What a wrong clock never does

- **Parent / sub-features:** child of AMB-18300, children AMB-18304.1 (no ending), AMB-18304.2 (no report), AMB-18304.3 (limits)
- **What it does:** Keeps a wrong clock from ending sessions, losing records or reaching anyone else.
- **Rules and edge cases:**
  - 1. A wrong clock never ends a session early or stretches it.
  - 2. The app never loses a session because its own times look impossible.
  - 3. The app never reports a device's clock to anyone.
  - 4. The app never sets the device's own clock.
  - 5. The app never tells a focus partner that a user's session looked odd, on the rule in AMB-3600.
  - 6. The app never asks the network for the right time to run a session, on the rule in AMB-2300.
  - 7. The help states in one sentence that a session counts the time it runs.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18300, AMB-3600, AMB-2300.
- **Acceptance:**
  - [ ] Session not ended early.
  - [ ] No record lost.
  - [ ] Nothing reported.
  - [ ] Device clock untouched.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (change the clock mid session and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a wrong clock may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
