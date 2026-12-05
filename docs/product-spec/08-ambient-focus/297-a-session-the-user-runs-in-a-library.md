# 08.297 Ambient focus: a session the user runs in a library

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene a neighbour can hear is AMB-20000, a session in a waiting room is AMB-28900, and volume limits are AMB-2400.

### AMB-29700 A session the user runs in a library

- **Parent / sub-features:** child of AMB-20000, children AMB-29700.1 (the library), AMB-29700.2 (the user), AMB-29700.3 (limits)
- **What it does:** Keeps a scene inside the user's own earphones in a place where silence is expected, and never plays a sound out of the phone.
- **Rules and edge cases:**
  - 1. A session in a library plays through the user's own earphones, on the rule in AMB-20000.
  - 2. The app never plays a scene out of the phone's own speaker there, on the rule in AMB-29704.
  - 3. A user who starts a session with no earphones sees a plain line first, on the rule in AMB-28901.
  - 4. The app never asks the user to confirm the room, on the rule in AMB-29704.
  - 5. A user who wears earphones hears the scene at the level they set, on the rule in AMB-2400.
  - 6. The app never counts a library session as a different scene, on the rule in AMB-15603.
  - 7. A user who leaves the library hears the scene unchanged, on the rule in AMB-29700.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: in a library.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-20000.
- **Acceptance:**
  - [ ] Plays through earphones.
  - [ ] Nothing from the phone speaker.
  - [ ] Line when earphones are out.
  - [ ] Level as set.
  - [ ] Unchanged on leaving.
- **Test plan:** unit (library path), manual script (start a session with no earphones in a silent room).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session in a library.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-29701 A phone that buzzes in a quiet room

- **Parent / sub-features:** child of AMB-29700, children AMB-29701.1 (the buzz), AMB-29701.2 (the user), AMB-29701.3 (limits)
- **What it does:** Keeps the phone's own buzz out of a quiet room, and never takes a vibration as the only way to tell the user something.
- **Rules and edge cases:**
  - 1. The phone's own buzz stays off in a quiet room, on the rule in AMB-4700.
  - 2. The app never relies on a buzz alone to tell the user a session ended, on the rule in AMB-29704.
  - 3. A user whose session ends in a library sees the end on the screen, on the rule in AMB-29000.
  - 4. The app never turns the phone's own buzz back on by itself, on the rule in AMB-29701.
  - 5. A user who leaves the library hears the buzz again if they had it on, on the rule in AMB-29700.
  - 6. The app never counts a silent end as one the user missed, on the rule in AMB-29704.
  - 7. A user who keeps the phone in a bag sees the end when they look, on the rule in AMB-26301.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: quiet room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29700.
- **Acceptance:**
  - [ ] Buzz off.
  - [ ] End shown on screen.
  - [ ] Nothing turned back on.
  - [ ] Buzz back outside.
  - [ ] End seen on looking.
- **Test plan:** unit (buzz path), manual script (let a session end in a library).
- **Sources:** our design.
- **Baseline:** no rule covers a phone that buzzes in a quiet room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29702 A scene with voices in a library

- **Parent / sub-features:** child of AMB-29700, children AMB-29702.1 (the voices), AMB-29702.2 (the user), AMB-29702.3 (limits)
- **What it does:** Keeps a scene with voices inside earphones in a quiet room, and never lets it leak out when an earphone slips.
- **Rules and edge cases:**
  - 1. A scene with voices plays inside the earphones, on the rule in AMB-2400.
  - 2. The app never lets a scene leak out of the phone when an earphone slips, on the rule in AMB-29704.
  - 3. A user whose earphone slips out hears the scene stop on the phone, on the rule in AMB-28303.
  - 4. The app never moves a voice scene to the phone's own speaker by itself, on the rule in AMB-29702.
  - 5. A user who puts the earphone back hears the scene return, on the rule in AMB-29700.
  - 6. The app never counts a slipped earphone as the user's own pause, on the rule in AMB-29704.
  - 7. A user who wants the scene on the phone's own speaker leaves the library first, on the rule in AMB-29702.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: earphone slipped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29700.
- **Acceptance:**
  - [ ] Voices stay inside.
  - [ ] Nothing leaks out.
  - [ ] Stops on a slip.
  - [ ] Nothing moved by itself.
  - [ ] Returns with the earphone.
- **Test plan:** unit (slip path), manual script (pull an earphone out during a scene with voices).
- **Sources:** our design.
- **Baseline:** no rule covers a scene with voices in a library at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29703 A session the user starts in a reading room

- **Parent / sub-features:** child of AMB-29700, children AMB-29703.1 (the reading room), AMB-29703.2 (the user), AMB-29703.3 (limits)
- **What it does:** Keeps a session's own sounds out of a room where people are reading, and never plays the app's own chimes there.
- **Rules and edge cases:**
  - 1. The app's own sounds stay off in a reading room, on the rule in AMB-4700.
  - 2. The app never plays a chime when a session starts there, on the rule in AMB-29704.
  - 3. A user who starts a session sees it begin on the screen, on the rule in AMB-5000.
  - 4. The app never plays a chime when a session ends there, on the rule in AMB-29701.
  - 5. A user who leaves the reading room hears the chimes again, on the rule in AMB-29703.
  - 6. The app never counts a silent start as a start the user missed, on the rule in AMB-29704.
  - 7. A user who turns the chimes on themselves sees them play as any other, on the rule in AMB-29700.
- **Data:** the session's own output and the app's own sounds.
- **API and events:** none.
- **UI:** the session; states: reading room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29700.
- **Acceptance:**
  - [ ] No chimes.
  - [ ] Start shown on screen.
  - [ ] No end chime.
  - [ ] Chimes back outside.
  - [ ] Nothing counted as missed.
- **Test plan:** unit (reading room path), manual script (start and end a session in a reading room).
- **Sources:** our design.
- **Baseline:** no rule covers a session started in a reading room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29704 What a library never changes

- **Parent / sub-features:** child of AMB-29700, children AMB-29704.1 (the limits), AMB-29704.2 (the user), AMB-29704.3 (limits)
- **What it does:** Keeps a library a place the user listens quietly, and never a change to their scenes, their record, or the phone's own settings.
- **Rules and edge cases:**
  - 1. A library never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A library never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. A library never changes the phone's own volume, on the rule in AMB-9600.
  - 4. A library never changes the app's own default scene, on the rule in AMB-21000.
  - 5. A library never changes another person's own session, on the rule in AMB-23600.
  - 6. A library never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 7. A library never changes what the app stores about the user, on the rule in AMB-29704.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any library.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29700.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
  - [ ] Length kept.
- **Test plan:** unit (no stored change), manual script (run a session in a library and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a library never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
