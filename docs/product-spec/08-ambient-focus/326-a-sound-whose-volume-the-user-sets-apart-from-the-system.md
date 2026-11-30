# 08.326 Ambient focus: a sound whose own volume the user sets apart from the system

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The sounds a user picks are AMB-17200, a soundscape's own mix is AMB-18500, and the audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-32600 A sound whose own volume the user sets apart from the system

- **Parent / sub-features:** child of AMB-18500, children AMB-32600.1 (the volume), AMB-32600.2 (the user), AMB-32600.3 (limits)
- **What it does:** Keeps a session's own volume apart from the device's, and never changes the device's volume.
- **Rules and edge cases:**
  - 1. A user sets a session's own volume apart from the device's, on the rule in AMB-18500.
  - 2. The app never changes the device's own volume, on the rule in AMB-32604.
  - 3. A user who sets it sees both volumes in plain words, on the rule in AMB-32600.
  - 4. The app never changes the user's own volume for a new sound, on the rule in AMB-32600.
  - 5. A user who hears it hears it at their own setting, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a quiet session as a stopped one, on the rule in AMB-32604.
  - 7. A user who sets it back sees the session as loud as before, on the rule in AMB-32602.
- **Data:** the user's own volume setting.
- **API and events:** none.
- **UI:** the session; states: own volume.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-18500.
- **Acceptance:**
  - [ ] Own volume separate.
  - [ ] Device volume kept.
  - [ ] Both shown.
  - [ ] Setting kept across sounds.
  - [ ] Back works.
- **Test plan:** unit (volume path), manual script (lower a session's volume and check the device's).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` runs the sound's own output at commit 37105ab and no rule covers a volume apart from the system.
- **Arabic and RTL:** Direction independent.

### AMB-32601 A session the user turns down to almost nothing

- **Parent / sub-features:** child of AMB-32600, children AMB-32601.1 (almost silent), AMB-32601.2 (the user), AMB-32601.3 (limits)
- **What it does:** Lets a user run a session at almost no sound, and never lets it become silent without saying so.
- **Rules and edge cases:**
  - 1. A user turns a session down to almost nothing, on the rule in AMB-18500.
  - 2. The app never lets a session become silent without one plain line, on the rule in AMB-32604.
  - 3. A user who turns it down sees the level in plain words, on the rule in AMB-32601.
  - 4. The app never changes the sound's own length for a quiet level, on the rule in AMB-32601.
  - 5. A user who hears it hears the sound at the level they set, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a quiet session as a paused one, on the rule in AMB-32604.
  - 7. A user who turns it up sees the level rise at once, on the rule in AMB-32601.
- **Data:** the user's own volume setting.
- **API and events:** none.
- **UI:** the session; states: almost silent.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-32600.
- **Acceptance:**
  - [ ] Quiet level works.
  - [ ] Silence stated.
  - [ ] Level shown.
  - [ ] Length kept.
  - [ ] Turning up works.
- **Test plan:** unit (quiet path), manual script (set the level to the lowest step).
- **Sources:** our design.
- **Baseline:** no rule covers a session turned down to almost nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32602 A sound whose own volume the user sets per sound

- **Parent / sub-features:** child of AMB-32600, children AMB-32602.1 (per sound), AMB-32602.2 (the user), AMB-32602.3 (limits)
- **What it does:** Keeps a volume for each sound the user picks, and never applies one sound's level to another.
- **Rules and edge cases:**
  - 1. A user sets a volume for one sound of their own, on the rule in AMB-18500.
  - 2. The app never applies one sound's level to another, on the rule in AMB-32604.
  - 3. A user who switches sounds sees each at its own level, on the rule in AMB-32602.
  - 4. The app never changes a sound's own level for a switch, on the rule in AMB-32602.
  - 5. A user who picks a sound they never set hears it at the app's own level, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 6. The app never counts a sound's own level as the device's, on the rule in AMB-32604.
  - 7. A user who sets a level again sees the new one kept, on the rule in AMB-32602.
- **Data:** each sound's own volume.
- **API and events:** none.
- **UI:** the session; states: per sound level.
- **Repo placement:** `packages/db/src/repos/audio.ts` for each sound's own setting.
- **Dependencies:** AMB-32600.
- **Acceptance:**
  - [ ] Level per sound.
  - [ ] Nothing shared.
  - [ ] Each at its own.
  - [ ] Default for new sounds.
  - [ ] New level kept.
- **Test plan:** unit (per sound path), manual script (set two sounds to different levels and switch).
- **Sources:** our design.
- **Baseline:** no rule covers a volume set per sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32603 A session the user hears through one ear

- **Parent / sub-features:** child of AMB-32600, children AMB-32603.1 (one ear), AMB-32603.2 (the user), AMB-32603.3 (limits)
- **What it does:** Lets a user send a session's sound to one ear only, and never leaves one side silent without saying so.
- **Rules and edge cases:**
  - 1. A user sends a session's sound to one ear, on the rule in AMB-18500.
  - 2. The app never leaves one side silent without one plain line, on the rule in AMB-32604.
  - 3. A user who picks one ear sees which side they picked, on the rule in AMB-32603.
  - 4. The app never changes the sound's own mix for one ear, on the rule in AMB-32603.
  - 5. A user who hears it hears the sound on that side only, on the rule in `apps/web/src/lib/audio-graph.ts`.
  - 6. The app never counts one ear as a broken output, on the rule in AMB-32604.
  - 7. A user who picks both ears hears the sound as before, on the rule in AMB-32603.
- **Data:** the user's own ear setting.
- **API and events:** none.
- **UI:** the session; states: one ear.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound's own path.
- **Dependencies:** AMB-32600.
- **Acceptance:**
  - [ ] One ear works.
  - [ ] Silence stated.
  - [ ] Side shown.
  - [ ] Mix kept.
  - [ ] Both ears works.
- **Test plan:** unit (one ear path), manual script (send a session to one ear and back).
- **Sources:** our design.
- **Baseline:** no rule covers a session heard through one ear at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32604 What a session's own volume never changes

- **Parent / sub-features:** child of AMB-32600, children AMB-32604.1 (the limits), AMB-32604.2 (the user), AMB-32604.3 (limits)
- **What it does:** Keeps a session's volume its own, and never a change to the device, the user's settings or another person's session.
- **Rules and edge cases:**
  - 1. A session's volume never changes the device's own volume, on the rule in AMB-32604.
  - 2. A session's volume never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A session's volume never changes the sound's own file, on the rule in `packages/db/src/repos/audio.ts`.
  - 4. A session's volume never changes the user's own session history, on the rule in AMB-32604.
  - 5. A session's volume never changes another app's own sound, on the rule in AMB-32604.
  - 6. A session's volume never changes another person's own session, on the rule in AMB-32604.
  - 7. A session's volume never changes what the app stores about the user's own time, on the rule in AMB-32604.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any volume.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-32600.
- **Acceptance:**
  - [ ] Device volume kept.
  - [ ] Settings kept.
  - [ ] Sound file kept.
  - [ ] History kept.
  - [ ] Other apps kept.
- **Test plan:** unit (no stored change), manual script (change a session's volume and compare the device's).
- **Sources:** our design.
- **Baseline:** no rule covers what a session's own volume never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
