# 08.379 Ambient focus: a session never silences the phone's own alarms

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session whose end notice is spoken is AMB-34200, the sound's own volume is AMB-33000, and the sound engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-37900 A session never silences the phone's own alarms

- **Parent / sub-features:** child of AMB-34200, children AMB-37900.1 (the alarm), AMB-37900.2 (the user), AMB-37900.3 (limits)
- **What it does:** Lets the phone's own alarm ring through a session, and never turns it down for the scene.
- **Rules and edge cases:**
  - 1. A phone's own alarm rings through a session, on the rule in AMB-34200.
  - 2. The app never turns an alarm down for a scene, on the rule in AMB-37904.
  - 3. A user who sets it sees the alarm named in plain words, on the rule in AMB-37900.
  - 4. The app never changes the phone's own alarm settings, on the rule in AMB-37900.
  - 5. A user who listens hears the alarm over the scene, on the rule in AMB-37902.
  - 6. The app never counts the alarm as part of the scene, on the rule in AMB-37904.
  - 7. A user who dismisses it hears the scene carry on, on the rule in AMB-37901.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: alarm rings through.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Alarm rings.
  - [ ] Nothing turned down.
  - [ ] Alarm named.
  - [ ] Alarm settings kept.
  - [ ] Scene carries on.
- **Test plan:** unit (alarm path), manual script (ring an alarm during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers the phone's own alarms.
- **Arabic and RTL:** Direction independent.

### AMB-37901 A timer the user sets beside the session

- **Parent / sub-features:** child of AMB-37900, children AMB-37901.1 (the timer), AMB-37901.2 (the user), AMB-37901.3 (limits)
- **What it does:** Rings a timer the user set beside a session, and never leaves it silent because the scene plays.
- **Rules and edge cases:**
  - 1. A timer the user set rings beside a session, on the rule in AMB-34200.
  - 2. The app never leaves a timer silent because a scene plays, on the rule in AMB-37904.
  - 3. A user who sets it sees it named apart from the session, on the rule in AMB-37901.
  - 4. The app never changes the timer's own length for the scene, on the rule in AMB-37901.
  - 5. A user who hears it sees the timer and the session as two things, on the rule in AMB-37900.
  - 6. The app never counts the timer as the session's own end, on the rule in AMB-37904.
  - 7. A user who stops the timer sees the session carry on, on the rule in AMB-37901.
- **Data:** the timer's own end time.
- **API and events:** none.
- **UI:** the session screen; states: a timer beside it.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37900.
- **Acceptance:**
  - [ ] Timer rings.
  - [ ] Nothing silent.
  - [ ] Named apart.
  - [ ] Length kept.
  - [ ] Session carries on.
- **Test plan:** unit (timer path), manual script (set a kitchen timer beside a session).
- **Sources:** our design.
- **Baseline:** no rule covers a timer set beside a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37902 A call the user must not miss

- **Parent / sub-features:** child of AMB-37900, children AMB-37902.1 (the call), AMB-37902.2 (the user), AMB-37902.3 (limits)
- **What it does:** Lets a call ring through a session at its own volume, and never leaves it muffled under the scene.
- **Rules and edge cases:**
  - 1. A call rings through a session at its own volume, on the rule in AMB-34200.
  - 2. The app never leaves a call muffled under a scene, on the rule in AMB-37904.
  - 3. A user who sets it sees which callers ring through, on the rule in AMB-37902.
  - 4. The app never changes the phone's own call settings, on the rule in AMB-37902.
  - 5. A user who hears it sees the session paused for the call, on the rule in AMB-37900.
  - 6. The app never counts the call as a scene layer, on the rule in AMB-37904.
  - 7. A user who ignores the call sees the session carry on, on the rule in AMB-37902.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: call rings through.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37900.
- **Acceptance:**
  - [ ] Call rings.
  - [ ] Nothing muffled.
  - [ ] Callers named.
  - [ ] Call settings kept.
  - [ ] Session carries on.
- **Test plan:** unit (call path), manual script (call the phone during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a call ringing through a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37903 A scene the user turns up over a ringing alarm

- **Parent / sub-features:** child of AMB-37900, children AMB-37903.1 (the raise), AMB-37903.2 (the user), AMB-37903.3 (limits)
- **What it does:** Keeps a ringing alarm louder than a scene the user turns up, and never lets the scene drown it.
- **Rules and edge cases:**
  - 1. An alarm stays louder than a raised scene, on the rule in AMB-34200.
  - 2. The app never lets a scene drown an alarm, on the rule in AMB-37904.
  - 3. A user who raises the scene sees the alarm still above it, on the rule in AMB-37903.
  - 4. The app never changes the alarm's own volume for the scene, on the rule in AMB-37903.
  - 5. A user who listens hears the alarm clearly, on the rule in AMB-37900.
  - 6. The app never counts the raise as a fault, on the rule in AMB-37904.
  - 7. A user who lowers the scene hears both as before, on the rule in AMB-37903.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: alarm above the scene.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37900.
- **Acceptance:**
  - [ ] Alarm on top.
  - [ ] Nothing drowned.
  - [ ] Alarm volume kept.
  - [ ] Heard clearly.
  - [ ] Lowering works.
- **Test plan:** unit (raise path), manual script (raise a scene while an alarm rings).
- **Sources:** our design.
- **Baseline:** no rule covers a scene turned up over a ringing alarm at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37904 What a session never does to the phone's own notices

- **Parent / sub-features:** child of AMB-37900, children AMB-37904.1 (the limits), AMB-37904.2 (the user), AMB-37904.3 (limits)
- **What it does:** Keeps a session a sound of its own, and never a change to the phone's own alarms, calls or notices.
- **Rules and edge cases:**
  - 1. A session never changes the phone's own alarm settings, on the rule in AMB-37904.
  - 2. A session never changes the phone's own call settings, on the rule in AMB-37904.
  - 3. A session never silences another app's own notices, on the rule in AMB-37904.
  - 4. A session never changes the phone's own system volume, on the rule in AMB-33000.
  - 5. A session never changes the user's own do not disturb, on the rule in AMB-37904.
  - 6. A session never changes the sound's own layers, on the rule in AMB-37904.
  - 7. A session never changes another device's own notices, on the rule in AMB-37904.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37900.
- **Acceptance:**
  - [ ] Alarms kept.
  - [ ] Calls kept.
  - [ ] Notices kept.
  - [ ] System volume kept.
  - [ ] Do not disturb kept.
- **Test plan:** unit (no stored change), manual script (run a session and compare the phone's settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a session never does to the phone's own notices at commit 37105ab.
- **Arabic and RTL:** Direction independent.
