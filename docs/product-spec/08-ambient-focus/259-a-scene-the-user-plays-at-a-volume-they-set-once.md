# 08.259 Ambient focus: a scene the user plays at a volume they set once

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's own volume is AMB-9600, the user's own default scene is AMB-21000, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-25900 A scene the user plays at a volume they set once

- **Parent / sub-features:** child of AMB-9600, children AMB-25900.1 (the volume), AMB-25900.2 (the user), AMB-25900.3 (limits)
- **What it does:** Keeps one scene's own volume where the user set it and plays every later session with it at that level.
- **Rules and edge cases:**
  - 1. A scene plays at the volume the user set for it, on the rule in AMB-9600.
  - 2. The app never changes that volume because the phone's own volume changed, on the rule in AMB-25904.
  - 3. A user who sets a scene's volume once hears every later session with it at that level, on the rule in AMB-25900.
  - 4. The app never applies one scene's own volume to another scene, on the rule in AMB-200.
  - 5. A user who sets a volume for a scene and changes the phone's own volume hears the scene at the scene's own level, on the rule in AMB-25903.
  - 6. The app never sets a scene's own volume to the phone's own at first play, on the rule in AMB-25900.
  - 7. A user who sets the volume to nothing hears the scene silent and keeps the setting, on the rule in AMB-25901.
- **Data:** the scene's own volume.
- **API and events:** none.
- **UI:** the soundscape editor; states: own volume.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own volume.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Level kept.
  - [ ] Phone volume separate.
  - [ ] Later sessions match.
  - [ ] Other scenes apart.
  - [ ] Zero kept.
