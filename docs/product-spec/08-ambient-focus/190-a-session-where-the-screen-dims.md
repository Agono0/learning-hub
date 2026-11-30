# 08.190 Ambient focus: a session where the screen dims

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Do not disturb for a session is AMB-3200 and the time left is AMB-7900. The session screen path is unknown at 37105ab.

### AMB-19000 A session where the screen dims

- **Parent / sub-features:** child of AMB-3200, children AMB-19000.1 (the dim), AMB-19000.2 (the session), AMB-19000.3 (limits)
- **What it does:** Keeps a session running when the device dims or turns its screen off.
- **Rules and edge cases:**
  - 1. A session on a screen that dims keeps running and the app never pauses it.
  - 2. A session on a screen that turns off keeps running and the app never ends it.
  - 3. The app keeps the session's own time and its own length through either.
  - 4. The app shows the time left when the screen comes back, on the rule in AMB-7900.
  - 5. The app never shows a line about a screen.
  - 6. The app keeps the scene playing where the system allows it, on the rule in AMB-17502.
  - 7. A session that ends while the screen is off shows its end when the screen comes back and the app never loses it.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: dimmed, off, back.
- **Repo placement:** session screen (path unknown at 37105ab), `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-3200, AMB-7900, AMB-17502.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Time kept.
  - [ ] Time left on return.
  - [ ] No screen line.
  - [ ] End shown on return.
- **Test plan:** unit (screen off), manual script (start a session and let the screen turn off).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and no rule covers a screen that dims or turns off.
- **Arabic and RTL:** Direction independent.

### AMB-19001 A session whose screen stays on

- **Parent / sub-features:** child of AMB-19000, children AMB-19001.1 (the setting), AMB-19001.2 (the session), AMB-19001.3 (limits)
- **What it does:** Keeps the app from holding a screen on longer than the user asked.
- **Rules and edge cases:**
  - 1. A session with the screen kept on holds it on for the session's own length and the app never holds it longer, on the rule in AMB-3200.
  - 2. The app releases the screen when the session ends.
  - 3. The app never changes the device's own screen setting.
  - 4. The app never shows a line about a screen.
  - 5. The app keeps the user's own setting for the next session.
  - 6. A session the user ends early releases the screen at once.
  - 7. A device that dims anyway keeps the session running, on the rule in AMB-19000.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: screen held, released.
- **Repo placement:** session screen (path unknown at 37105ab).
- **Dependencies:** AMB-19000, AMB-3200.
- **Acceptance:**
  - [ ] Held for the session.
  - [ ] Released at the end.
  - [ ] Device setting untouched.
  - [ ] Early end releases.
  - [ ] Dimming keeps the session.
- **Test plan:** unit (screen hold), manual script (run a session with the screen kept on).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers keeping the screen on for a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19002 A session where the user turns the screen off by hand

- **Parent / sub-features:** child of AMB-19000, children AMB-19002.1 (the press), AMB-19002.2 (the session), AMB-19002.3 (limits)
- **What it does:** Keeps a session running when the user turns the screen off on purpose.
- **Rules and edge cases:**
  - 1. A session whose screen the user turns off by hand keeps running and the app never treats it as an end.
  - 2. The app keeps the session's own length counting.
  - 3. The app never shows a line about a screen.
  - 4. The app keeps the scene playing where the system allows it.
  - 5. The app keeps the session's own record for when it ends.
  - 6. The app never asks the user to keep the screen on.
  - 7. A user who comes back and ends the session finds its real length, on the rule in AMB-4000.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: off by hand.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-19000, AMB-4000.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Length counts.
  - [ ] No prompt to keep it on.
  - [ ] Real length on return.
  - [ ] No screen line.
- **Test plan:** unit (screen off by the user), manual script (start a session and turn the screen off).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a user turning the screen off during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19003 A dimmed screen in a study room

- **Parent / sub-features:** child of AMB-19000, children AMB-19003.1 (the room), AMB-19003.2 (the screen), AMB-19003.3 (limits)
- **What it does:** Keeps a room's own screen from dimming for one person's session.
- **Rules and edge cases:**
  - 1. A session in a room dims its own device and the app never holds a shared screen on, on the rule in AMB-17903.
  - 2. The app keeps the room's own time on the shared screen as it was.
  - 3. The app never changes another device's screen.
  - 4. The app never shows a line about a screen in a room.
  - 5. The app keeps each person's own setting for their own device.
  - 6. A room's screen that dims keeps the session running, on the rule in AMB-19000.
  - 7. A person who leaves a room releases their own screen at once.
- **Data:** none.
- **API and events:** none.
- **UI:** the room screen; states: dimmed.
- **Repo placement:** `apps/worker/src/study-room.ts`.
- **Dependencies:** AMB-19000, AMB-17903.
- **Acceptance:**
  - [ ] Only own device held.
  - [ ] Shared screen untouched.
  - [ ] No line in the room.
  - [ ] Session keeps running.
  - [ ] Leaving releases the screen.
- **Test plan:** unit (room screen), manual script (run a session in a room and let a device dim).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a dimmed screen in a study room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19004 What a dimmed screen never does

- **Parent / sub-features:** child of AMB-19000, children AMB-19004.1 (no ending), AMB-19004.2 (no report), AMB-19004.3 (limits)
- **What it does:** Keeps a dim screen from ending a session, losing its record or reporting the user.
- **Rules and edge cases:**
  - 1. A dim or dark screen never ends a session or pauses its timer.
  - 2. The app never loses a session record for a screen that turned off.
  - 3. The app never reports how long a user's screen was off.
  - 4. The app never tells a focus partner that a user's screen was off, on the rule in AMB-3600.
  - 5. The app never keeps the screen on against the user's own setting.
  - 6. The app never counts a session as unfinished for a dark screen, on the rule in AMB-4000.
  - 7. The help states in one sentence that a session runs with the screen on or off.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-19000, AMB-3600, AMB-4000.
- **Acceptance:**
  - [ ] Session not ended.
  - [ ] No record lost.
  - [ ] Nothing reported.
  - [ ] Screen not held.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (let a screen turn off during a session and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a dimmed screen may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
