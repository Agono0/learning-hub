# 08.258 Ambient focus: a timer alarm the user silences before it rings

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The device's alarm sounding during a session is AMB-6300, the timer is `packages/core/src/focus-timer.ts`, and a session with the sound off is AMB-25100.

### AMB-25800 A timer alarm the user silences before it rings

- **Parent / sub-features:** child of AMB-6300, children AMB-25800.1 (the silence), AMB-25800.2 (the user), AMB-25800.3 (limits)
- **What it does:** Lets a user silence a session's own end before it rings and keeps the session's own stretch honest.
- **Rules and edge cases:**
  - 1. A user silences a session's own alarm and the session still ends at its time, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. The app never keeps a session running because its alarm was silenced, on the rule in AMB-25804.
  - 3. A user who silences the alarm sees the session ended with no sound, on the rule in AMB-25801.
  - 4. The app never plays another sound in the silenced alarm's place, on the rule in AMB-25804.
  - 5. A user who silences one session's alarm and starts another hears the next one, on the rule in AMB-25800.
  - 6. The app never counts a silenced alarm as a session that did not end, on the rule in AMB-15603.
  - 7. A user who silences the alarm before the session starts keeps the session's own end on screen, on the rule in AMB-25801.
- **Data:** the session's own alarm.
- **API and events:** none.
- **UI:** the session; states: alarm silenced.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own alarm.
- **Dependencies:** AMB-6300.
- **Acceptance:**
  - [ ] Session ends on time.
  - [ ] No sound.
  - [ ] No substitute sound.
  - [ ] Next session rings.
  - [ ] End still shown.
- **Test plan:** unit (alarm setting), manual script (silence an alarm and run the session out).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a session's own alarm at commit 37105ab and no rule covers silencing it.
- **Arabic and RTL:** Direction independent.

### AMB-25801 A silenced alarm the user turns back on

- **Parent / sub-features:** child of AMB-25800, children AMB-25801.1 (the turn on), AMB-25801.2 (the user), AMB-25801.3 (limits)
- **What it does:** Rings a session's own alarm again when the user turns it back on, and never at a time that already passed.
- **Rules and edge cases:**
  - 1. A user turns a silenced alarm back on and the session rings at its end, on the rule in AMB-25800.
  - 2. The app never rings an alarm for a time that already passed, on the rule in AMB-25804.
  - 3. A user who turns the alarm on mid session hears the same sound as before, on the rule in AMB-25801.
  - 4. The app never changes the session's own end when the alarm comes back, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A user who turns the alarm on after the session ended gets no ring, on the rule in AMB-25800.
  - 6. The app never counts the turn back on as a new session, on the rule in AMB-15603.
  - 7. A user who turns the alarm on with the phone's own sound off hears nothing and sees the end, on the rule in AMB-25103.
- **Data:** the session's own alarm.
- **API and events:** none.
- **UI:** the session; states: alarm on.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own alarm.
- **Dependencies:** AMB-25800.
- **Acceptance:**
  - [ ] Rings at the end.
  - [ ] Never late.
  - [ ] Same sound.
  - [ ] End unchanged.
  - [ ] Nothing rings after.
- **Test plan:** unit (alarm on path), manual script (silence then restore an alarm).
- **Sources:** our design.
- **Baseline:** no rule covers a silenced alarm turned back on at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25802 A silenced alarm and the phone's own alarms

- **Parent / sub-features:** child of AMB-25800, children AMB-25802.1 (the phone), AMB-25802.2 (the user), AMB-25802.3 (limits)
- **What it does:** Keeps a session's own alarm apart from the phone's own alarms, and never silences one of those.
- **Rules and edge cases:**
  - 1. A user silences a session's own alarm and the phone's own alarms still ring, on the rule in AMB-6300.
  - 2. The app never turns off a phone's own alarm, on the rule in AMB-25804.
  - 3. A user whose phone alarm rings during a session hears both, on the rule in AMB-6300.
  - 4. The app never pauses the session for a phone alarm, on the rule in AMB-25800.
  - 5. A user who silences the phone's own alarm hears the session's own end if it is on, on the rule in AMB-25801.
  - 6. The app never reads the phone's own alarm list, on the rule in AMB-25804.
  - 7. A session that ends while a phone alarm rings shows its own end beside it, on the rule in `packages/core/src/focus-timer.ts`.
