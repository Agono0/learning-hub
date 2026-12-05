# 08.370 Ambient focus: a session in a car with the phone connected

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session run while walking is AMB-35000, a session run while another app plays audio is AMB-36500, and sound output lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-37000 A session in a car with the phone connected

- **Parent / sub-features:** child of AMB-35000, children AMB-37000.1 (the car), AMB-37000.2 (the user), AMB-37000.3 (limits)
- **What it does:** Plays a session through the car's own speakers when the phone connects, and never takes over the car's own radio without the user saying so.
- **Rules and edge cases:**
  - 1. A session plays through the car's own speakers, on the rule in AMB-35000.
  - 2. The app never takes over the car's own radio without the user, on the rule in AMB-37004.
  - 3. A user who connects sees where the sound goes, on the rule in AMB-37000.
  - 4. The app never changes the session's own sound for the car, on the rule in AMB-37000.
  - 5. A user who listens hears the sound at the car's own volume, on the rule in AMB-37002.
  - 6. The app never counts the car as a new session, on the rule in AMB-37004.
  - 7. A user who unplugs sees the sound move back to the phone, on the rule in AMB-37001.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: in the car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-35000.
- **Acceptance:**
  - [ ] Plays in the car.
  - [ ] Radio left alone.
  - [ ] Route shown.
  - [ ] Sound kept.
  - [ ] Unplug moves it back.
- **Test plan:** unit (car path), manual script (connect the phone to a car and start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers a connected car.
- **Arabic and RTL:** Direction independent.

### AMB-37001 A car that takes the sound back for a call

- **Parent / sub-features:** child of AMB-37000, children AMB-37001.1 (the call), AMB-37001.2 (the user), AMB-37001.3 (limits)
- **What it does:** Gives the car's speakers back for a call and picks the session up after, and never plays the sound over a call.
- **Rules and edge cases:**
  - 1. A call takes the car's speakers and the session waits, on the rule in AMB-35000.
  - 2. The app never plays a session over a call, on the rule in AMB-37004.
  - 3. A user who takes the call sees the session paused, on the rule in AMB-37001.
  - 4. The app never changes the session's own clock for the wait, on the rule in AMB-37001.
  - 5. A user who ends the call hears the session carry on, on the rule in AMB-37000.
  - 6. The app never counts the wait as a finished session, on the rule in AMB-37004.
  - 7. A user who ends the session during the call sees it stay ended, on the rule in AMB-37001.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: call in the car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37000.
- **Acceptance:**
  - [ ] Waits for the call.
  - [ ] Nothing over a call.
  - [ ] State shown.
  - [ ] Clock kept.
  - [ ] Carries on after.
- **Test plan:** unit (call path), manual script (take a call through the car mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a car taking the sound back for a call at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37002 A car whose own volume the user changes

- **Parent / sub-features:** child of AMB-37000, children AMB-37002.1 (the volume), AMB-37002.2 (the user), AMB-37002.3 (limits)
- **What it does:** Follows the car's own volume as the user sets it, and never raises the session past it.
- **Rules and edge cases:**
  - 1. A session follows the car's own volume, on the rule in AMB-35000.
  - 2. The app never raises a session past the car's own setting, on the rule in AMB-37004.
  - 3. A user who changes it sees the level named, on the rule in AMB-37002.
  - 4. The app never changes the car's own volume for the session, on the rule in AMB-37002.
  - 5. A user who listens hears the level the car shows, on the rule in AMB-37000.
  - 6. The app never counts the level as a session setting, on the rule in AMB-37004.
  - 7. A user who unplugs sees the phone's own level again, on the rule in AMB-37002.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: car volume.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37000.
- **Acceptance:**
  - [ ] Follows the car.
  - [ ] Nothing above it.
  - [ ] Level named.
  - [ ] Car volume untouched.
  - [ ] Phone level returns.
- **Test plan:** unit (volume path), manual script (change the car's volume mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a car whose own volume changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37003 A session that starts when the car starts moving

- **Parent / sub-features:** child of AMB-37000, children AMB-37003.1 (the start), AMB-37003.2 (the user), AMB-37003.3 (limits)
- **What it does:** Starts a session when the car begins to move if the user asked for it, and never starts one by itself.
- **Rules and edge cases:**
  - 1. A session starts when the car moves if the user asked, on the rule in AMB-35000.
  - 2. The app never starts a session by itself without that ask, on the rule in AMB-37004.
  - 3. A user who asked sees the rule named in plain words, on the rule in AMB-37003.
  - 4. The app never changes the session's own sound for the start, on the rule in AMB-37003.
  - 5. A user who drives hears the sound begin, on the rule in AMB-37000.
  - 6. The app never counts a stopped car as a pause, on the rule in AMB-37004.
  - 7. A user who turns the rule off sees the session wait for a tap, on the rule in AMB-37003.
- **Data:** the session's own start.
- **API and events:** none.
- **UI:** the session screen; states: starts with the car.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37000.
- **Acceptance:**
  - [ ] Starts as asked.
  - [ ] Nothing by itself.
  - [ ] Rule named.
  - [ ] Sound kept.
  - [ ] Turning it off works.
- **Test plan:** unit (start path), manual script (ask for the rule and drive off).
- **Sources:** our design.
- **Baseline:** no rule covers a session that starts when the car moves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37004 What a connected car never changes

- **Parent / sub-features:** child of AMB-37000, children AMB-37004.1 (the limits), AMB-37004.2 (the user), AMB-37004.3 (limits)
- **What it does:** Keeps a car a place the sound goes, and never a change to the session, the user's own settings or the car's own radio.
- **Rules and edge cases:**
  - 1. A car never changes the session's own length, on the rule in AMB-37004.
  - 2. A car never changes the sound's own layers, on the rule in AMB-37004.
  - 3. A car never changes the user's own history of sessions, on the rule in AMB-37004.
  - 4. A car never changes the car's own radio settings, on the rule in AMB-37004.
  - 5. A car never changes the next session's own settings, on the rule in AMB-37004.
  - 6. A car never changes another device's own session, on the rule in AMB-37004.
  - 7. A car never changes the user's own reminders, on the rule in AMB-37004.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37000.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Layers kept.
  - [ ] History kept.
  - [ ] Radio kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (connect a car and compare the session).
- **Sources:** our design.
- **Baseline:** no rule covers what a connected car never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
