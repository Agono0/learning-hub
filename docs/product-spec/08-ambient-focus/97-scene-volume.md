# 08.97 Ambient focus: how loud a scene plays

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and `apps/web/src/lib/audio-graph.ts`. Changing the scene during a session is AMB-8900; the scene list order is AMB-9000.

### AMB-9600 Setting a scene's volume

- **Parent / sub-features:** child of AMB-4000, children AMB-9600.1 (the control), AMB-9600.2 (per scene), AMB-9600.3 (limits)
- **What it does:** Gives a user one volume for each scene, remembered for that scene alone.
- **Rules and edge cases:**
  - 1. Each scene carries its own volume, so a user who turns the rain down and the room up keeps both settings.
  - 2. The volume control runs from silent to full in steps the user can feel, and the app never offers a number to type.
  - 3. A scene's volume is kept when the user changes scene, ends the session and closes the app.
  - 4. The app never changes one scene's volume when another is set, and it never applies a scene's volume to the device's own volume.
  - 5. A scene the user has never touched plays at the middle of the range, which is the level the app ships it at.
  - 6. Setting a volume is saved as the user moves the control, and the app never asks the user to save it.
  - 7. A scene set to silent keeps playing silently and is never stopped, so the user can bring it back with the control.
- **Data:** scene settings.
- **API and events:** none.
- **UI:** the scene panel.
- **Repo placement:** soundscape, audio graph.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Volume per scene.
  - [ ] Steps, no typed number.
  - [ ] Kept across scenes and visits.
  - [ ] Device volume untouched.
  - [ ] Silent still plays.
- **Test plan:** unit (two scenes with different volumes), device check after closing and reopening the app.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` and `apps/web/src/lib/audio-graph.ts` build a scene's sound and carry one level for playback; no per scene setting is stored.
- **Arabic and RTL:** The control mirrors and its label is translated.

### AMB-9601 A scene's volume during a session

- **Parent / sub-features:** child of AMB-9600, children AMB-9601.1 (changing), AMB-9601.2 (breaks), AMB-9601.3 (limits)
- **What it does:** Lets the user move a scene's volume mid-session without the sound cutting or restarting.
- **Rules and edge cases:**
  - 1. Moving the volume mid-session changes the level as the user moves it, and the sound never restarts.
  - 2. A change is worked out over a moment rather than in one step, so a fast drag does not click.
  - 3. A break keeps the scene's volume as it was, and the app does not change it when the break ends.
  - 4. Where a user changes scene mid-session, the new scene plays at its own volume rather than the old scene's level.
  - 5. The app never raises a scene's volume on its own at the end of a session, and the end chime plays at the device's level.
  - 6. A volume set during a session is kept after the session, on the rule in AMB-9600.
  - 7. Where the device's own volume changes during a session, the scene's volume stays as the user set it.
- **Data:** scene settings, session.
- **API and events:** none.
- **UI:** the scene panel during a session.
- **Repo placement:** soundscape, audio graph.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Change without restart.
  - [ ] No click on a fast drag.
  - [ ] Break keeps the level.
  - [ ] New scene uses its own level.
  - [ ] Kept after the session.
- **Test plan:** device check of a drag mid-session and a scene change, unit (level ramp).
- **Sources:** our design.
- **Baseline:** `[ ]` no per scene volume exists to change mid-session.
- **Arabic and RTL:** Direction independent.

### AMB-9602 A scene with two sounds in it

- **Parent / sub-features:** child of AMB-9600, children AMB-9602.1 (balance), AMB-9602.2 (loudest part), AMB-9602.3 (limits)
- **What it does:** Keeps a scene's parts in the balance it was built with when the user moves the scene's volume.
- **Rules and edge cases:**
  - 1. A scene built from two sounds, such as rain over a room, moves as one volume and keeps the balance between its parts.
  - 2. The app offers no volume for a single part of a scene, so a user cannot bring the rain above the room.
  - 3. A scene's loudest part sets the top of its range, so a scene never clips when its volume is full.
  - 4. Where a scene's parts would sum past the device's limit at full volume, the app holds the scene at the level its parts allow.
  - 5. The app never changes a scene's balance to make it louder.
  - 6. A silent scene's parts all sit at silent, and bringing the scene back brings all its parts back together.
  - 7. The balance a scene ships with is fixed, and the app offers no way for a user to change it.
- **Data:** scene.
- **API and events:** none.
- **UI:** the scene panel.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Scene moves as one.
  - [ ] No per part volume.
  - [ ] No clipping at full.
  - [ ] Balance never changed.
  - [ ] Silent brings all parts back.
- **Test plan:** unit (level sum at full volume), device check of a two sound scene.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` builds a scene from its parts with a fixed balance, and no per scene volume exists to move.
- **Arabic and RTL:** Direction independent.

### AMB-9603 A scene that is too loud on a phone

- **Parent / sub-features:** child of AMB-9600, children AMB-9603.1 (headphones), AMB-9603.2 (speaker), AMB-9603.3 (limits)
- **What it does:** Keeps a scene from arriving louder on one device than another, as far as the app can tell.
- **Rules and edge cases:**
  - 1. A scene's level is set by the app and not by the device's output, so the same volume setting sounds the same on two devices as far as the app can manage.
  - 2. The app never detects headphones and never changes the level when they are connected or removed.
  - 3. Where a device reports a change of output, the app keeps the scene's level and does not restart the sound.
  - 4. The app never warns a user about loud sound and never limits the top of the range on its own.
  - 5. A phone's silent switch follows the device, and the app does not override it or ask the user to change it.
  - 6. The app never plays a scene louder than the device's own volume allows.
  - 7. The app keeps no record of a device's output and sends nothing about it anywhere.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene panel.
- **Repo placement:** audio graph.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Level set by the app.
  - [ ] No headphone detection.
  - [ ] No restart on output change.
  - [ ] No loudness warning.
  - [ ] Device silent switch respected.
- **Test plan:** device checks with headphones connected and removed, and with the silent switch on.
- **Sources:** our design.
- **Baseline:** `[ ]` no per scene level is stored, so no output handling sits on it.
- **Arabic and RTL:** Direction independent.

### AMB-9604 What scene volume does not do

- **Parent / sub-features:** child of AMB-9600, children AMB-9604.1 (no mixer), AMB-9604.2 (no fade), AMB-9604.3 (limits)
- **What it does:** Keeps the app from growing a mixer, a fade setting or a volume schedule.
- **Rules and edge cases:**
  - 1. The app has no mixer, no equaliser and no balance control between a scene's parts.
  - 2. The app offers no fade in or fade out setting, and the level changes the app makes are its own and not the user's to set.
  - 3. The app never changes a scene's volume on a schedule, at a time of day or when a session's length runs out.
  - 4. The app never applies one scene's volume to every scene and offers no control that would.
  - 5. No copy promises that a scene will sound the same on every device, since a device's own output decides that.
  - 6. The app never shows a numeric level, a decibel figure or a percentage.
  - 7. The help states in one sentence that each scene has its own volume and the device's volume is separate.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] No mixer.
  - [ ] No fade setting.
  - [ ] No scheduled change.
  - [ ] No numeric level shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no mixer or schedule path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene volume exists to mix.
- **Arabic and RTL:** The sentence is translated.