- **Data:** the session's own alarm.
- **API and events:** none.
- **UI:** the session; states: phone alarm during a session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own alarm.
- **Dependencies:** AMB-25800.
- **Acceptance:**
  - [ ] Phone alarms untouched.
  - [ ] Both audible.
  - [ ] Session keeps running.
  - [ ] Alarm list not read.
  - [ ] Own end shown.
- **Test plan:** unit (phone alarm path), manual script (let a phone alarm ring during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a silenced alarm and the phone's own alarms at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25803 A silenced alarm on a session the user shares

- **Parent / sub-features:** child of AMB-25800, children AMB-25803.1 (the share), AMB-25803.2 (the user), AMB-25803.3 (limits)
- **What it does:** Keeps a silenced alarm to the user's own device and never silences an alarm for anyone else.
- **Rules and edge cases:**
  - 1. A scene the user shares carries no alarm setting, on the rule in AMB-22300.
  - 2. The app never silences another person's own session alarm, on the rule in AMB-25804.
  - 3. A person who plays the shared scene gets their own device's alarm, on the rule in AMB-25800.
  - 4. The app never tells the other person that the user silenced their own, on the rule in AMB-25803.
  - 5. A user who silences their alarm and shares the scene sends it as it was, on the rule in AMB-22300.
  - 6. The app never counts a left out alarm setting as a broken scene, on the rule in AMB-25801.
  - 7. A user who turns the alarm back on and shares again sends the same scene, on the rule in AMB-25802.
- **Data:** the session's own alarm.
- **API and events:** none.
- **UI:** the session; states: shared with a silenced alarm.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own alarm.
- **Dependencies:** AMB-25800.
- **Acceptance:**
  - [ ] No setting sent.
  - [ ] Others' alarms untouched.
  - [ ] Same scene both times.
  - [ ] Nothing told.
  - [ ] Not called broken.
- **Test plan:** unit (share payload), manual script (share a scene with a silenced alarm).
- **Sources:** our design.
- **Baseline:** no rule covers a silenced alarm on a shared session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25804 What a silenced alarm never changes

- **Parent / sub-features:** child of AMB-25800, children AMB-25804.1 (the limits), AMB-25804.2 (the user), AMB-25804.3 (limits)
- **What it does:** Keeps a silenced alarm a setting on one session, and never a change to when the session ends or to the user's own record.
- **Rules and edge cases:**
  - 1. A silenced alarm never changes when a session ends, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. A silenced alarm never changes the session's own stretch, on the rule in AMB-15603.
  - 3. A silenced alarm never changes the phone's own sound settings, on the rule in AMB-25103.
  - 4. A silenced alarm never changes the scene the session plays, on the rule in AMB-200.
  - 5. A silenced alarm never changes another session's own alarm, on the rule in AMB-25803.
  - 6. A silenced alarm never changes the user's own default for new sessions, on the rule in AMB-25800.
  - 7. A silenced alarm never changes the phone's own alarms, on the rule in AMB-6300.
- **Data:** the session's own alarm.
- **API and events:** none.
- **UI:** the session; states: any silenced alarm.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own alarm.
- **Dependencies:** AMB-25800.
- **Acceptance:**
  - [ ] End time kept.
  - [ ] Stretch honest.
  - [ ] Phone untouched.
  - [ ] Scene untouched.
  - [ ] Default untouched.
- **Test plan:** unit (no stored change beyond the alarm), manual script (silence an alarm and read the session).
- **Sources:** our design.
- **Baseline:** no rule covers what a silenced alarm never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
