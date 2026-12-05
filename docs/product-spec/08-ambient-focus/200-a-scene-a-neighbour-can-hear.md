# 08.200 Ambient focus: a scene a neighbour can hear

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts` and the volume a scene plays at is AMB-9600. A device with no speaker is AMB-17300.

### AMB-20000 A scene a neighbour can hear

- **Parent / sub-features:** child of AMB-9600, children AMB-20000.1 (the room), AMB-20000.2 (the listener), AMB-20000.3 (limits)
- **What it does:** Says plainly that a scene played on a speaker can be heard outside the room, and never promises that a volume is private.
- **Rules and edge cases:**
  - 1. The app never tells the user a scene is silent to anyone else, because the app cannot know the room.
  - 2. A scene played on a speaker at any volume is described as playing aloud and the app never marks it as private.
  - 3. The app never measures the room, the walls or the distance to another person.
  - 4. The app says once, where the user picks a speaker, that a speaker can be heard by others.
  - 5. The app never lowers the volume on its own to keep a scene private, on the rule in AMB-9600.
  - 6. The app never records which output a session used in the session's own record, on the rule in AMB-16400.
  - 7. A session on headphones is never described as private either, because the app cannot know who else can hear them.
- **Data:** none.
- **API and events:** none.
- **UI:** the output control; states: speaker, headphones.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene; `apps/web/src/lib/audio-engine.ts` for the output.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] No privacy promise.
  - [ ] Said once.
  - [ ] Volume never lowered.
  - [ ] Output not recorded.
  - [ ] Headphones not called private.
- **Test plan:** unit (output wording), manual script (pick a speaker and read the line).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` chooses the output at commit 37105ab and no rule covers what other people can hear.
- **Arabic and RTL:** Direction independent.

### AMB-20001 A scene the user turns down when someone enters

- **Parent / sub-features:** child of AMB-20000, children AMB-20001.1 (the dip), AMB-20001.2 (the session), AMB-20001.3 (limits)
- **What it does:** Lets the user drop a scene's volume for a while and bring it back, without changing the volume the scene is set to.
- **Rules and edge cases:**
  - 1. The user turns the volume down mid session and the app keeps the scene's own setting for the next session.
  - 2. The app never treats the dip as a new volume for the scene, on the rule in AMB-9600.
  - 3. Bringing the volume back restores the scene's own setting and the app never restores a level the user did not set.
  - 4. The app never ends the session because the volume went to nothing, on the rule in AMB-17800.
  - 5. The app never says why the user turned the volume down and never asks.
  - 6. A session that ends while the volume is down writes its record as it was and the app never records the dip.
  - 7. The app never turns the volume back up on its own, at the end of the session or at the next launch.
- **Data:** the scene's own volume setting.
- **API and events:** none.
- **UI:** the session screen; states: set volume, dipped.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's volume; `apps/web/src/lib/audio-graph.ts` for the mix.
- **Dependencies:** AMB-20000, AMB-9600.
- **Acceptance:**
  - [ ] Setting kept.
  - [ ] Dip not saved.
  - [ ] Nothing asked.
  - [ ] Session keeps running.
  - [ ] Never raised on its own.
- **Test plan:** unit (volume setting across a dip), manual script (turn a scene down for a minute and start a new session).
- **Sources:** our design.
- **Baseline:** no rule covers a temporary dip in volume at commit 37105ab; the scene's volume is in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20002 A device whose speaker is louder than the setting suggests

