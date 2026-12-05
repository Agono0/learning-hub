# 08.283 Ambient focus: a scene the user plays on a phone across the room

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The phone's own speaker is AMB-21600, a room's own speakers are AMB-25300, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-28300 A scene the user plays on a phone across the room

- **Parent / sub-features:** child of AMB-21600, children AMB-28300.1 (the distance), AMB-28300.2 (the user), AMB-28300.3 (limits)
- **What it does:** Keeps a scene steady on a phone the user has put down across the room, and never raises its level because the user walked away from it.
- **Rules and edge cases:**
  - 1. A scene plays at the level the user set on a phone across the room, on the rule in AMB-21600.
  - 2. The app never raises a scene's own level because the phone is far from the user, on the rule in AMB-28304.
  - 3. A user across the room hears every layer the phone can play, on the rule in AMB-200.
  - 4. The app never drops a layer because the phone is far away, on the rule in AMB-28304.
  - 5. A user who walks closer hears the scene without a jump, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a session across the room as a room's own session, on the rule in AMB-25300.
  - 7. A user who leaves the room hears the phone keep playing, on the rule in AMB-28300.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: phone across the room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-21600.
- **Acceptance:**
  - [ ] Level as set.
  - [ ] Nothing raised.
  - [ ] Every layer plays.
  - [ ] No jump on approach.
  - [ ] Phone keeps playing.
- **Test plan:** unit (distance path), manual script (start a scene, put the phone down and walk across the room).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a phone left across the room.
- **Arabic and RTL:** Direction independent.

### AMB-28301 A phone across the room whose own speaker cannot fill it

- **Parent / sub-features:** child of AMB-28300, children AMB-28301.1 (the small speaker), AMB-28301.2 (the user), AMB-28301.3 (limits)
- **What it does:** Tells a user when the phone's own speaker is too small for the room, and never makes the scene harsh to reach the far wall.
- **Rules and edge cases:**
  - 1. A phone whose speaker cannot fill the room says so in one plain line, on the rule in AMB-21600.
  - 2. The app never raises a scene's own level past the phone's own comfort to fill a room, on the rule in AMB-28304.
  - 3. A user who sees the line can move the scene to a room's own speakers, on the rule in AMB-25300.
  - 4. The app never makes a scene harsh to be heard across a room, on the rule in AMB-28301.
  - 5. A user who stays on the phone hears the scene as the phone can play it, on the rule in AMB-28300.
  - 6. The app never counts the line as an error, on the rule in AMB-28304.
  - 7. A user who moves closer sees the line go, on the rule in AMB-28301.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: small speaker.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Level kept comfortable.
  - [ ] Room speakers offered.
  - [ ] Nothing harsh.
  - [ ] Line goes on approach.
- **Test plan:** unit (small speaker path), manual script (play a scene at a low level across a large room).
- **Sources:** our design.
- **Baseline:** no rule covers a phone across the room whose own speaker cannot fill it at commit 37105ab.
- **Arabic and RTL:** The line about the small speaker reads in the user's own direction.

### AMB-28302 A scene the user sets going on a phone across the room

- **Parent / sub-features:** child of AMB-28300, children AMB-28302.1 (the far start), AMB-28302.2 (the user), AMB-28302.3 (limits)
- **What it does:** Lets a user start a scene on a phone across the room from their own phone, and never starts it without their word.
- **Rules and edge cases:**
  - 1. A start on a phone across the room comes from the user's own word, on the rule in AMB-28300.
  - 2. The app never starts a scene on another phone without its owner's own word, on the rule in AMB-28304.
  - 3. A user who starts a scene there hears it begin within a moment, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. The app never leaves a scene running on a phone the user has left the house with, on the rule in AMB-28302.
  - 5. A user who stops the scene from their own phone hears it stop there, on the rule in AMB-28300.
  - 6. The app never counts a far start as a room's own session, on the rule in AMB-25300.
  - 7. A user who starts a scene on a phone with no scene files hears the missing line, on the rule in AMB-18000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: started from another phone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28300.
- **Acceptance:**
  - [ ] Starts on the user's word.
  - [ ] No start on another owner's phone.
  - [ ] Begins within a moment.
  - [ ] Stops from the user's phone.
  - [ ] Missing line when files are absent.
- **Test plan:** unit (far start path), manual script (start a scene on a second signed in phone).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user sets going on a phone across the room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28303 A phone across the room the user cannot see

- **Parent / sub-features:** child of AMB-28300, children AMB-28303.1 (the unseen phone), AMB-28303.2 (the user), AMB-28303.3 (limits)
- **What it does:** Keeps a scene playing on a phone the user cannot see, and never asks them to walk over to keep it running.
- **Rules and edge cases:**
  - 1. A scene keeps playing on a phone whose screen is off, on the rule in AMB-28300.
  - 2. The app never stops a scene because the phone's screen is off, on the rule in AMB-28304.
  - 3. A user who cannot see the phone sees the session running on their own, on the rule in AMB-26301.
  - 4. The app never asks the user to walk to the phone to confirm anything, on the rule in AMB-28303.
  - 5. A user whose phone screen locks hears the scene unchanged, on the rule in AMB-28300.
  - 6. The app never counts a locked phone as a stopped session, on the rule in AMB-28304.
  - 7. A user who picks the phone up sees the session as it is, on the rule in AMB-28303.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: screen off.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28300.
- **Acceptance:**
  - [ ] Plays with the screen off.
  - [ ] Nothing stopped by the lock.
  - [ ] Shown on the user's own phone.
  - [ ] Nothing to walk over for.
  - [ ] Not counted as stopped.
- **Test plan:** unit (locked path), manual script (let the phone lock during a scene across the room).
- **Sources:** our design.
- **Baseline:** no rule covers a phone across the room the user cannot see at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28304 What distance never changes

- **Parent / sub-features:** child of AMB-28300, children AMB-28304.1 (the limits), AMB-28304.2 (the user), AMB-28304.3 (limits)
- **What it does:** Keeps distance a fact about where the phone is, and never a change to the scene, its level, or the user's own record.
- **Rules and edge cases:**
  - 1. Distance never changes the scene or its layers, on the rule in AMB-200.
  - 2. Distance never changes the level the user set, on the rule in AMB-9600.
  - 3. Distance never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. Distance never changes the user's own record, on the rule in AMB-15603.
  - 5. Distance never changes another person's own session on that phone, on the rule in AMB-23600.
  - 6. Distance never changes the app's own default scene, on the rule in AMB-21000.
  - 7. Distance never changes what the app stores about the user, on the rule in AMB-28304.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any distance.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28300.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Level kept.
  - [ ] Length kept.
  - [ ] Record kept.
  - [ ] Default kept.
- **Test plan:** unit (no stored change), manual script (walk around a room during a session and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what distance never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
