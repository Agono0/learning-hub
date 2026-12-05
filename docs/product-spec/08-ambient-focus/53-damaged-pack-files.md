# 08.53 Ambient focus: a pack whose files are missing or damaged

Repo checked at commit 6ee60a6f. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts`, `plugin-loader.ts`, `audio-engine.ts` and `audio-graph.ts`. Everything below is our design unless a Sources line says otherwise. Recovering after a lost audio context is AMB-2002; this covers files that are gone or wrong.

### AMB-5100 A scene whose audio file is missing

- **Parent / sub-features:** child of AMB-4600, children AMB-5100.1 (detection), AMB-5100.2 (state), AMB-5100.3 (limits)
- **What it does:** Keeps a scene from starting into silence when its audio file is gone, and says what happened.
- **Rules and edge cases:**
  - 1. A missing file is detected at load, before the session starts, by checking the pack's file list.
  - 2. The scene is marked as incomplete in the list, with one line naming how many files are missing.
  - 3. Starting a session with an incomplete scene is refused, and the refusal offers the two actions that help: reinstall the pack, or choose another scene.
  - 4. A session already running when a file disappears keeps playing what it has and states the problem once at the end.
  - 5. The scene is never silently replaced with another scene or with the fallback.
  - 6. The record of a session that hit this states the scene was incomplete, without guessing why.
  - 7. A test asserts an incomplete scene cannot start a session.
- **Data:** pack file check result.
- **API and events:** none.
- **UI:** an incomplete marker with a count.
- **Repo placement:** pack loader, scene catalog.
- **Dependencies:** AMB-4600.
- **Acceptance:**
  - [ ] Checked at load, before the session.
  - [ ] Marker names the missing count.
  - [ ] Refusal with two actions.
  - [ ] Never silently substituted.
- **Test plan:** unit (file list check), integration (remove a file and start).
- **Sources:** our design.
- **Baseline:** `[ ]` no file check.
- **Arabic and RTL:** The marker is translated; counts use locale digits.

### AMB-5101 A file that is present but wrong

- **Parent / sub-features:** child of AMB-5100, children AMB-5101.1 (check), AMB-5101.2 (action), AMB-5101.3 (limits)
- **What it does:** Catches a damaged file, which looks present and fails only when it plays.
- **Rules and edge cases:**
  - 1. Each pack file's size is checked at load, and a mismatch marks the file as damaged.
  - 2. A damaged file is never played, since a truncated audio file can produce a loud artefact.
  - 3. The scene behaves as incomplete (AMB-5100) with the damaged file named in the details.
  - 4. Reinstalling the pack replaces damaged files, and the reinstall states how many files it replaced.
  - 5. A damaged file is reported to the marketplace as a defect, once, with no user action needed.
  - 6. No copy blames the device or the user's storage.
  - 7. A test asserts a damaged file is not played and the scene is incomplete.
- **Data:** file size check results.
- **API and events:** defect report.
- **UI:** a damaged file line in the pack details.
- **Repo placement:** pack loader, audio engine.
- **Dependencies:** AMB-5100.
- **Acceptance:**
  - [ ] Size checked at load.
  - [ ] Damaged files never played.
  - [ ] Reinstall states what it replaced.
  - [ ] Defect reported once.
- **Test plan:** unit (size mismatch), integration (truncate a file).
- **Sources:** our design.
- **Baseline:** `[ ]` no damaged file check.
- **Arabic and RTL:** The line is translated.

### AMB-5102 A pack that fails to load at all

- **Parent / sub-features:** child of AMB-5100, children AMB-5102.1 (failure), AMB-5102.2 (isolation), AMB-5102.3 (limits)
- **What it does:** Keeps one broken pack from taking down the scene list or the app.
- **Rules and edge cases:**
  - 1. A pack that fails to load is marked as failed in the list and does not stop the rest from loading.
  - 2. The failure is contained: the list shows the remaining scenes, and one line names the failed pack.
  - 3. A failed pack cannot be started, paired or added to a mix, and its actions are absent rather than disabled.
  - 4. Removing a failed pack is always possible, and the removal needs no confirmation because nothing depends on it.
  - 5. A failed bundled pack falls back to the minimal scene, and the app states that the fallback is in use (AMB-3703 rule 3).
  - 6. The app never retries a failed pack in a loop, and a retry happens only on the next app start or on reinstall.
  - 7. A test asserts the list loads with one failed pack present.
- **Data:** pack load state.
- **API and events:** none.
- **UI:** a failed marker and one line.
- **Repo placement:** pack loader, scene catalog.
- **Dependencies:** AMB-5100.
- **Acceptance:**
  - [ ] One failure does not block the list.
  - [ ] No actions on a failed pack.
  - [ ] Removal needs no confirmation.
  - [ ] No retry loop.
- **Test plan:** integration (corrupt a pack), unit (isolation).
- **Sources:** our design.
- **Baseline:** `[ ]` no isolation.
- **Arabic and RTL:** The line is translated.

### AMB-5103 Telling the user what happened

- **Parent / sub-features:** child of AMB-5100, children AMB-5103.1 (copy), AMB-5103.2 (actions), AMB-5103.3 (limits)
- **What it does:** Writes the problem in words a user can act on, without jargon about files or manifests.
- **Rules and edge cases:**
  - 1. The message says what the user sees, such as this scene is incomplete, and then what to do.
  - 2. It never uses the words manifest, checksum, corruption or invalid.
  - 3. It offers at most two actions: reinstall the pack, or choose another scene.
  - 4. It never asks the user to clear app data or reinstall the app.
  - 5. It states that the user's own session records and notes are unaffected, since that is the first worry.
  - 6. The message is one sentence plus the actions, and never an error code.
  - 7. A test asserts the message contains no jargon word from the list.
- **Data:** message text.
- **API and events:** none.
- **UI:** a message with two actions.
- **Repo placement:** strings.
- **Dependencies:** AMB-5100.
- **Acceptance:**
  - [ ] What the user sees, then what to do.
  - [ ] No jargon.
  - [ ] Two actions at most.
  - [ ] Records and notes unaffected, stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no user facing message.
- **Arabic and RTL:** The message is written in Arabic, not translated word for word.

### AMB-5104 A damaged pack and the user's data

- **Parent / sub-features:** child of AMB-5100, children AMB-5104.1 (records), AMB-5104.2 (cleanup), AMB-5104.3 (limits)
- **What it does:** Keeps a damaged pack from touching the user's session records, notes or settings.
- **Rules and edge cases:**
  - 1. Reinstalling a damaged pack never deletes session records, notes or pairings (AMB-4201 handles a pairing whose scene is missing).
  - 2. Removing a damaged pack removes its files and its mix layers, and the dependents list is shown first (MKT-4203).
  - 3. A damaged pack's local trims and previews are kept if the pack is reinstalled at the same version (AMB-4403).
  - 4. A session record that used a damaged pack keeps the scene name and version it recorded.
  - 5. No cleanup deletes a file the app did not write, including a user's own imported audio (AMB-1904).
  - 6. Storage figures update after a removal and never count a removed pack (AMB-3700).
  - 7. A test asserts records, notes and trims survive a reinstall.
- **Data:** cleanup operations.
- **API and events:** none.
- **UI:** the standard removal dependents list.
- **Repo placement:** pack loader, storage view.
- **Dependencies:** AMB-5102, MKT-4203.
- **Acceptance:**
  - [ ] Records, notes and pairings survive.
  - [ ] Dependents shown before removal.
  - [ ] Trims kept on same version reinstall.
  - [ ] Never deletes user imported audio.
- **Test plan:** integration (reinstall and remove), unit (cleanup scope).
- **Sources:** our design.
- **Baseline:** `[ ]` no cleanup rules.
- **Arabic and RTL:** Not applicable beyond counts.

### AMB-5105 What this handling does not promise

- **Parent / sub-features:** child of AMB-5100, children AMB-5105.1 (no repair), AMB-5105.2 (wording), AMB-5105.3 (limits)
- **What it does:** Keeps the app from claiming it can repair a pack, since only a reinstall does that.
- **Rules and edge cases:**
  - 1. No copy says the app repairs, fixes or recovers a pack's files.
  - 2. The help text says a reinstall is the only way to restore a pack's files, in one sentence.
  - 3. No copy promises that a reinstall will succeed, since the marketplace copy may itself be gone (AMB-3803).
  - 4. No copy says files cannot be damaged, and no copy blames the user's device.
  - 5. No copy offers a repair tool or a diagnostic the user runs.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string uses the words repair or recover about pack files.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in the pack details help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5100.
- **Acceptance:**
  - [ ] No repair claim.
  - [ ] Reinstall named as the only route.
  - [ ] No success promise.
  - [ ] No blame on the device.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