- **Parent / sub-features:** child of AMB-20000, children AMB-20002.1 (the device), AMB-20002.2 (the listener), AMB-20002.3 (limits)
- **What it does:** Keeps the app from claiming a volume is quiet, because a device's own speaker can be louder than another's at the same setting.
- **Rules and edge cases:**
  - 1. The app never calls a volume level quiet, soft or loud in words, because the device decides what a level sounds like.
  - 2. A device with a loud speaker plays the scene louder at the same setting and the app never corrects for the device.
  - 3. The app never measures the sound in the room and never sets the volume from a measurement.
  - 4. The app shows the level as the user set it and the app never rescales it for the output.
  - 5. A user who plugs in headphones hears the scene at the device's own headphone level and the app never jumps the setting to match.
  - 6. The app never warns the user that the device may be loud.
  - 7. A device with no speaker plays nothing and says so once, on the rule in AMB-17300.
- **Data:** none.
- **API and events:** none.
- **UI:** the volume control; states: speaker, headphones.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-soundscape.ts` for the level.
- **Dependencies:** AMB-20000.
- **Acceptance:**
  - [ ] No volume words.
  - [ ] Level not rescaled.
  - [ ] No measurement.
  - [ ] No warning.
  - [ ] No speaker handled.
- **Test plan:** unit (level passed to the device), manual script (play one scene on two devices at one setting).
- **Sources:** our design.
- **Baseline:** no rule covers a device's own loudness at commit 37105ab; the output is chosen in `apps/web/src/lib/audio-engine.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20003 A scene played aloud for a room

- **Parent / sub-features:** child of AMB-20000, children AMB-20003.1 (the room), AMB-20003.2 (the listener), AMB-20003.3 (limits)
- **What it does:** Keeps a scene played for other people from carrying anything the user wrote, such as a note or a session's own words.
- **Rules and edge cases:**
  - 1. A scene played aloud carries the scene's own sounds and never the user's notes, on the rule in AMB-18900.
  - 2. The app never reads a session's own words aloud and never speaks a scene's name.
  - 3. The app never shows the user's own name on a screen other people can see while a scene plays.
  - 4. The app never shows the session's record on the ambient screen while a scene plays.
  - 5. A session started from a habit shows the scene alone and the app never shows the habit's name to the room.
  - 6. The app never records how many people were in the room and cannot know it.
  - 7. The app never says the session is private or shared.
- **Data:** none.
- **API and events:** none.
- **UI:** the ambient screen; states: scene alone, with the user's own words.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for what plays; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-20000.
- **Acceptance:**
  - [ ] No notes played.
  - [ ] Nothing spoken.
  - [ ] No name on screen.
  - [ ] No habit name.
  - [ ] No privacy claim.
- **Test plan:** unit (what the ambient screen shows), manual script (play a scene with a note written and read the screen).
- **Sources:** our design.
- **Baseline:** no rule covers a scene played for other people at commit 37105ab; the scene is in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20004 A scene heard through a wall

- **Parent / sub-features:** child of AMB-20000, children AMB-20004.1 (the sound), AMB-20004.2 (the user), AMB-20004.3 (limits)
- **What it does:** Keeps a scene's low sounds and sudden sounds from being the part that carries, and never claims a scene is quiet through a wall.
- **Rules and edge cases:**
  - 1. The app never says a scene cannot be heard through a wall, because the app cannot know the building.
  - 2. A scene with a low drone is described by what it holds and the app never calls it quiet.
  - 3. The app never changes a scene's own sounds to make it carry less.
  - 4. A sudden sound in a scene plays as the scene was made and the app never softens it for the room.
  - 5. The app never measures the sound outside the room.
  - 6. The app never tells the user to turn the scene down and never nags about it.
  - 7. A user who turns the scene down keeps the scene's own setting for the next session, on the rule in AMB-20001.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's sounds.
- **Dependencies:** AMB-20000, AMB-20001.
- **Acceptance:**
  - [ ] No wall claim.
  - [ ] Sounds unchanged.
  - [ ] No measurement.
  - [ ] No nagging.
  - [ ] Setting kept.
- **Test plan:** unit (scene description), manual script (play a scene with a low drone at the user's usual level).
- **Sources:** our design.
- **Baseline:** no rule covers a scene heard through a wall at commit 37105ab; the scene's sounds are in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.
