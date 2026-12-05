# 08.256 Ambient focus: a session the user runs in a shared office

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session with another person nearby is AMB-24800, headphones are AMB-5500, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-25600 A session the user runs in a shared office

- **Parent / sub-features:** child of AMB-24800, children AMB-25600.1 (the office), AMB-25600.2 (the user), AMB-25600.3 (limits)
- **What it does:** Keeps a session's own sound to the user's headphones in a shared office, and never plays it into the room by accident.
- **Rules and edge cases:**
  - 1. A user in a shared office hears the scene on their own headphones, on the rule in AMB-5500.
  - 2. The app never plays a scene through the room's speakers because the phone was on them before, on the rule in AMB-25604.
  - 3. A user who starts a session in an office sees where the sound will go before it starts, on the rule in AMB-25600.
  - 4. The app never changes the phone's own output without the user's own word, on the rule in AMB-24801.
  - 5. A session in an office keeps the phone's own screen plain, on the rule in AMB-24802.
  - 6. The app never shows a session's own scene name to a person walking past, on the rule in AMB-25600.
  - 7. A user who leaves the office and takes the headphones out hears nothing until they choose, on the rule in AMB-25602.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: shared office.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-24800.
- **Acceptance:**
  - [ ] Headphones used.
  - [ ] No room sound.
  - [ ] Output shown first.
  - [ ] Plain screen.
  - [ ] Nothing plays on unplug.
- **Test plan:** unit (output choice), manual script (start a session in an office with headphones).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a shared office.
- **Arabic and RTL:** Direction independent.

### AMB-25601 A neighbour's own session in the same office

- **Parent / sub-features:** child of AMB-25600, children AMB-25601.1 (the neighbour), AMB-25601.2 (the user), AMB-25601.3 (limits)
- **What it does:** Keeps two people's own sessions apart in one office, and never mixes one user's sound into another's.
- **Rules and edge cases:**
  - 1. A user in an office with a neighbour who also runs a session hears only their own, on the rule in AMB-25600.
  - 2. The app never joins two people's own sessions, on the rule in AMB-25604.
  - 3. A user who starts a session beside a neighbour keeps their own timer, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. The app never tells the user that a neighbour is running a session, on the rule in AMB-25600.
  - 5. A neighbour who ends their session leaves the user's own sound as it was, on the rule in AMB-25601.
  - 6. The app never counts two people's own sessions as one, on the rule in AMB-15603.
  - 7. A user who shares a scene with the neighbour sends them the scene and not the session, on the rule in AMB-22300.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: neighbour running.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25600.
- **Acceptance:**
  - [ ] Own sound only.
  - [ ] Sessions apart.
  - [ ] Own timer.
  - [ ] Nothing told.
  - [ ] Scene share is not a session share.
- **Test plan:** unit (two sessions), manual script (run a session beside a neighbour's).
- **Sources:** our design.
- **Baseline:** no rule covers a neighbour's own session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25602 Headphones out of the socket mid session

- **Parent / sub-features:** child of AMB-25600, children AMB-25602.1 (the unplug), AMB-25602.2 (the user), AMB-25602.3 (limits)
- **What it does:** Stops the sound when headphones come out in a shared office, and never plays the scene into the room.
- **Rules and edge cases:**
  - 1. A session pauses its own sound when headphones come out, on the rule in AMB-25600.
  - 2. The app never plays the scene through the phone's own speaker after an unplug, on the rule in AMB-25604.
  - 3. A user who plugs the headphones back hears the scene from where it paused, on the rule in AMB-5500.
  - 4. The app never ends the session on an unplug, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A user who unplugs on purpose and wants the speaker says so, on the rule in AMB-25602.
  - 6. The app never counts an unplugged stretch as listening time, on the rule in AMB-15603.
  - 7. A session that paused on an unplug ends at its own time if the user does nothing, on the rule in AMB-25101.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: unplugged.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25600.
- **Acceptance:**
  - [ ] Sound pauses.
  - [ ] No room sound.
  - [ ] Resume on replug.
  - [ ] Session not ended.
  - [ ] Speaker on request.
- **Test plan:** unit (unplug path), manual script (pull headphones out mid session).
- **Sources:** our design.
- **Baseline:** no rule covers headphones out of the socket mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25603 A session in an office where the user cannot talk

- **Parent / sub-features:** child of AMB-25600, children AMB-25603.1 (the quiet), AMB-25603.2 (the user), AMB-25603.3 (limits)
- **What it does:** Keeps a session free of anything that speaks, and never reads a scene's own name out loud.
- **Rules and edge cases:**
  - 1. A session in an office where the user cannot talk plays no voice, on the rule in AMB-25600.
  - 2. The app never reads a scene's own name or a timer's own end out loud, on the rule in AMB-25604.
  - 3. A user who asks for the end time reads it on their own screen, on the rule in AMB-25101.
  - 4. The app never turns on a voice the user did not ask for, on the rule in AMB-25603.
  - 5. A scene that has a voice in it shows that plainly before it plays, on the rule in AMB-200.
  - 6. The app never counts a session with no voice as a shorter one, on the rule in AMB-15603.
  - 7. A user who moves from the office to a room alone can turn a voice on, on the rule in AMB-25600.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: no voice.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own sound.
- **Dependencies:** AMB-25600.
- **Acceptance:**
  - [ ] No voice plays.
  - [ ] Nothing read out loud.
  - [ ] End time on screen.
  - [ ] Voice never on unasked.
  - [ ] Voice scene labelled.
- **Test plan:** unit (voice path), manual script (run a session in an office and read the screen).
- **Sources:** our design.
- **Baseline:** no rule covers a session in an office where the user cannot talk at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25604 What a session in a shared office never changes

- **Parent / sub-features:** child of AMB-25600, children AMB-25604.1 (the limits), AMB-25604.2 (the user), AMB-25604.3 (limits)
- **What it does:** Keeps an office session the user's own, and never a change to the phone's own output, the scene, or anyone else's own session.
- **Rules and edge cases:**
  - 1. An office session never changes the phone's own output setting on its own, on the rule in AMB-25600.
  - 2. An office session never changes the scene or its layers, on the rule in AMB-200.
  - 3. An office session never changes another person's own session, on the rule in AMB-25601.
  - 4. An office session never changes the user's own record beyond its stretch, on the rule in AMB-15603.
  - 5. An office session never changes the phone's own volume, on the rule in AMB-9600.
  - 6. An office session never changes what the user hears in their next session, on the rule in AMB-25602.
  - 7. An office session never reaches the room's own speakers, on the rule in AMB-25600.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any office session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25600.
- **Acceptance:**
  - [ ] Output untouched.
  - [ ] Scene untouched.
  - [ ] Others untouched.
  - [ ] Record honest.
  - [ ] Room untouched.
- **Test plan:** unit (no stored change), manual script (run an office session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a session in a shared office never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
