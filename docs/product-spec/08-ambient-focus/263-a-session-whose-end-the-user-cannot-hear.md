# 08.263 Ambient focus: a session whose own end the user cannot hear

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A silenced alarm is AMB-25800, a session with the sound off is AMB-25100, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-26300 A session whose own end the user cannot hear

- **Parent / sub-features:** child of AMB-25800, children AMB-26300.1 (the deaf end), AMB-26300.2 (the user), AMB-26300.3 (limits)
- **What it does:** Lets a user run a session whose own end makes no sound, and never hides the end from their own screen.
- **Rules and edge cases:**
  - 1. A session whose end makes no sound still ends at its own time, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. The app never shows a session as running after an end the user cannot hear, on the rule in AMB-26304.
  - 3. A user who set a silent end sees the session ended when they look, on the rule in AMB-26301.
  - 4. The app never plays a sound the user asked not to have, on the rule in AMB-25800.
  - 5. A session with a silent end keeps the stretch it ran, on the rule in AMB-15603.
  - 6. The app never counts a silent end as a session that did not end, on the rule in AMB-26300.
  - 7. A user who starts a silent end session on a plane finds it working, on the rule in AMB-24700.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the session; states: silent end.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-25800.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] Nothing called running.
  - [ ] End shown on the screen.
  - [ ] No sound played.
  - [ ] Stretch kept.
- **Test plan:** unit (silent end), manual script (run a session with a silent end to its end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a session's own end at commit 37105ab and no rule covers an end the user cannot hear.
- **Arabic and RTL:** Direction independent.

### AMB-26301 An end the user finds later

- **Parent / sub-features:** child of AMB-26300, children AMB-26301.1 (the find), AMB-26301.2 (the user), AMB-26301.3 (limits)
- **What it does:** Shows a user when a session ended even if they looked away, and never tells them it is still running.
- **Rules and edge cases:**
  - 1. A user who looks at the app after a silent end sees the session ended and when, on the rule in AMB-26300.
  - 2. The app never shows such a session as running when the user comes back, on the rule in AMB-26304.
  - 3. A user who finds an ended session sees its own summary with no sound played for it, on the rule in AMB-15603.
  - 4. The app never plays a catch up sound for an end the user missed, on the rule in AMB-26300.
  - 5. A user who finds an ended session starts a new one the same way, on the rule in AMB-26301.
  - 6. The app never counts the time between the end and the user looking as listening, on the rule in AMB-15603.
  - 7. A user who finds an end a day later sees the same stretch, on the rule in AMB-26300.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the session; states: found later.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-26300.
- **Acceptance:**
  - [ ] Ended shown.
  - [ ] Nothing called running.
  - [ ] No catch up sound.
  - [ ] Time after the end not counted.
  - [ ] Same stretch a day later.
- **Test plan:** unit (return path), manual script (leave a silent end session and come back).
- **Sources:** our design.
- **Baseline:** no rule covers an end the user finds later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26302 An end the user set to vibrate

- **Parent / sub-features:** child of AMB-26300, children AMB-26302.1 (the vibration), AMB-26302.2 (the user), AMB-26302.3 (limits)
- **What it does:** Ends a session with a vibration and no sound, and never vibrates when the phone is set not to.
- **Rules and edge cases:**
  - 1. A session whose end the user set to vibrate ends with a vibration and no sound, on the rule in AMB-26300.
  - 2. The app never vibrates a phone the user set to silence, on the rule in AMB-26304.
  - 3. A user who set vibrate and put the phone in a pocket feels the end, on the rule in AMB-24500.
  - 4. The app never vibrates more than once for one end, on the rule in AMB-26302.
  - 5. A user who changes the setting mid session gets the end they chose at the start, on the rule in AMB-26300.
  - 6. The app never changes the phone's own vibrate setting, on the rule in AMB-26304.
  - 7. A session that ends on a phone with no vibration ends with no notice at all, on the rule in AMB-26301.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the session; states: vibrate.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-26300.
- **Acceptance:**
  - [ ] One vibration.
  - [ ] No sound.
  - [ ] Silence respected.
  - [ ] Setting untouched.
  - [ ] No notice without vibration.
- **Test plan:** unit (vibrate path), manual script (end a session set to vibrate).
- **Sources:** our design.
- **Baseline:** no rule covers an end the user set to vibrate at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26303 A session that ends while the phone is away

- **Parent / sub-features:** child of AMB-26300, children AMB-26303.1 (the away), AMB-26303.2 (the user), AMB-26303.3 (limits)
- **What it does:** Ends a session on time while the phone is in another room, and never plays a late notice when the user comes back.
- **Rules and edge cases:**
  - 1. A session ends at its own time with the phone in another room, on the rule in AMB-26300.
  - 2. The app never plays a notice when the user comes back to a session that ended, on the rule in AMB-26304.
  - 3. A user who comes back sees the summary and the time it ended, on the rule in AMB-26301.
  - 4. The app never keeps the sound playing in an empty room past the end, on the rule in AMB-26102.
  - 5. A user who comes back to an ended session starts a new one the same way, on the rule in AMB-26300.
  - 6. The app never counts the time the phone was away as a pause, on the rule in AMB-26303.
  - 7. A session that ended while the phone was away leaves the next one starting normally, on the rule in AMB-26302.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the session; states: phone away at the end.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-26300.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] No late notice.
  - [ ] End time shown.
  - [ ] Nothing plays past the end.
  - [ ] Not counted as a pause.
- **Test plan:** unit (away path), manual script (leave the phone in another room during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends while the phone is away at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26304 What a silent end never changes

- **Parent / sub-features:** child of AMB-26300, children AMB-26304.1 (the limits), AMB-26304.2 (the user), AMB-26304.3 (limits)
- **What it does:** Keeps a silent end a setting on one session, and never a change to when it ends, the phone, or the user's own record.
- **Rules and edge cases:**
  - 1. A silent end never changes when a session ends, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. A silent end never changes the session's own stretch, on the rule in AMB-15603.
  - 3. A silent end never changes the phone's own sound or vibrate settings, on the rule in AMB-26302.
  - 4. A silent end never changes the scene the session plays, on the rule in AMB-200.
  - 5. A silent end never changes the user's own default for new sessions, on the rule in AMB-26300.
  - 6. A silent end never changes another session's own end, on the rule in AMB-26303.
  - 7. A silent end never changes what a friend's own phone shows, on the rule in AMB-26001.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the session; states: any silent end.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-26300.
- **Acceptance:**
  - [ ] End time kept.
  - [ ] Stretch honest.
  - [ ] Phone untouched.
  - [ ] Scene untouched.
  - [ ] Default untouched.
- **Test plan:** unit (no stored change beyond the setting), manual script (run a silent end session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a silent end never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
