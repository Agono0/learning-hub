# 08.93 Ambient focus: the app in the background

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from the session record code and the audio engine. Everything below is our design unless a Sources line says otherwise. Session length is AMB-1900s and the record is AMB-2000s; this covers a user who leaves the app while a session runs.

### AMB-9100 A session that keeps running in the background

- **Parent / sub-features:** child of AMB-2000, children AMB-9100.1 (runs), AMB-9100.2 (timer), AMB-9100.3 (limits)
- **What it does:** Keeps a session going when a user switches away, since the point is to stop looking at the screen.
- **Rules and edge cases:**
  - 1. A session keeps playing and keeps recording when the app goes to the background.
  - 2. The timer keeps counting on the monotonic count, so a clock change does not move it (AMB-7300).
  - 3. The session's length and scene are unchanged by going to the background.
  - 4. The app never ends a session because the app went to the background.
  - 5. A test asserts the session records while backgrounded.
  - 6. A test asserts the length is unchanged.
  - 7. A test asserts no end on background.
- **Data:** session state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code, audio engine.
- **Dependencies:** AMB-2000
- **Acceptance:**
  - [ ] Runs in the background.
  - [ ] Timer keeps counting.
  - [ ] Length unchanged.
  - [ ] Never ended.
- **Test plan:** integration (background), unit (timer).
- **Sources:** our design.
- **Baseline:** `[ ]` background rules unstated.
- **Arabic and RTL:** Not applicable.

### AMB-9101 A session that ends while the app is in the background

- **Parent / sub-features:** child of AMB-9100, children AMB-9101.1 (end), AMB-9101.2 (notice), AMB-9101.3 (limits)
- **What it does:** Ends the session at its length whether or not anyone is looking.
- **Rules and edge cases:**
  - 1. A session whose length runs out in the background ends at its length and records it.
  - 2. The end notice is not sent while the app is in the background, since it is not a system notification (AMB-2400).
  - 3. On return the app shows the record view for that session, or the session screen when another session runs.
  - 4. The app never extends a session because nobody was looking.
  - 5. A test asserts the session ends at its length.
  - 6. A test asserts no notice is sent.
  - 7. A test asserts the screen on return.
- **Data:** session record.
- **API and events:** none.
- **UI:** the session screen and record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-9100
- **Acceptance:**
  - [ ] Ends at its length.
  - [ ] No notice.
  - [ ] Record shown on return.
  - [ ] No extension.
- **Test plan:** integration (background end), unit (notice).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an end in the background.
- **Arabic and RTL:** Not applicable.

### AMB-9102 The device sleeping during a session

- **Parent / sub-features:** child of AMB-9100, children AMB-9102.1 (sleep), AMB-9102.2 (record), AMB-9102.3 (limits)
- **What it does:** Keeps a sleeping device from being recorded as time that played.
- **Rules and edge cases:**
  - 1. Where the device sleeps and the audio stops, the session pauses and states why on return (AMB-7202).
  - 2. The paused stretch counts no minutes, and the record states the pause.
  - 3. The app never counts a sleeping stretch as time worked.
  - 4. The app never restarts the session on return without the user's action.
  - 5. A test asserts the pause is recorded.
  - 6. A test asserts no minutes for the sleep.
  - 7. A test asserts no automatic restart.
- **Data:** session record.
- **API and events:** none.
- **UI:** the session screen and record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-9100
- **Acceptance:**
  - [ ] Pause recorded.
  - [ ] No minutes for sleep.
  - [ ] Reason stated.
  - [ ] No automatic restart.
- **Test plan:** integration (sleep), unit (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a sleeping device.
- **Arabic and RTL:** The line is translated.

### AMB-9103 Coming back to the app

- **Parent / sub-features:** child of AMB-9100, children AMB-9103.1 (screen), AMB-9103.2 (nothing asked), AMB-9103.3 (limits)
- **What it does:** Keeps a return from asking a user to explain where they were.
- **Rules and edge cases:**
  - 1. On return the app shows the session screen with the time left, and nothing else.
  - 2. The app never asks whether the user was working, never asks to confirm the session and never asks to resume.
  - 3. The app never shows a summary on return and never states how long the app was away.
  - 4. The app never treats a return as a new session.
  - 5. A test asserts the session screen.
  - 6. A test asserts nothing is asked.
  - 7. A test asserts no summary appears.
- **Data:** session state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-9100
- **Acceptance:**
  - [ ] Session screen shown.
  - [ ] Nothing asked.
  - [ ] No summary.
  - [ ] Not a new session.
- **Test plan:** integration (return), unit (screen).
- **Sources:** our design.
- **Baseline:** `[ ]` return rules unstated.
- **Arabic and RTL:** The screen mirrors.

### AMB-9104 What background running does not promise

- **Parent / sub-features:** child of AMB-9100, children AMB-9104.1 (no guarantee), AMB-9104.2 (wording), AMB-9104.3 (limits)
- **What it does:** States honestly that a device may stop the app, since that is outside the app.
- **Rules and edge cases:**
  - 1. No copy promises that a session always runs to its end in the background.
  - 2. The app states nothing about the device's own limits on background apps.
  - 3. No copy blames the user for switching apps or locking the screen.
  - 4. The help states that a session keeps running when the app is in the background, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no guarantee string exists.
  - 7. A test asserts no blame string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9100
- **Acceptance:**
  - [ ] No guarantee.
  - [ ] No device claims.
  - [ ] No blame.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
