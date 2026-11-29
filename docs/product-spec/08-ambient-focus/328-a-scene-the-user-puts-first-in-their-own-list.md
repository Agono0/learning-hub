# 08.328 Ambient focus: a scene the user puts first in their own list

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The sounds a user picks are AMB-17200, a scene built from the user's own recording is AMB-19900, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-32800 A scene the user puts first in their own list

- **Parent / sub-features:** child of AMB-17200, children AMB-32800.1 (the order), AMB-32800.2 (the user), AMB-32800.3 (limits)
- **What it does:** Lets a user put one of their own scenes first in their list, and never puts it first for anyone else.
- **Rules and edge cases:**
  - 1. A user puts one of their own scenes first in their list, on the rule in AMB-17200.
  - 2. The app never puts a scene first in another person's list, on the rule in AMB-32804.
  - 3. A user who puts it first sees it at the top of their own list, on the rule in AMB-32800.
  - 4. The app never changes a scene's own sound for its place in the list, on the rule in AMB-32800.
  - 5. A user who starts a session sees the first scene offered, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 6. The app never counts a first place as a new scene, on the rule in AMB-32804.
  - 7. A user who puts another first sees the first one back in its old place, on the rule in AMB-32802.
- **Data:** the user's own scene order.
- **API and events:** none.
- **UI:** the sounds screen; states: first.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own scenes.
- **Dependencies:** AMB-17200.
- **Acceptance:**
  - [ ] First in own list.
  - [ ] Nobody else's list changed.
  - [ ] Shown at the top.
  - [ ] Sound kept.
  - [ ] Second pick reorders.
- **Test plan:** unit (order path), manual script (put a scene first and start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the user's own scenes at commit 37105ab and no rule covers the first place in a list.
- **Arabic and RTL:** Direction independent.

### AMB-32801 A scene the user puts first and later deletes

- **Parent / sub-features:** child of AMB-32800, children AMB-32801.1 (the delete), AMB-32801.2 (the user), AMB-32801.3 (limits)
- **What it does:** Puts the next scene first when the first one is deleted, and never leaves the list with no scene at the top.
- **Rules and edge cases:**
  - 1. Deleting the first scene puts the next one first, on the rule in AMB-17200.
  - 2. The app never leaves the user's own list without a first scene, on the rule in AMB-32804.
  - 3. A user who deletes it sees the new first scene in plain words, on the rule in AMB-32801.
  - 4. The app never brings back a deleted scene to fill the place, on the rule in AMB-32801.
  - 5. A user who starts a session sees the new first scene offered, on the rule in AMB-32800.
  - 6. The app never counts a delete as a change to the app's own scenes, on the rule in AMB-32804.
  - 7. A user who deletes every scene sees the app's own first scene, on the rule in AMB-32801.
- **Data:** the user's own scene order.
- **API and events:** none.
- **UI:** the sounds screen; states: first deleted.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own scenes.
- **Dependencies:** AMB-32800.
- **Acceptance:**
  - [ ] Next one first.
  - [ ] Always a first.
  - [ ] Line shown.
  - [ ] Nothing brought back.
  - [ ] App scene last.
- **Test plan:** unit (delete path), manual script (delete the first scene twice).
- **Sources:** our design.
- **Baseline:** no rule covers deleting the scene the user put first at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32802 A scene the user puts first on one device

- **Parent / sub-features:** child of AMB-32800, children AMB-32802.1 (the device), AMB-32802.2 (the user), AMB-32802.3 (limits)
- **What it does:** Keeps the user's own first scene the same on every device they use, and never picks a different one per device.
- **Rules and edge cases:**
  - 1. A user's own first scene is the same on every device, on the rule in AMB-17200.
  - 2. The app never picks a different first scene for a device, on the rule in AMB-32804.
  - 3. A user who opens a second device sees the same scene first, on the rule in AMB-32802.
  - 4. The app never changes a scene's own sound for a device, on the rule in AMB-32802.
  - 5. A user who changes the first scene on one device sees it changed on the other, on the rule in AMB-32800.
  - 6. The app never counts a device's own list as a second list, on the rule in AMB-32804.
  - 7. A user who is offline on one device sees the scene they last picked, on the rule in AMB-32802.
- **Data:** the user's own scene order.
- **API and events:** none.
- **UI:** the sounds screen; states: same on two devices.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own scenes.
- **Dependencies:** AMB-32800.
- **Acceptance:**
  - [ ] Same everywhere.
  - [ ] Nothing per device.
  - [ ] Change carries over.
  - [ ] One list only.
  - [ ] Offline keeps the pick.
- **Test plan:** unit (device path), manual script (put a scene first and open a second device).
- **Sources:** our design.
- **Baseline:** no rule covers a first scene across two devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32803 A scene the user puts first that no longer plays

- **Parent / sub-features:** child of AMB-32800, children AMB-32803.1 (the failure), AMB-32803.2 (the user), AMB-32803.3 (limits)
- **What it does:** Says plainly when the user's first scene no longer plays, and never moves another scene into its place without asking.
- **Rules and edge cases:**
  - 1. A first scene that no longer plays says so in one plain line, on the rule in AMB-17200.
  - 2. The app never moves another scene into first place without asking, on the rule in AMB-32804.
  - 3. A user who sees the line can pick another first scene, on the rule in AMB-32803.
  - 4. The app never changes the broken scene's own file, on the rule in AMB-32803.
  - 5. A user who starts a session hears the app's own scene instead, on the rule in AMB-32800.
  - 6. The app never counts a broken scene as a deleted one, on the rule in AMB-32804.
  - 7. A user who fixes it sees it first again, on the rule in AMB-32803.
- **Data:** the user's own scene order.
- **API and events:** none.
- **UI:** the sounds screen; states: first scene broken.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own scenes.
- **Dependencies:** AMB-32800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing moved unasked.
  - [ ] Another pickable.
  - [ ] File kept.
  - [ ] Fix restores it.
- **Test plan:** unit (failure path), manual script (break the first scene's own file and start a session).
- **Sources:** our design.
- **Baseline:** no rule covers a first scene that no longer plays at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32804 What a first place never changes

- **Parent / sub-features:** child of AMB-32800, children AMB-32804.1 (the limits), AMB-32804.2 (the user), AMB-32804.3 (limits)
- **What it does:** Keeps a first place a choice about the user's own list, and never a change to a scene, their settings or anyone else's list.
- **Rules and edge cases:**
  - 1. A first place never changes a scene's own sound, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 2. A first place never changes another person's own list, on the rule in AMB-32804.
  - 3. A first place never changes the app's own scenes, on the rule in AMB-32804.
  - 4. A first place never changes the user's own session history, on the rule in AMB-32804.
  - 5. A first place never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. A first place never changes what the app stores about the user's own time, on the rule in AMB-32804.
  - 7. A first place never changes a scene the marketplace offers, on the rule in AMB-32804.
- **Data:** none.
- **API and events:** none.
- **UI:** the sounds screen; states: any first place.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own scenes.
- **Dependencies:** AMB-32800.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Others' lists kept.
  - [ ] App scenes kept.
  - [ ] History kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (reorder the list and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a first place never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