- **Test plan:** unit (volume stored), manual script (set a scene's volume and play it twice).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own volume at commit 37105ab and no rule covers a volume set once.
- **Arabic and RTL:** Direction independent.

### AMB-25901 A scene whose volume the user sets to nothing

- **Parent / sub-features:** child of AMB-25900, children AMB-25901.1 (the zero), AMB-25901.2 (the user), AMB-25901.3 (limits)
- **What it does:** Plays a scene at nothing when the user set it that way, and never treats a silent scene as a scene that did not start.
- **Rules and edge cases:**
  - 1. A scene set to nothing plays silent and its session runs, on the rule in AMB-25900.
  - 2. The app never turns a scene up because its own volume is nothing, on the rule in AMB-25904.
  - 3. A user who sets a scene to nothing and plays it sees the session running, on the rule in AMB-25100.
  - 4. The app never counts a silent scene as a broken one, on the rule in AMB-25901.
  - 5. A user who turns the scene's own volume up mid session hears it at once, on the rule in AMB-9600.
  - 6. The app never changes the phone's own volume to make a silent scene audible, on the rule in AMB-25903.
  - 7. A scene at nothing that the user shares goes out at its own level, on the rule in AMB-25902.
- **Data:** the scene's own volume.
- **API and events:** none.
- **UI:** the soundscape editor; states: at nothing.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own volume.
- **Dependencies:** AMB-25900.
- **Acceptance:**
  - [ ] Plays silent.
  - [ ] Session runs.
  - [ ] Never turned up.
  - [ ] Not called broken.
  - [ ] Up mid session works.
- **Test plan:** unit (zero path), manual script (set a scene to nothing and play it).
- **Sources:** our design.
- **Baseline:** no rule covers a scene set to nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25902 A scene at the user's own volume that they share

- **Parent / sub-features:** child of AMB-25900, children AMB-25902.1 (the share), AMB-25902.2 (the user), AMB-25902.3 (limits)
- **What it does:** Sends a scene's own levels to another person and never the volume the user set on their own phone.
- **Rules and edge cases:**
  - 1. A shared scene carries its own layers and their levels, on the rule in AMB-200.
  - 2. The app never sends the user's own scene volume to the other person, on the rule in AMB-25904.
  - 3. A person who plays the shared scene hears it at their own phone's volume, on the rule in AMB-25903.
  - 4. The app never tells the other person what volume the user set, on the rule in AMB-25902.
  - 5. A user who shares a scene at nothing sends the scene's own layers as they are, on the rule in AMB-25901.
  - 6. The app never counts a left out volume as a broken layer, on the rule in AMB-25900.
  - 7. A user who changes their own volume and shares again sends the same scene, on the rule in AMB-25900.
- **Data:** the scene's own volume and layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: shared.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own volume.
- **Dependencies:** AMB-25900.
- **Acceptance:**
  - [ ] Layers sent.
  - [ ] Volume not sent.
  - [ ] Other phone's volume used.
  - [ ] Nothing told.
  - [ ] Same scene both times.
- **Test plan:** unit (share payload), manual script (share a scene with a set volume).
- **Sources:** our design.
- **Baseline:** no rule covers a shared scene at the user's own volume at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25903 A scene's own volume and the phone's

- **Parent / sub-features:** child of AMB-25900, children AMB-25903.1 (the pair), AMB-25903.2 (the user), AMB-25903.3 (limits)
- **What it does:** Keeps a scene's own volume and the phone's own volume apart, and never lets one overwrite the other.
- **Rules and edge cases:**
  - 1. A scene's own volume stays as the user set it when the phone's volume changes, on the rule in AMB-25900.
  - 2. The app never writes the phone's own volume into a scene's setting, on the rule in AMB-25904.
  - 3. A user who turns the phone down to nothing hears nothing and keeps the scene's own level, on the rule in AMB-25903.
  - 4. The app never raises the phone's own volume for a scene, on the rule in AMB-9600.
  - 5. A user who turns the phone up after a session finds the scene at its own level again, on the rule in AMB-25900.
  - 6. The app never shows the phone's own volume as the scene's own on the editor, on the rule in AMB-25903.
  - 7. A scene whose own volume the user set and the phone at nothing play nothing, on the rule in AMB-25901.
- **Data:** the scene's own volume.
- **API and events:** none.
- **UI:** the soundscape editor; states: phone volume changed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own volume.
- **Dependencies:** AMB-25900.
- **Acceptance:**
  - [ ] Scene level kept.
  - [ ] Phone level not written in.
  - [ ] No raise.
  - [ ] Back to the scene level.
  - [ ] Two levels shown apart.
- **Test plan:** unit (two volumes), manual script (change the phone volume during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a scene's own volume and the phone's at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25904 What a volume set once never changes

- **Parent / sub-features:** child of AMB-25900, children AMB-25904.1 (the limits), AMB-25904.2 (the user), AMB-25904.3 (limits)
- **What it does:** Keeps a scene's own volume a setting on that scene, and never a change to its layers, the phone, or another person's copy.
- **Rules and edge cases:**
  - 1. A volume set once never changes the scene's own layers, on the rule in AMB-200.
  - 2. A volume set once never changes the phone's own volume, on the rule in AMB-25903.
  - 3. A volume set once never changes another scene's own volume, on the rule in AMB-25900.
  - 4. A volume set once never changes the user's own default scene, on the rule in AMB-21000.
  - 5. A volume set once never changes the session's own stretch, on the rule in AMB-15603.
  - 6. A volume set once never changes what another person hears from their own copy, on the rule in AMB-25902.
  - 7. A volume set once never changes the app's own sound settings, on the rule in AMB-25900.
- **Data:** the scene's own volume.
- **API and events:** none.
- **UI:** the soundscape editor; states: any volume.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own volume.
- **Dependencies:** AMB-25900.
- **Acceptance:**
  - [ ] Layers untouched.
  - [ ] Phone untouched.
  - [ ] Other scenes untouched.
  - [ ] Stretch honest.
  - [ ] Copies untouched.
- **Test plan:** unit (volume has no other effect), manual script (set a volume and read two scenes).
- **Sources:** our design.
- **Baseline:** no rule covers what a volume set once never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
