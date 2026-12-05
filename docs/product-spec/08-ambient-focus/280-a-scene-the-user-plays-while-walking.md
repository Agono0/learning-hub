# 08.280 Ambient focus: a scene the user plays while walking

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Motion, animation and reduced motion is AMB-2800, a focus session with the phone in a pocket is AMB-24500, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-28000 A scene the user plays while walking

- **Parent / sub-features:** child of AMB-24500, children AMB-28000.1 (the walk), AMB-28000.2 (the user), AMB-28000.3 (limits)
- **What it does:** Keeps a scene steady while the user walks, and never changes its own level because the phone moves.
- **Rules and edge cases:**
  - 1. A scene plays at the same level while the user walks, on the rule in AMB-24500.
  - 2. The app never changes a scene's own level because the phone is moving, on the rule in AMB-28004.
  - 3. A user who walks during a session sees the timer keep counting, on the rule in AMB-28000.
  - 4. The app never pauses a session because the phone is moving, on the rule in AMB-28004.
  - 5. A user who stops walking hears the scene unchanged, on the rule in AMB-28000.
  - 6. The app never counts steps or motion in the user's own record, on the rule in AMB-28004.
  - 7. A user who walks with the phone in a pocket hears the scene as any other, on the rule in AMB-24500.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: walking.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-24500.
- **Acceptance:**
  - [ ] Level steady.
  - [ ] Nothing changed by motion.
  - [ ] Timer counts.
  - [ ] No pause.
  - [ ] No motion recorded.
- **Test plan:** unit (walk path), manual script (walk with a session running and listen for level changes).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a scene played while walking.
- **Arabic and RTL:** Direction independent.

### AMB-28001 A session that ends while the user is walking

- **Parent / sub-features:** child of AMB-28000, children AMB-28001.1 (the end), AMB-28001.2 (the user), AMB-28001.3 (limits)
- **What it does:** Ends a session on its own time while the user walks, and never plays a chime that would startle them in the street.
- **Rules and edge cases:**
  - 1. A session ends at its own time while the user walks, on the rule in AMB-28000.
  - 2. The app never plays a loud chime for an end while the user is walking, on the rule in AMB-28004.
  - 3. A user who hears the end sees the session ended when they look, on the rule in AMB-26301.
  - 4. The app never keeps the scene playing after the end because the phone is moving, on the rule in AMB-28001.
  - 5. A user who is walking when the session ends keeps the stretch it ran, on the rule in AMB-15603.
  - 6. The app never counts the walk after the end as listening, on the rule in AMB-28001.
  - 7. A user who ends the session by hand while walking sees the same end, on the rule in AMB-28000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: ended while walking.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28000.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] No loud chime.
  - [ ] Ended when they look.
  - [ ] Nothing plays after.
  - [ ] Stretch kept.
- **Test plan:** unit (end path), manual script (let a session end while walking).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends while the user is walking at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28002 A walk that takes the user out of the room's own speakers

- **Parent / sub-features:** child of AMB-28000, children AMB-28002.1 (the leaving), AMB-28002.2 (the user), AMB-28002.3 (limits)
- **What it does:** Keeps the room's own speakers playing when the user walks out of range of the phone, and never brings the sound to the phone without their word.
- **Rules and edge cases:**
  - 1. A walk out of the room leaves the room's own speakers playing, on the rule in AMB-25300.
  - 2. The app never moves the scene to the phone's own speaker as the user walks away, on the rule in AMB-28004.
  - 3. A user who walks back hears the room's speakers still playing, on the rule in AMB-28002.
  - 4. The app never counts the walk out as a stopped session, on the rule in AMB-28002.
  - 5. A user who wants the scene with them starts one on the phone, on the rule in AMB-28000.
  - 6. The app never plays two sessions from one start through a walk, on the rule in AMB-28004.
  - 7. A user who walks out while their own session runs on the phone hears it as any other, on the rule in AMB-28000.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: walked out of the room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28000.
- **Acceptance:**
  - [ ] Room keeps playing.
  - [ ] Nothing moved to the phone.
  - [ ] Room playing on return.
  - [ ] Not counted as stopped.
  - [ ] One session from one start.
- **Test plan:** unit (leaving path), manual script (walk out of a room whose speakers play the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a walk that takes the user out of the room's own speakers at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28003 A walk with the phone's own step counter

- **Parent / sub-features:** child of AMB-28000, children AMB-28003.1 (the counter), AMB-28003.2 (the user), AMB-28003.3 (limits)
- **What it does:** Keeps the phone's own step counter out of the app, and never reads it to guess how long a session should be.
- **Rules and edge cases:**
  - 1. The app never reads the phone's own step counter, on the rule in AMB-28000.
  - 2. The app never sets a session's own length from how far the user walked, on the rule in AMB-28004.
  - 3. A user who walks a long way sees the session's own length unchanged, on the rule in AMB-28003.
  - 4. The app never asks the phone for motion permission for a session, on the rule in AMB-28003.
  - 5. A user who turns the step counter off sees no change in the app, on the rule in AMB-28000.
  - 6. The app never writes a distance into the user's own record, on the rule in AMB-28004.
  - 7. A user who walks with the phone in a bag hears the scene as any other, on the rule in AMB-28003.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: step counter on.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28000.
- **Acceptance:**
  - [ ] No step counter read.
  - [ ] No length from distance.
  - [ ] No motion permission asked.
  - [ ] No distance recorded.
  - [ ] Scene as any other.
- **Test plan:** unit (counter path), manual script (walk a kilometre with a session running).
- **Sources:** our design.
- **Baseline:** no rule covers a walk with the phone's own step counter at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28004 What walking never changes

- **Parent / sub-features:** child of AMB-28000, children AMB-28004.1 (the limits), AMB-28004.2 (the user), AMB-28004.3 (limits)
- **What it does:** Keeps walking a thing the user does, and never a change to the session, the scene, or the user's own record beyond its stretch.
- **Rules and edge cases:**
  - 1. Walking never changes the scene or its layers, on the rule in AMB-200.
  - 2. Walking never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. Walking never changes the user's own record beyond the stretch listened to, on the rule in AMB-15603.
  - 4. Walking never changes the phone's own volume, on the rule in AMB-9600.
  - 5. Walking never changes the app's own default scene, on the rule in AMB-21000.
  - 6. Walking never changes another person's own session in the room, on the rule in AMB-22300.
  - 7. Walking never changes what the app stores about the user, on the rule in AMB-28004.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any walk.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28000.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Length kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
- **Test plan:** unit (no stored change), manual script (walk during a session and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what walking never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
