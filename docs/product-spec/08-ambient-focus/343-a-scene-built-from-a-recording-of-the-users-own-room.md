# 08.343 Ambient focus: a scene built from a recording of the user's own room

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays a sound is AMB-33000, the user's own recordings are AMB-24100, and stored sounds are in `packages/db/src/repos/audio.ts`.

### AMB-34300 A scene built from a recording of the user's own room

- **Parent / sub-features:** child of AMB-33000, children AMB-34300.1 (the recording), AMB-34300.2 (the user), AMB-34300.3 (limits)
- **What it does:** Lets a user record their own room and use it as a scene's sound, and never keeps the recording without their say.
- **Rules and edge cases:**
  - 1. A user records their own room and sets it as a sound, on the rule in AMB-33000.
  - 2. The app never keeps the recording unless the user saves it, on the rule in AMB-34304.
  - 3. A user who records sees how long the recording is before saving, on the rule in AMB-34300.
  - 4. The app never changes the recording's own length for the scene, on the rule in AMB-34300.
  - 5. A user who plays it hears their own room, on the rule in AMB-34302.
  - 6. The app never counts a recording as a sound from the library, on the rule in AMB-34304.
  - 7. A user who discards it sees the scene as it was, on the rule in AMB-34301.
- **Data:** the user's own recordings.
- **API and events:** none.
- **UI:** the scene editor; states: recording saved.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Records and plays.
  - [ ] Saved only if asked.
  - [ ] Length shown.
  - [ ] Length kept.
  - [ ] Discard works.
- **Test plan:** unit (recording path), manual script (record ten seconds and play it in a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` stores sounds at commit 37105ab and no rule covers a recording of the user's own room.
- **Arabic and RTL:** Direction independent.

### AMB-34301 A recording the user discards

- **Parent / sub-features:** child of AMB-34300, children AMB-34301.1 (the discard), AMB-34301.2 (the user), AMB-34301.3 (limits)
- **What it does:** Throws a recording away when the user discards it, and never leaves it stored where they cannot see it.
- **Rules and edge cases:**
  - 1. A discarded recording is gone from storage, on the rule in AMB-24100.
  - 2. The app never leaves a discarded recording stored, on the rule in AMB-34304.
  - 3. A user who discards sees the scene keep its other sounds, on the rule in AMB-34301.
  - 4. The app never changes the scene's own name or order for a discard, on the rule in AMB-34301.
  - 5. A user who looks in their recordings does not find it, on the rule in AMB-34300.
  - 6. The app never counts a discard as a scene delete, on the rule in AMB-34304.
  - 7. A user who records again sees a new recording, not the old one back, on the rule in AMB-34301.
- **Data:** the user's own recordings.
- **API and events:** none.
- **UI:** the scene editor; states: discarded.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Gone from storage.
  - [ ] Nothing left behind.
  - [ ] Other sounds kept.
  - [ ] Not in the list.
  - [ ] New recording is new.
- **Test plan:** unit (discard path), manual script (record and discard, then look for it).
- **Sources:** our design.
- **Baseline:** no rule covers discarding a recording at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34302 A recording with a noise the user did not want

- **Parent / sub-features:** child of AMB-34300, children AMB-34302.1 (the noise), AMB-34302.2 (the user), AMB-34302.3 (limits)
- **What it does:** Lets a user cut a stretch out of their own recording, and never smooths or filters the rest without their say.
- **Rules and edge cases:**
  - 1. A user cuts a stretch out of their own recording, on the rule in AMB-24100.
  - 2. The app never filters the rest of a recording without the user's say, on the rule in AMB-34304.
  - 3. A user who cuts sees the new length in plain words, on the rule in AMB-34302.
  - 4. The app never changes the recording's own sound beyond the cut, on the rule in AMB-34302.
  - 5. A user who plays it hears the cut gone, on the rule in AMB-34300.
  - 6. The app never counts a cut as a new recording, on the rule in AMB-34304.
  - 7. A user who cuts the whole recording sees it refused with one plain line, on the rule in AMB-34302.
- **Data:** the user's own recordings.
- **API and events:** none.
- **UI:** the recording; states: cut.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Cut works.
  - [ ] Rest unfiltered.
  - [ ] New length shown.
  - [ ] Sound otherwise same.
  - [ ] Cutting all refused.
- **Test plan:** unit (cut path), manual script (cut a noisy second out of a recording).
- **Sources:** our design.
- **Baseline:** no rule covers cutting a stretch out of a recording at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34303 A recording that picks up a private conversation

- **Parent / sub-features:** child of AMB-34300, children AMB-34303.1 (the voices), AMB-34303.2 (the user), AMB-34303.3 (limits)
- **What it does:** Says plainly that a recording holds whatever was in the room, and never sends it anywhere the user did not choose.
- **Rules and edge cases:**
  - 1. A user who saves a recording sees one plain line that voices in the room are in it, on the rule in AMB-34300.
  - 2. The app never sends a recording anywhere the user did not choose, on the rule in AMB-34304.
  - 3. A user who shares a scene sees the recording left out unless they say so, on the rule in AMB-34303.
  - 4. The app never changes the recording's own sound to hide voices, on the rule in AMB-34303.
  - 5. A user who keeps it to themselves sees it play only on their own device, on the rule in AMB-34300.
  - 6. The app never counts a private recording as a shared sound, on the rule in AMB-34304.
  - 7. A user who discards it after sees it gone as any other, on the rule in AMB-34301.
- **Data:** the user's own recordings.
- **API and events:** none.
- **UI:** the recording; states: saved with voices.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing sent anywhere.
  - [ ] Left out of shares.
  - [ ] Sound unchanged.
  - [ ] Discard works.
- **Test plan:** unit (privacy path), manual script (save a recording and share the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a recording that holds voices at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34304 What a recording never changes

- **Parent / sub-features:** child of AMB-34300, children AMB-34304.1 (the limits), AMB-34304.2 (the user), AMB-34304.3 (limits)
- **What it does:** Keeps a recording one sound of the user's own, and never a change to the library, the scene's timer or another user's sounds.
- **Rules and edge cases:**
  - 1. A recording never changes the library's own sounds, on the rule in AMB-34304.
  - 2. A recording never changes the scene's own timer, on the rule in AMB-32700.
  - 3. A recording never changes the user's own volume, on the rule in AMB-34304.
  - 4. A recording never changes another user's own sounds, on the rule in AMB-34304.
  - 5. A recording never changes another scene's own sounds, on the rule in AMB-34304.
  - 6. A recording never changes what the app stores about the user's microphone use, on the rule in AMB-34304.
  - 7. A recording never changes the scene's own name or order, on the rule in AMB-34304.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any recording.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Library kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Other users kept.
  - [ ] Name and order kept.
- **Test plan:** unit (no stored change), manual script (add a recording and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a recording never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
