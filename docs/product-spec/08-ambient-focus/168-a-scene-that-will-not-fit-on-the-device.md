# 08.168 Ambient focus: a scene that will not fit on the device

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Storage and pack size are AMB-3900 and a scene download that fails is AMB-8300. Packs are read through `packages/core/src/focus-soundscape.ts`.

### AMB-16800 A scene that will not fit on the device

- **Parent / sub-features:** child of AMB-3900, children AMB-16800.1 (the check), AMB-16800.2 (the words), AMB-16800.3 (limits)
- **What it does:** Tells the user before a download when a scene needs more space than the device has.
- **Rules and edge cases:**
  - 1. A scene larger than the free space is refused before its download starts and the app says in one line that the device is full.
  - 2. The app never starts a download it knows will not fit.
  - 3. The app never removes another scene to make room on its own, on the rule in AMB-3900.
  - 4. The app never shows the scene as broken after a refusal and the app keeps it in the list with its own name, on the rule in AMB-8300.
  - 5. The app never shows a number of megabytes in the refusal line.
  - 6. The app never asks the user to buy more space.
  - 7. The app keeps the user's own scenes and their sound untouched.
- **Data:** the device's free space read before a download.
- **API and events:** the download endpoint refuses a scene that will not fit.
- **UI:** the scene list; states: room, no room.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, pack loader (path unknown at 37105ab).
- **Dependencies:** AMB-3900, AMB-8300, AMB-16801.
- **Acceptance:**
  - [ ] Refused before downloading.
  - [ ] One line shown.
  - [ ] Nothing removed for room.
  - [ ] Scene still listed.
  - [ ] Own scenes kept.
- **Test plan:** unit (no free space), manual script (fill the device and add a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers free space before a download.
- **Arabic and RTL:** The line is translated.

### AMB-16801 A download that runs out of space part way

- **Parent / sub-features:** child of AMB-16800, children AMB-16801.1 (the run out), AMB-16801.2 (the files), AMB-16801.3 (limits)
- **What it does:** Ends a download cleanly when the device fills up while it runs.
- **Rules and edge cases:**
  - 1. A download that runs out of space stops and the app removes the part it wrote and the app never leaves a half scene.
  - 2. The app says in one line that the scene did not finish and the app never shows an error screen.
  - 3. The app keeps the scene in the list as not downloaded and the app never shows it as ready, on the rule in AMB-8300.
  - 4. The app never removes another scene to finish the download, on the rule in AMB-3900.
  - 5. The app never retries on its own more than once.
  - 6. The app keeps the user's own scenes and their records.
  - 7. The app never counts the partial download as a scene in the user's list.
- **Data:** pack download state.
- **API and events:** none.
- **UI:** the scene list; states: downloading, stopped.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16800, AMB-8300, AMB-3900.
- **Acceptance:**
  - [ ] Download stopped.
  - [ ] Partial files removed.
  - [ ] One line shown.
  - [ ] Scene not shown as ready.
  - [ ] Nothing else removed.
- **Test plan:** unit (space runs out), manual script (fill the device during a download).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a download that runs out of space at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16802 Space freed by taking a scene off the device

- **Parent / sub-features:** child of AMB-16800, children AMB-16802.1 (the removal), AMB-16802.2 (the list), AMB-16802.3 (limits)
- **What it does:** Keeps the user's records when they free space by removing a scene.
- **Rules and edge cases:**
  - 1. Removing a scene frees its space and the app never removes the sessions that played it, on the rule in AMB-4200.
  - 2. The app keeps the scene in the list as not downloaded and the app never deletes the scene itself, on the rule in AMB-10700.
  - 3. The app never removes a second scene to free more space without the user.
  - 4. The app never shows a line about freed space.
  - 5. The app keeps the user's habit link to the scene, on the rule in AMB-3300.
  - 6. The app keeps the scene's own volume and length for its next download.
  - 7. The app never counts a removal as a lost scene.
- **Data:** pack files removed; the scene kept.
- **API and events:** DELETE `/api/focus/scenes/:id/files`.
- **UI:** the scene list; states: downloaded, not downloaded.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16800, AMB-4200, AMB-10700.
- **Acceptance:**
  - [ ] Space freed.
  - [ ] Sessions kept.
  - [ ] Scene still listed.
  - [ ] Habit link kept.
  - [ ] Settings kept.
- **Test plan:** unit (remove files), manual script (remove a scene's files and open its record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers freeing space with a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16803 A scene that will not fit on one device but fits on another

- **Parent / sub-features:** child of AMB-16800, children AMB-16803.1 (the devices), AMB-16803.2 (the list), AMB-16803.3 (limits)
- **What it does:** Keeps the scene list the same on both devices while one of them cannot hold the scene.
- **Rules and edge cases:**
  - 1. A scene too large for one device stays in that device's list as not downloaded and the app never removes it from the list.
  - 2. The app shows the scene as ready on the device that has room and the app never shows it as ready on the other, on the rule in AMB-5800.
  - 3. The app never downloads the scene on the small device because the other device has it.
  - 4. The app never shows a line about another device's space.
  - 5. The app keeps the user's own order of scenes on both devices, on the rule in AMB-13300.
  - 6. The app never counts one scene twice in the user's list for two devices.
  - 7. The app keeps each device's own volume for the scene.
- **Data:** pack installs per device.
- **API and events:** none.
- **UI:** the scene list on two devices; states: ready here, not there.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16800, AMB-5800, AMB-13300.
- **Acceptance:**
  - [ ] Listed on both.
  - [ ] Ready only where it fits.
  - [ ] Not copied between devices.
  - [ ] Order kept.
  - [ ] Volume per device.
- **Test plan:** unit (two devices), manual script (add a large scene on a phone and a tablet).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene that fits one device only at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16804 What a space check never does

- **Parent / sub-features:** child of AMB-16800, children AMB-16804.1 (no cleanup), AMB-16804.2 (no report), AMB-16804.3 (limits)
- **What it does:** Keeps a space check from deleting scenes, counting the device or reporting the user.
- **Rules and edge cases:**
  - 1. A space check never deletes a scene, a record or a note to make room, on the rule in AMB-3900.
  - 2. The app never reports how full a device is and never counts refused downloads.
  - 3. The app never tells a publisher that a scene was too large for a device.
  - 4. The app never shows a scene as unavailable for everyone because one device was full, on the rule in AMB-16803.
  - 5. The app never asks for permission to manage the device's files.
  - 6. The app never shows a line suggesting the user delete other apps.
  - 7. The help states in one sentence that a scene needs room on the device before it downloads.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16800, AMB-3900, AMB-16803.
- **Acceptance:**
  - [ ] Nothing deleted.
  - [ ] Nothing reported.
  - [ ] Publisher not told.
  - [ ] Scene available elsewhere.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (fill the device, add a scene, read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a space check may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
