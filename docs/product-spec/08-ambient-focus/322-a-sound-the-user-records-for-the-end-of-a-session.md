# 08.322 Ambient focus: a sound the user records for the end of a session

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The sounds a user picks are AMB-17200, a sound the user uploads is AMB-17300, and audio records live in `packages/db/src/repos/audio.ts`.

### AMB-32200 A sound the user records for the end of a session

- **Parent / sub-features:** child of AMB-17200, children AMB-32200.1 (the recording), AMB-32200.2 (the user), AMB-32200.3 (limits)
- **What it does:** Lets a user record a short sound to play at the end of their own sessions, and never records anything before they start.
- **Rules and edge cases:**
  - 1. A user records a short sound of their own for the end of a session, on the rule in AMB-17200.
  - 2. The app never records anything before the user starts, on the rule in AMB-32204.
  - 3. A user who records sees a plain line while the recording runs, on the rule in AMB-32200.
  - 4. The app never changes the user's own recording's sound, on the rule in AMB-32200.
  - 5. A user who plays it back hears their own sound, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a recording as a sound the marketplace offers, on the rule in AMB-32204.
  - 7. A user who records again sees the new sound kept beside the old, on the rule in AMB-32202.
- **Data:** the user's own recording.
- **API and events:** none.
- **UI:** the sounds screen; states: recording.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own sound.
- **Dependencies:** AMB-17200.
- **Acceptance:**
  - [ ] Records on ask only.
  - [ ] Line while recording.
  - [ ] Sound unchanged.
  - [ ] Playback works.
  - [ ] Second recording kept.
- **Test plan:** unit (record path), manual script (record a sound and play it back).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the user's own sounds at commit 37105ab and no rule covers a recorded end sound.
- **Arabic and RTL:** Direction independent.

### AMB-32201 A recording that picked up a voice

- **Parent / sub-features:** child of AMB-32200, children AMB-32201.1 (the voice), AMB-32201.2 (the user), AMB-32201.3 (limits)
- **What it does:** Says plainly that a recording has someone's voice in it and offers to record again, and never keeps a voice the user did not mean.
- **Rules and edge cases:**
  - 1. A recording with a voice in it shows one plain line to the user, on the rule in AMB-17200.
  - 2. The app never keeps a voice the user did not mean to record, on the rule in AMB-32204.
  - 3. A user who sees the line can record again in one tap, on the rule in AMB-32201.
  - 4. The app never sends a recording with a voice anywhere, on the rule in AMB-32201.
  - 5. A user who keeps it anyway hears their own sound at the session's end, on the rule in AMB-32200.
  - 6. The app never counts a voice as a broken recording, on the rule in AMB-32204.
  - 7. A user who records again sees the first one gone, on the rule in AMB-32201.
- **Data:** the user's own recording.
- **API and events:** none.
- **UI:** the sounds screen; states: voice found.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own sound.
- **Dependencies:** AMB-32200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing kept silently.
  - [ ] One tap to redo.
  - [ ] Nothing sent.
  - [ ] Redo replaces.
- **Test plan:** unit (voice path), manual script (record with a voice in the room).
- **Sources:** our design.
- **Baseline:** no rule covers a recording that picked up a voice at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32202 A sound the user records but never picks

- **Parent / sub-features:** child of AMB-32200, children AMB-32202.1 (the unused sound), AMB-32202.2 (the user), AMB-32202.3 (limits)
- **What it does:** Keeps a recorded sound the user never picked, and never plays it at the end of a session until they pick it.
- **Rules and edge cases:**
  - 1. A recorded sound the user never picked is kept in their own list, on the rule in AMB-17200.
  - 2. The app never plays a sound the user did not pick, on the rule in AMB-32204.
  - 3. A user who opens the list sees which sound is picked, on the rule in AMB-32202.
  - 4. The app never changes the picked sound for a new recording, on the rule in AMB-32202.
  - 5. A user who deletes an unused sound sees the picked one kept, on the rule in AMB-32200.
  - 6. The app never counts an unused sound as a sound the marketplace offers, on the rule in AMB-32204.
  - 7. A user who picks it later hears it at the end of the next session, on the rule in AMB-32202.
- **Data:** the user's own recordings.
- **API and events:** none.
- **UI:** the sounds screen; states: list.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own sounds.
- **Dependencies:** AMB-32200.
- **Acceptance:**
  - [ ] Unused sound kept.
  - [ ] Nothing plays unasked.
  - [ ] Picked one marked.
  - [ ] Picked one kept on a delete.
  - [ ] Later pick works.
- **Test plan:** unit (unused path), manual script (record two sounds and pick the second).
- **Sources:** our design.
- **Baseline:** no rule covers a recorded sound the user never picks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32203 A recorded sound the user plays in another session

- **Parent / sub-features:** child of AMB-32200, children AMB-32203.1 (the use), AMB-32203.2 (the user), AMB-32203.3 (limits)
- **What it does:** Lets a user use one recorded sound for both the start and the end of a session, and never plays both at once.
- **Rules and edge cases:**
  - 1. A user picks one recorded sound for the start and the end, on the rule in AMB-17200.
  - 2. The app never plays both ends at once, on the rule in AMB-32204.
  - 3. A user who picks it sees one plain line that the same sound is used twice, on the rule in AMB-32203.
  - 4. The app never changes the recording for a second use, on the rule in AMB-32203.
  - 5. A user who starts a session hears it once, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts two uses as two sounds, on the rule in AMB-32204.
  - 7. A user who changes one use sees the other kept, on the rule in AMB-32203.
- **Data:** the user's own recordings.
- **API and events:** none.
- **UI:** the sounds screen; states: used twice.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own sounds.
- **Dependencies:** AMB-32200.
- **Acceptance:**
  - [ ] One sound, two uses.
  - [ ] Never both at once.
  - [ ] Line shown.
  - [ ] Recording kept.
  - [ ] One change only.
- **Test plan:** unit (two-use path), manual script (pick one sound for start and end).
- **Sources:** our design.
- **Baseline:** no rule covers a recorded sound used at both ends at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32204 What a recording never changes

- **Parent / sub-features:** child of AMB-32200, children AMB-32204.1 (the limits), AMB-32204.2 (the user), AMB-32204.3 (limits)
- **What it does:** Keeps a recording the user's own sound, and never a change to their settings, their history or anyone else's session.
- **Rules and edge cases:**
  - 1. A recording never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 2. A recording never changes the sound the marketplace offers, on the rule in AMB-32204.
  - 3. A recording never changes the user's own session history, on the rule in AMB-32204.
  - 4. A recording never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 5. A recording never changes another person's own sounds, on the rule in AMB-32204.
  - 6. A recording never leaves the user's own device unless they share it, on the rule in AMB-32204.
  - 7. A recording never changes what the app stores about the user's own time, on the rule in AMB-32204.
- **Data:** none.
- **API and events:** none.
- **UI:** the sounds screen; states: any recording.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own sounds.
- **Dependencies:** AMB-32200.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Marketplace sounds kept.
  - [ ] History kept.
  - [ ] Volume kept.
  - [ ] Nothing leaves the device.
- **Test plan:** unit (no stored change), manual script (record and delete a sound and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a recording never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
