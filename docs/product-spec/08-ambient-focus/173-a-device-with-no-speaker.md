# 08.173 Ambient focus: a device with no speaker

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. App sounds and silent mode are AMB-4700 and hearing aid routing is AMB-6700. The audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-17300 A device with no speaker

- **Parent / sub-features:** child of AMB-4700, children AMB-17300.1 (the device), AMB-17300.2 (the session), AMB-17300.3 (limits)
- **What it does:** Keeps a session usable on a device that has no sound output the app can use.
- **Rules and edge cases:**
  - 1. A session on a device with no sound output runs with its screen and its timer and the app never ends it.
  - 2. The app shows the scene as playing with no sound and the app never shows it as broken, on the rule in AMB-11600.
  - 3. The app never plays a substitute sound through another route.
  - 4. The app never asks the user to connect a speaker.
  - 5. The app records the session as a session and the app never records it as a failed start.
  - 6. The app never shows a line about a missing speaker.
  - 7. The app keeps the user's own volume for the scene for a device that has one.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: sound, no sound output.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`, session runtime (path unknown at 37105ab).
- **Dependencies:** AMB-4700, AMB-11600, AMB-6700.
- **Acceptance:**
  - [ ] Session runs.
  - [ ] Shown as playing.
  - [ ] No substitute sound.
  - [ ] Recorded as a session.
  - [ ] No line shown.
- **Test plan:** unit (no output device), manual script (run a session with the output disabled).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` starts the audio context at commit 37105ab and no rule covers a device with no output.
- **Arabic and RTL:** Direction independent.

### AMB-17301 A device whose only output is a hearing aid

- **Parent / sub-features:** child of AMB-17300, children AMB-17301.1 (the aid), AMB-17301.2 (the sound), AMB-17301.3 (limits)
- **What it does:** Keeps a scene's sound at the user's own level when the only output is a hearing aid.
- **Rules and edge cases:**
  - 1. A session whose only output is a hearing aid plays at the user's own scene volume and the app never raises it, on the rule in AMB-6700.
  - 2. The app never changes the device's own hearing aid settings.
  - 3. The app never routes the sound to another output without the user.
  - 4. The app keeps the session running when the aid disconnects and the app never ends it, on the rule in AMB-12300.
  - 5. The app never shows a line about a hearing aid.
  - 6. The app records the session and its own length as usual.
  - 7. The app never counts an aid as a speaker for its own chime, on the rule in AMB-11200.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: aid connected, disconnected.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17300, AMB-6700, AMB-12300.
- **Acceptance:**
  - [ ] Own volume used.
  - [ ] Aid settings untouched.
  - [ ] No rerouting.
  - [ ] Session kept on disconnect.
  - [ ] No line shown.
- **Test plan:** unit (aid output), manual script (run a session on a phone with an aid connected).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a hearing aid as the only output at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17302 A session on a device whose sound is muted at the system level

- **Parent / sub-features:** child of AMB-17300, children AMB-17302.1 (the mute), AMB-17302.2 (the record), AMB-17302.3 (limits)
- **What it does:** Keeps a muted device's session recorded as a session the user ran.
- **Rules and edge cases:**
  - 1. A session on a muted device runs and the app never shows the mute as a broken scene, on the rule in AMB-4700.
  - 2. The app never changes the device's mute setting.
  - 3. The app records the session with its real length and the app never drops it for being silent.
  - 4. The app never shows a line asking the user to turn the sound up.
  - 5. The app keeps the user's habit day marked, on the rule in AMB-13200.
  - 6. The app never counts a muted session as a break.
  - 7. The app keeps the scene's own volume for a later session on a device with sound.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: sound, muted.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-17300, AMB-4700, AMB-13200.
- **Acceptance:**
  - [ ] Session runs.
  - [ ] Mute untouched.
  - [ ] Real length recorded.
  - [ ] Habit day marked.
  - [ ] No line shown.
- **Test plan:** unit (muted device), manual script (mute the device and run a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a muted device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17303 A chime on a device with no sound

- **Parent / sub-features:** child of AMB-17300, children AMB-17303.1 (the chime), AMB-17303.2 (the notice), AMB-17303.3 (limits)
- **What it does:** Keeps the end of a session clear when the device cannot play the end chime.
- **Rules and edge cases:**
  - 1. A session that ends on a device with no sound shows its end on the screen and the app never relies on the chime alone, on the rule in AMB-11200.
  - 2. The app never shows a line saying the chime could not play.
  - 3. The app keeps the session's own record and its length.
  - 4. The app never plays the chime through another app.
  - 5. The app never repeats the end notice because the chime failed.
  - 6. The app keeps the user's spoken end notice setting as they set it, on the rule in AMB-9200.
  - 7. The app never counts a missed chime as a failed session.
- **Data:** none.
- **API and events:** none.
- **UI:** the session's end screen; states: chime played, no sound.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17300, AMB-11200, AMB-9200.
- **Acceptance:**
  - [ ] End shown on screen.
  - [ ] No line about the chime.
  - [ ] Record kept.
  - [ ] No repeat notice.
  - [ ] Setting kept.
- **Test plan:** unit (no sound at the end), manual script (run a session on a muted device to its end).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an end chime with no output at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17304 What a device with no speaker never does

- **Parent / sub-features:** child of AMB-17300, children AMB-17304.1 (no substitute), AMB-17304.2 (no report), AMB-17304.3 (limits)
- **What it does:** Keeps a silent device from changing the user's settings, sending a sound elsewhere or reporting them.
- **Rules and edge cases:**
  - 1. A device with no output never makes the app play a sound through another app or a call.
  - 2. The app never changes the device's own sound settings or its own volume for a missing speaker, on the rule in AMB-17302.
  - 3. The app never reports which devices a user runs sessions on.
  - 4. The app never counts sessions on a silent device differently from others.
  - 5. The app never tells a focus partner that a user's device had no sound, on the rule in AMB-3600.
  - 6. The app never shows a line suggesting the user fix their device.
  - 7. The help states in one sentence that a session runs with or without sound.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17300, AMB-17302, AMB-3600.
- **Acceptance:**
  - [ ] No sound elsewhere.
  - [ ] Settings untouched.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run a session with the output disabled and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a silent device may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
