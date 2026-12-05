# 08.162 Ambient focus: the scene the app starts with

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The length the next session starts with is AMB-14600 and the scene list's order is AMB-13300. Scenes are read through `packages/core/src/focus-soundscape.ts`.

### AMB-16200 The scene the app starts with

- **Parent / sub-features:** child of AMB-13300, children AMB-16200.1 (the choice), AMB-16200.2 (the start), AMB-16200.3 (limits)
- **What it does:** Starts a session with the scene the user chose as their own, without asking each time.
- **Rules and edge cases:**
  - 1. The app starts with the scene the user chose and the app never picks one for them.
  - 2. The app keeps the choice until the user changes it and the app never resets it on a new device, on the rule in AMB-11400.
  - 3. The app never starts a session on its own at the app's open.
  - 4. The app never starts a scene the user hid, on the rule in AMB-14100.
  - 5. A chosen scene that is missing at the start leaves the app on the scene list and the app never plays a substitute, on the rule in AMB-10700.
  - 6. The app never shows a line about a starting scene.
  - 7. The app keeps the user's length for the next session beside the scene and never overrides it, on the rule in AMB-14600.
- **Data:** focus_prefs.startSceneId per user, migration 040.
- **API and events:** PATCH `/api/focus/prefs` with `startSceneId`.
- **UI:** the scene list and the session screen; states: chosen, changed.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-13300, AMB-14600, AMB-14100.
- **Acceptance:**
  - [ ] Chosen scene used.
  - [ ] Choice kept.
  - [ ] No session started on its own.
  - [ ] Hidden scene not started.
  - [ ] Missing scene shows the list.
- **Test plan:** unit (start scene choice), manual script (choose a scene, close and reopen the app).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a starting scene.
- **Arabic and RTL:** Direction independent.

### AMB-16201 A starting scene the user deleted

- **Parent / sub-features:** child of AMB-16200, children AMB-16201.1 (the delete), AMB-16201.2 (the next start), AMB-16201.3 (limits)
- **What it does:** Keeps the app from starting on a scene that no longer exists.
- **Rules and edge cases:**
  - 1. A starting scene the user deleted leaves the app on the scene list at the next start and the app never plays another scene instead.
  - 2. The app never starts a session from a scene that was deleted.
  - 3. The app never picks the next scene in the list as a replacement.
  - 4. The app keeps the user's length and their habit links through the delete.
  - 5. The app never shows a line about a deleted starting scene.
  - 6. The app keeps the delete undone from restoring the choice on its own, on the rule in AMB-16000.
  - 7. The app never counts a start that did not happen.
- **Data:** focus_prefs.startSceneId cleared when its scene goes.
- **API and events:** the scene delete clears the choice.
- **UI:** the app's start; states: list shown, scene started.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16200, AMB-16000, AMB-10700.
- **Acceptance:**
  - [ ] List shown instead.
  - [ ] No other scene played.
  - [ ] Length kept.
  - [ ] No line shown.
  - [ ] No start counted.
- **Test plan:** unit (delete the starting scene), manual script (delete the starting scene and reopen the app).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a deleted starting scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16202 A starting scene on another device

- **Parent / sub-features:** child of AMB-16200, children AMB-16202.1 (the choice), AMB-16202.2 (the devices), AMB-16202.3 (limits)
- **What it does:** Keeps one starting scene across a user's devices without starting a session on a device they are not using.
- **Rules and edge cases:**
  - 1. A starting scene chosen on one device is used on the others at their next start and the app never keeps the old choice there.
  - 2. The app never starts a session on a device the user is not using.
  - 3. The app keeps each device's own volume for that scene, on the rule in AMB-8000.
  - 4. The app never asks the user to choose again on each device.
  - 5. The app never shows a line about another device's choice.
  - 6. A scene missing on one device leaves that device on its list and the app never stops the others, on the rule in AMB-10700.
  - 7. The app never syncs a session's state between devices, on the rule in AMB-7700.
- **Data:** focus_prefs per user.
- **API and events:** the choice reaches the other devices.
- **UI:** the app's start; states: chosen here, chosen elsewhere.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16200, AMB-5800, AMB-8000.
- **Acceptance:**
  - [ ] Choice used on other devices.
  - [ ] No session started remotely.
  - [ ] Own volume kept.
  - [ ] No line shown.
  - [ ] Missing scene handled per device.
- **Test plan:** unit (choice across devices), manual script (choose a scene on one device and open the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a starting scene across devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16203 The start when the chosen scene is still downloading

- **Parent / sub-features:** child of AMB-16200, children AMB-16203.1 (the download), AMB-16203.2 (the start), AMB-16203.3 (limits)
- **What it does:** Keeps the app from starting on a scene that is not ready yet.
- **Rules and edge cases:**
  - 1. A starting scene that is still downloading leaves the app on the scene list and the app never plays a partial scene.
  - 2. The app shows the scene as waiting and the app never shows it as broken, on the rule in AMB-8300.
  - 3. The app never starts a different scene while the chosen one downloads.
  - 4. The app keeps the user's length and volume for the scene while it waits.
  - 5. The app never shows a line about a download at the start.
  - 6. The app keeps the download going in the background and the app never asks the user to keep the screen on.
  - 7. A download that fails leaves the app on the list and the app says in one line that the scene is not ready.
- **Data:** pack download state.
- **API and events:** none.
- **UI:** the scene list; states: waiting, ready.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, pack loader (path unknown).
- **Dependencies:** AMB-16200, AMB-8300, AMB-10700.
- **Acceptance:**
  - [ ] List shown while waiting.
  - [ ] No partial scene played.
  - [ ] No other scene started.
  - [ ] One line when it fails.
  - [ ] Length kept.
- **Test plan:** unit (start while downloading), manual script (start the app while a scene downloads).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a start while a scene downloads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16204 What a starting scene never does

- **Parent / sub-features:** child of AMB-16200, children AMB-16204.1 (no auto start), AMB-16204.2 (no report), AMB-16204.3 (limits)
- **What it does:** Keeps a chosen scene from starting sessions by itself or telling anyone what the user starts with.
- **Rules and edge cases:**
  - 1. A chosen scene never starts a session without the user and the app never starts one at a set time.
  - 2. The app never starts a session when the app is opened in the background.
  - 3. The app never reports which scene a user starts with and never counts starts per scene.
  - 4. The app never tells another person what a user's starting scene is.
  - 5. The app never changes the starting scene for a user because another scene is used more.
  - 6. The app never shows a line suggesting a starting scene.
  - 7. The help states in one sentence that the chosen scene is offered at the start, not played.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16200, AMB-14400.
- **Acceptance:**
  - [ ] No session started on its own.
  - [ ] Nothing reported.
  - [ ] Nobody told.
  - [ ] Choice not changed for the user.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (choose a scene, open the app, check no session started).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a starting scene may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
