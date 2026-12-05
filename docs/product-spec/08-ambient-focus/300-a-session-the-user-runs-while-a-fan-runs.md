# 08.300 Ambient focus: a session the user runs while a fan runs

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user plays with the window open is AMB-28800, a session in a library is AMB-29700, and soundscape data lives in `packages/core/src/focus-soundscape.ts`.

### AMB-30000 A session the user runs while a fan runs

- **Parent / sub-features:** child of AMB-28800, children AMB-30000.1 (the steady noise), AMB-30000.2 (the listener), AMB-30000.3 (limits)
- **What it does:** Keeps a scene's own parts above the steady noise of a fan or air conditioner, and never turns the volume up on its own.
- **Rules and edge cases:**
  - 1. A scene keeps its own parts audible under a steady room noise, on the rule in AMB-28800.
  - 2. The app never turns the volume up on its own to beat a fan, on the rule in AMB-30004.
  - 3. A user who hears the fan over the scene sees one plain line about volume, on the rule in AMB-30000.
  - 4. The app never adds a sound the user did not pick to cover the fan, on the rule in AMB-30000.
  - 5. A user who turns the volume up sees the scene at that level for the rest of the session, on the rule in AMB-30002.
  - 6. The app never counts the room's own noise as part of the scene, on the rule in AMB-30004.
  - 7. A user who ends the session sees the app's own volume where it was, on the rule in AMB-30000.
- **Data:** the scene's own layers and volume.
- **API and events:** none.
- **UI:** the player; states: playing under room noise.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-28800.
- **Acceptance:**
  - [ ] Scene audible under noise.
  - [ ] No automatic volume change.
  - [ ] Line shown.
  - [ ] No added sounds.
  - [ ] Volume kept for the session.
- **Test plan:** unit (volume path), manual script (play a scene beside a running fan).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scene's own layers at commit 37105ab and no rule covers a session run beside a fan.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30001 A scene whose own quiet parts a fan covers

- **Parent / sub-features:** child of AMB-30000, children AMB-30001.1 (the quiet parts), AMB-30001.2 (the listener), AMB-30001.3 (limits)
- **What it does:** Says when a scene's own quietest parts cannot be heard over a room's noise, and never replaces them with louder ones.
- **Rules and edge cases:**
  - 1. A scene whose quiet parts are covered says so once in plain words, on the rule in AMB-30000.
  - 2. The app never replaces a quiet part with a louder sound, on the rule in AMB-30004.
  - 3. A user who sees the line can pick a scene with fewer quiet parts, on the rule in AMB-30001.
  - 4. The app never changes the scene's own mix for the room, on the rule in AMB-30001.
  - 5. A user in a quiet room sees no line at all, on the rule in AMB-30000.
  - 6. The app never counts a covered part as a missing one, on the rule in AMB-30004.
  - 7. A user who lowers the fan hears the quiet parts again, on the rule in AMB-30001.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the player; states: quiet parts covered.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-30000.
- **Acceptance:**
  - [ ] Line shown once.
  - [ ] Nothing replaced.
  - [ ] Other scenes suggested.
  - [ ] Mix unchanged.
  - [ ] No line in a quiet room.
- **Test plan:** unit (quiet path), manual script (play a quiet scene beside a fan and lower the fan).
- **Sources:** our design.
- **Baseline:** no rule covers a scene whose quiet parts a fan covers at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30002 A volume the user sets for the room

- **Parent / sub-features:** child of AMB-30000, children AMB-30002.1 (the room volume), AMB-30002.2 (the listener), AMB-30002.3 (limits)
- **What it does:** Holds a volume the user set for a noisy room through the session, and never carries it to a quiet one on its own.
- **Rules and edge cases:**
  - 1. A volume the user sets in a noisy room holds for the whole session, on the rule in AMB-30000.
  - 2. The app never carries that volume to the next session on its own, on the rule in AMB-30004.
  - 3. A user who sets a room volume sees it stay when a layer changes, on the rule in AMB-30002.
  - 4. The app never changes the volume when the phone's own output changes, on the rule in AMB-30002.
  - 5. A user who moves to another room sees the volume they set, not a guessed one, on the rule in AMB-30000.
  - 6. The app never counts a loud setting as the user's own preference, on the rule in AMB-30004.
  - 7. A user who sets the volume once sees the same level after a pause, on the rule in AMB-30002.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: volume set.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30000.
- **Acceptance:**
  - [ ] Volume holds.
  - [ ] Not carried over.
  - [ ] Kept across a layer change.
  - [ ] Kept after a pause.
  - [ ] No preference guessed.
- **Test plan:** unit (volume path), manual script (set a loud volume, pause and resume).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` sets the session's own volume at commit 37105ab and no rule covers a room volume.
- **Arabic and RTL:** Direction independent.

### AMB-30003 A fan the user switches off mid-session

- **Parent / sub-features:** child of AMB-30000, children AMB-30003.1 (the change), AMB-30003.2 (the listener), AMB-30003.3 (limits)
- **What it does:** Leaves the scene as the user set it when a fan stops, and never drops the volume because the room got quiet.
- **Rules and edge cases:**
  - 1. A scene keeps the user's own volume when a fan stops, on the rule in AMB-30000.
  - 2. The app never drops the volume because the room got quiet, on the rule in AMB-30004.
  - 3. A user who switches a fan off hears the same scene at the same level, on the rule in AMB-30003.
  - 4. The app never restarts a layer when the room changes, on the rule in AMB-30003.
  - 5. A user who lowers the volume by hand sees the change kept, on the rule in AMB-30000.
  - 6. The app never counts a quieter room as a new session, on the rule in AMB-30004.
  - 7. A user who switches the fan back on sees no change in the scene, on the rule in AMB-30003.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: room quieter.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30000.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] Nothing dropped.
  - [ ] No layer restart.
  - [ ] Hand change kept.
  - [ ] No change on return.
- **Test plan:** unit (room change path), manual script (switch a fan off and on during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a fan the user switches off mid-session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30004 What a room's noise never changes

- **Parent / sub-features:** child of AMB-30000, children AMB-30004.1 (the limits), AMB-30004.2 (the listener), AMB-30004.3 (limits)
- **What it does:** Keeps a room's own noise outside the app's decisions, and never a reason to change the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. A room's noise never changes the scene's own layers, on the rule in AMB-30004.
  - 2. A room's noise never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A room's noise never changes the volume the user set, on the rule in AMB-30002.
  - 4. A room's noise never changes the session's own record, on the rule in AMB-30004.
  - 5. A room's noise never turns the app's own microphone on, on the rule in AMB-30004.
  - 6. A room's noise never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A room's noise never changes what the app stores about the user, on the rule in AMB-30004.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any room.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-30000.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Microphone never on.
- **Test plan:** unit (no stored change), manual script (play beside a fan and check nothing in the record changed).
- **Sources:** our design.
- **Baseline:** no rule covers what a room's noise never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
