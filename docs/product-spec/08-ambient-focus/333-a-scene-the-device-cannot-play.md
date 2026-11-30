# 08.333 Ambient focus: a scene the device cannot play

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The sounds a user picks are AMB-17200, a scene built from the user's own recording is AMB-19900, and audio records live in `packages/db/src/repos/audio.ts`.

### AMB-33300 A scene the device cannot play

- **Parent / sub-features:** child of AMB-17200, children AMB-33300.1 (the failure), AMB-33300.2 (the user), AMB-33300.3 (limits)
- **What it does:** Says plainly when a scene cannot play on the user's own device, and never swaps in a different scene.
- **Rules and edge cases:**
  - 1. A scene the device cannot play says so in one plain line, on the rule in AMB-17200.
  - 2. The app never swaps in a different scene, on the rule in AMB-33304.
  - 3. A user who sees the line sees which scenes the device can play, on the rule in AMB-33300.
  - 4. The app never changes the scene's own file, on the rule in AMB-33300.
  - 5. A user who starts a session hears the app's own fallback scene, on the rule in AMB-33302.
  - 6. The app never counts an unplayable scene as a deleted one, on the rule in AMB-33304.
  - 7. A user who plays it on another device sees it work, on the rule in AMB-33301.
- **Data:** the scene's own file.
- **API and events:** none.
- **UI:** the sounds screen; states: cannot play.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own file.
- **Dependencies:** AMB-17200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing swapped.
  - [ ] Playable scenes listed.
  - [ ] File kept.
  - [ ] Fallback plays.
- **Test plan:** unit (failure path), manual script (play a scene in a format the device lacks).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the scene's own file at commit 37105ab and no rule covers a scene the device cannot play.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33301 A scene the user recorded that the device cannot play

- **Parent / sub-features:** child of AMB-33300, children AMB-33301.1 (the own recording), AMB-33301.2 (the user), AMB-33301.3 (limits)
- **What it does:** Keeps a user's own recording the device cannot play and says plainly that it stays saved, and never deletes it.
- **Rules and edge cases:**
  - 1. A recording the device cannot play stays saved, on the rule in AMB-17200.
  - 2. The app never deletes a recording because a device cannot play it, on the rule in AMB-33304.
  - 3. A user who sees it sees one plain line that it is saved but unplayable here, on the rule in AMB-33301.
  - 4. The app never changes the recording's own file, on the rule in AMB-33301.
  - 5. A user who plays it on another device hears their own sound, on the rule in AMB-33300.
  - 6. The app never counts an unplayable recording as a lost one, on the rule in AMB-33304.
  - 7. A user who records again sees the new one play if the device takes it, on the rule in AMB-33301.
- **Data:** the user's own recording.
- **API and events:** none.
- **UI:** the sounds screen; states: saved, unplayable.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own recording.
- **Dependencies:** AMB-33300.
- **Acceptance:**
  - [ ] Recording kept.
  - [ ] Nothing deleted.
  - [ ] Line shown.
  - [ ] File kept.
  - [ ] New recording plays.
- **Test plan:** unit (own recording path), manual script (record in a format the device cannot play).
- **Sources:** our design.
- **Baseline:** no rule covers a user's own recording the device cannot play at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33302 A scene that stops playing mid session

- **Parent / sub-features:** child of AMB-33300, children AMB-33302.1 (the stop), AMB-33302.2 (the user), AMB-33302.3 (limits)
- **What it does:** Says plainly when a scene stops mid session and keeps the session's own timer running, and never restarts the sound without the user's yes.
- **Rules and edge cases:**
  - 1. A scene that stops mid session says so in one plain line, on the rule in AMB-17200.
  - 2. The app never restarts a sound without the user's yes, on the rule in AMB-33304.
  - 3. A user who sees it sees the session's own time still running, on the rule in AMB-33302.
  - 4. The app never counts a stopped sound as a stopped session, on the rule in AMB-33302.
  - 5. A user who restarts the sound hears it from where it stopped, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a restart as a new session, on the rule in AMB-33304.
  - 7. A user who lets the session run sees it end on time without sound, on the rule in AMB-33302.
- **Data:** the session's own time and sound.
- **API and events:** none.
- **UI:** the session; states: sound stopped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-33300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No restart unasked.
  - [ ] Timer keeps running.
  - [ ] Restart resumes.
  - [ ] Ends on time.
- **Test plan:** unit (stop path), manual script (stop the sound mid session by breaking the file).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that stops playing mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33303 A scene the device cannot play while another plays

- **Parent / sub-features:** child of AMB-33300, children AMB-33303.1 (the second scene), AMB-33303.2 (the user), AMB-33303.3 (limits)
- **What it does:** Plays the scene that works when the user picks two and one cannot play, and says plainly which one it left out.
- **Rules and edge cases:**
  - 1. A user picks two scenes and the one that works plays, on the rule in AMB-17200.
  - 2. The app never plays a scene the device cannot, on the rule in AMB-33304.
  - 3. A user who picks them sees which one was left out, on the rule in AMB-33303.
  - 4. The app never changes the working scene's own sound for a failure, on the rule in AMB-33303.
  - 5. A user who hears it hears only the working scene, on the rule in AMB-33300.
  - 6. The app never counts one working scene as two, on the rule in AMB-33304.
  - 7. A user who picks two that work hears both, on the rule in AMB-33303.
- **Data:** each scene's own file.
- **API and events:** none.
- **UI:** the session; states: one left out.
- **Repo placement:** `packages/db/src/repos/audio.ts` for each scene's own file.
- **Dependencies:** AMB-33300.
- **Acceptance:**
  - [ ] Working scene plays.
  - [ ] Nothing unplayable played.
  - [ ] Left out named.
  - [ ] Working sound kept.
  - [ ] Two working scenes play.
- **Test plan:** unit (pair path), manual script (pick a working and a broken scene together).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that cannot play beside one that does at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33304 What an unplayable scene never changes

- **Parent / sub-features:** child of AMB-33300, children AMB-33304.1 (the limits), AMB-33304.2 (the user), AMB-33304.3 (limits)
- **What it does:** Keeps a failure a problem with one file on one device, and never a change to the user's scenes, settings or history.
- **Rules and edge cases:**
  - 1. A failure never changes the scene's own file, on the rule in AMB-33304.
  - 2. A failure never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A failure never changes the user's own session history, on the rule in AMB-33304.
  - 4. A failure never changes a scene the marketplace offers, on the rule in AMB-33304.
  - 5. A failure never changes another person's own scenes, on the rule in AMB-33304.
  - 6. A failure never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 7. A failure never changes what the app stores about the user's own time, on the rule in AMB-33304.
- **Data:** none.
- **API and events:** none.
- **UI:** the sounds screen; states: any failure.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own file.
- **Dependencies:** AMB-33300.
- **Acceptance:**
  - [ ] File kept.
  - [ ] Settings kept.
  - [ ] History kept.
  - [ ] Marketplace scenes kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (play an unplayable scene and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what an unplayable scene never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
