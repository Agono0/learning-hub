# 08.171 Ambient focus: opening the app during a session

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app in the background is AMB-9300 and the sound after the app closes is AMB-12800. Sessions run in the app shell.

### AMB-17100 Opening the app during a session

- **Parent / sub-features:** child of AMB-9300, children AMB-17100.1 (the open), AMB-17100.2 (the session), AMB-17100.3 (limits)
- **What it does:** Shows the running session at once when the user opens the app again.
- **Rules and edge cases:**
  - 1. Opening the app during a session shows the session screen and the app never shows the scene list first.
  - 2. The app keeps the session's own time counting and the app never resets it for an open.
  - 3. The app shows the scene as playing and the app never starts a second copy of its sound.
  - 4. The app never asks the user whether to resume.
  - 5. The app keeps the session's own length and its end time, on the rule in AMB-13600.
  - 6. The app never shows a line about opening the app.
  - 7. The app keeps the user's place in the session screen and the app never scrolls it.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: session running, opened.
- **Repo placement:** app shell (path unknown at 37105ab), db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-9300, AMB-12800, AMB-13600.
- **Acceptance:**
  - [ ] Session screen first.
  - [ ] Time kept.
  - [ ] No second sound.
  - [ ] No question asked.
  - [ ] End time kept.
- **Test plan:** unit (open during a session), manual script (start a session, leave the app, return).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds session rows at commit 37105ab and no rule covers opening the app during one.
- **Arabic and RTL:** Direction independent.

### AMB-17101 Opening the app when the session ended while it was closed

- **Parent / sub-features:** child of AMB-17100, children AMB-17101.1 (the end), AMB-17101.2 (the screen), AMB-17101.3 (limits)
- **What it does:** Shows the session's end plainly when it finished while the app was closed.
- **Rules and edge cases:**
  - 1. A session that ended while the app was closed shows its end screen at the next open and the app never shows it as running.
  - 2. The app shows the session's real length and the app never shows the time the app was closed as session time, on the rule in AMB-13600.
  - 3. The app records the session once and the app never records it again at the open, on the rule in AMB-11100.
  - 4. The app keeps the session's habit day marked, on the rule in AMB-13200.
  - 5. The app never shows a line about the app being closed.
  - 6. The app never plays the end chime again for a session that already ended, on the rule in AMB-11200.
  - 7. The app keeps the user's length for the next session as they set it, on the rule in AMB-14600.
- **Data:** the session row written at its end.
- **API and events:** the session's end is written by the app's own timer.
- **UI:** the session's end screen; states: ended while closed.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, session runtime (path unknown).
- **Dependencies:** AMB-17100, AMB-13600, AMB-11100.
- **Acceptance:**
  - [ ] End screen shown.
  - [ ] Real length.
  - [ ] Recorded once.
  - [ ] Habit day marked.
  - [ ] No second chime.
- **Test plan:** unit (end while closed), manual script (start a session, close the app, wait for its end).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session that ends while the app is closed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17102 Opening the app during a break

- **Parent / sub-features:** child of AMB-17100, children AMB-17102.1 (the break), AMB-17102.2 (the screen), AMB-17102.3 (limits)
- **What it does:** Shows the break screen, not the session screen, when the user opens the app during a break.
- **Rules and edge cases:**
  - 1. Opening the app during a break shows the break and its own time left and the app never shows the session as running.
  - 2. The app keeps the break's own time counting and the app never resets it.
  - 3. The app shows the way back to the session and the app never starts it on its own, on the rule in AMB-15900.
  - 4. The app never counts the break as working time, on the rule in AMB-13200.
  - 5. The app never asks the user whether the break is over.
  - 6. The app never shows a line about opening the app.
  - 7. The app keeps the session's own length across the break, on the rule in AMB-8700.
- **Data:** none.
- **API and events:** none.
- **UI:** the break screen; states: break running, opened.
- **Repo placement:** app shell (path unknown), db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-17100, AMB-15900, AMB-13200.
- **Acceptance:**
  - [ ] Break screen shown.
  - [ ] Time left right.
  - [ ] No session started.
  - [ ] Break not counted as work.
  - [ ] Length kept.
- **Test plan:** unit (open during a break), manual script (start a break, leave the app, return).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers opening the app during a break at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17103 Opening the app on a second device during a session

- **Parent / sub-features:** child of AMB-17100, children AMB-17103.1 (the device), AMB-17103.2 (the session), AMB-17103.3 (limits)
- **What it does:** Keeps a session on one device from being taken over by an open on another.
- **Rules and edge cases:**
  - 1. Opening the app on a second device during a session leaves the session running on the first and the app never moves it.
  - 2. The app shows the second device's own screen and the app never shows the first device's session as running there, on the rule in AMB-5800.
  - 3. The app never starts a second session on the second device on its own.
  - 4. The app never ends the first device's session for an open elsewhere.
  - 5. The app never shows a line about another device.
  - 6. The app keeps each device's own volume and length.
  - 7. The app records the session once for the reader, on the rule in AMB-5800.
- **Data:** none.
- **API and events:** none.
- **UI:** the app's start on the second device; states: session elsewhere.
- **Repo placement:** app shell (path unknown).
- **Dependencies:** AMB-17100, AMB-5800.
- **Acceptance:**
  - [ ] First device's session kept.
  - [ ] No session shown as running here.
  - [ ] No second session started.
  - [ ] No line shown.
  - [ ] Recorded once.
- **Test plan:** unit (open on a second device), manual script (start a session and open the app on another device).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an open on a second device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17104 What opening the app never does

- **Parent / sub-features:** child of AMB-17100, children AMB-17104.1 (no new session), AMB-17104.2 (no report), AMB-17104.3 (limits)
- **What it does:** Keeps an open from starting a session, changing one or reporting the user.
- **Rules and edge cases:**
  - 1. Opening the app never starts a session and the app never plays a scene for an open, on the rule in AMB-16200.
  - 2. The app never changes a running session's scene or its length for an open.
  - 3. The app never reports how often a user opens the app during a session.
  - 4. The app never counts an open as a session or as a break.
  - 5. The app never tells a focus partner that a user opened the app, on the rule in AMB-3600.
  - 6. The app never shows a line asking the user to keep the app open.
  - 7. The help states in one sentence that opening the app shows the session that is running.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17100, AMB-16200, AMB-3600.
- **Acceptance:**
  - [ ] No session started.
  - [ ] Session unchanged.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open the app during a session and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an open may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
