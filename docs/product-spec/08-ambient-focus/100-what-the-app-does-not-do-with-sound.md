# 08.100 Ambient focus: what the app does not do with sound

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, `apps/web/src/lib/audio-engine.ts` and `apps/web/src/lib/plugins.ts`. A scene's volume is AMB-9600; the scenes a user has are AMB-4000.

### AMB-9900 A sound file the user brings

- **Parent / sub-features:** child of AMB-4000, children AMB-9900.1 (refused), AMB-9900.2 (the line), AMB-9900.3 (limits)
- **What it does:** Refuses a user's own recording as a scene, in one line, and keeps the scenes the app ships.
- **Rules and edge cases:**
  - 1. The app accepts no sound file from a user, from a device or from a link, and the scene list offers no control that would take one.
  - 2. A user who asks for their own sound is told in one line that the app plays the scenes it ships.
  - 3. The app never reads a file from the device to check whether it is sound and never shows a picker for one.
  - 4. A sound file dropped on the app is ignored, and the app says nothing about it.
  - 5. The app never converts a user's file to a scene and never stores one on the device.
  - 6. Where a scene's sound is missing from a device, the app says so in one line and offers the other scenes.
  - 7. The app keeps no count of how many times a user asked for their own sound.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] No file accepted.
  - [ ] One line for the request.
  - [ ] No file picker.
  - [ ] Dropped file ignored.
  - [ ] Missing sound says so.
- **Test plan:** device check of a dropped file, copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` builds a scene from the app's own parts, and nothing reads a user's file.
- **Arabic and RTL:** The line is translated.

### AMB-9901 A scene recorded in a room

- **Parent / sub-features:** child of AMB-4000, children AMB-9901.1 (no recording), AMB-9901.2 (microphone), AMB-9901.3 (limits)
- **What it does:** Keeps the microphone out of the scene work, since a scene is built from the app's own sound and not from a room.
- **Rules and edge cases:**
  - 1. The app never records sound for a scene and never asks for the microphone to build one.
  - 2. A microphone is used only for starting a session by voice, as AMB-9300 says, and never while a session runs.
  - 3. The app never plays a user's room back to them and never mixes a recording into a scene.
  - 4. The app keeps no recording of a room, at any length, and the audio engine's listening returns words rather than sound.
  - 5. Where a device has no microphone, the scene work is unchanged and the voice start is simply absent.
  - 6. The app never asks the user to describe a room so it can pick a scene.
  - 7. No copy calls a scene a recording or says the app captures sound.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape, audio engine.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] No recording for a scene.
  - [ ] Microphone only for voice start.
  - [ ] Nothing played back.
  - [ ] No recording kept.
  - [ ] No capture claim.
- **Test plan:** check the audio engine's capture paths, copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` exports `listenForSpeech(timeoutMs)` and `playChime(...)`, and no path records sound for a scene.
- **Arabic and RTL:** Direction independent.

### AMB-9902 Sound that leaves the device

- **Parent / sub-features:** child of AMB-4000, children AMB-9902.1 (no upload), AMB-9902.2 (no service), AMB-9902.3 (limits)
- **What it does:** Keeps a scene's sound on the device, so nothing about what a user listens to travels.
- **Rules and edge cases:**
  - 1. The app never uploads a scene's sound and never sends a user's scene choice to a service.
  - 2. The app never asks a service to make a scene, mix one or pick one for the user.
  - 3. A scene's sound comes from the app's own files on the device, and the app never streams a scene from a server.
  - 4. The app keeps no record of which scenes a user played and when, beyond the session's own scene name.
  - 5. The app never reports a scene's volume, its length or its part balance anywhere.
  - 6. Where a scene's file is missing from a device's copy, the app says so in one line rather than fetching it.
  - 7. The app never shares a scene with another person, and no scene is a design in the marketplace.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Nothing uploaded.
  - [ ] No service picks or makes a scene.
  - [ ] No streaming.
  - [ ] No play record beyond the session's scene.
  - [ ] Missing file says so.
- **Test plan:** check the sound path's calls, unit (missing file).
- **Sources:** our design.
- **Baseline:** `[x]` corrected 2026-12-02: scenes are generated on the device by `packages/core/src/audio/generators/`, and no service call sits on the path.
- **Arabic and RTL:** Direction independent.

### AMB-9903 A scene that comes with a design

- **Parent / sub-features:** child of AMB-4000, children AMB-9903.1 (no scene in a design), AMB-9903.2 (marketplace), AMB-9903.3 (limits)
- **What it does:** Keeps a marketplace design from carrying a scene or a sound setting into a user's app.
- **Rules and edge cases:**
  - 1. A design carries no scene, no volume and no sound file, as MKT-9304 says of what an install brings.
  - 2. Installing a design never changes which scene a user has chosen and never starts one.
  - 3. A listing never shows a scene as part of what it offers, and the app never names a scene on a listing.
  - 4. The app never plays a scene to preview a design.
  - 5. A page's blocks carry no sound and no control that plays one.
  - 6. Where a publisher writes about a scene in a listing's words, it stays words and changes nothing in the app.
  - 7. The app never counts how many people installed a design and played a scene after it.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** install path, soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] No scene in a design.
  - [ ] Chosen scene untouched.
  - [ ] No scene on a listing.
  - [ ] No preview sound.
  - [ ] No install and play count.
- **Test plan:** check the design record's fields, unit (install with a scene chosen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/plugins.ts` exposes `ensurePluginsLoaded(): Promise<unknown>` and no design record carries a scene.
- **Arabic and RTL:** Direction independent.

### AMB-9904 What sound in the app does not promise

- **Parent / sub-features:** child of AMB-4000, children AMB-9904.1 (no new scenes), AMB-9904.2 (no claim of effect), AMB-9904.3 (limits)
- **What it does:** Keeps the app from promising scenes it does not ship or an effect on a user's focus.
- **Rules and edge cases:**
  - 1. The app adds no scene without a new entry here, and no copy promises scenes that are coming.
  - 2. No copy says a scene improves focus, raises concentration or is backed by research.
  - 3. The app never measures a user's focus, their heart rate or their attention and never ties a scene to a result.
  - 4. The app never tells a user which scene suits them and never picks one for them.
  - 5. A scene plays for as long as the session or break runs and never on its own outside one.
  - 6. No copy calls a scene a soundscape library, a catalogue or a pack.
  - 7. The help states in one sentence that scenes are the app's own sound, played during a session or a break.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] No promised scenes.
  - [ ] No effect claim.
  - [ ] Nothing measured.
  - [ ] No scene chosen for the user.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no measurement path exists.
- **Sources:** our design.
- **Baseline:** `[x]` corrected 2026-12-02: the app generates its sounds in `packages/core/src/audio/generators/` and states nothing about them.
- **Arabic and RTL:** The sentence is translated.
