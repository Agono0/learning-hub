# 08.223 Ambient focus: a scene the user shares with a household

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene shared by a link is AMB-16700, two people in one room is AMB-17900, and a scene's layers live in `packages/core/src/focus-soundscape.ts`.

### AMB-22300 A scene the user shares with a household

- **Parent / sub-features:** child of AMB-16700, children AMB-22300.1 (the share), AMB-22300.2 (the user), AMB-22300.3 (limits)
- **What it does:** Lets a user give a scene to the people they live with, and never gives them anything else of the user's.
- **Rules and edge cases:**
  - 1. A shared scene reaches the people the user picked and the app never reaches anyone else, on the rule in AMB-16700.
  - 2. The app never shares the user's own session record with the scene.
  - 3. The app never shares the user's own volume settings, on the rule in AMB-21203.
  - 4. A person who receives the scene can play it and the app never shows them the user's other scenes.
  - 5. The app never counts the share as a publish and never puts the scene in front of strangers.
  - 6. The app never shares a scene the user recorded over, on the rule in AMB-22400.
  - 7. The user can stop sharing and the app never keeps the scene on the others' devices, on the rule in AMB-22302.
- **Data:** the scene's own share list.
- **API and events:** none.
- **UI:** the scene; states: shared, not shared.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene; `packages/db/src/repos/focus-extras.ts` for the share.
- **Dependencies:** AMB-16700.
- **Acceptance:**
  - [ ] Only chosen people.
  - [ ] No record shared.
  - [ ] No volume shared.
  - [ ] Other scenes hidden.
  - [ ] Sharing can stop.
- **Test plan:** unit (share list), manual script (share a scene and open it as the other person).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds a scene's share at commit 37105ab and no rule covers a household.
- **Arabic and RTL:** The scene's own name keeps its direction for every person.

### AMB-22301 A scene a household member changes

- **Parent / sub-features:** child of AMB-22300, children AMB-22301.1 (the change), AMB-22301.2 (the user), AMB-22301.3 (limits)
- **What it does:** Keeps one person's changes to a shared scene to themselves, and never lets them change what the user hears.
- **Rules and edge cases:**
  - 1. A person who changes a shared scene hears their own change and the app never applies it to the user's copy, on the rule in AMB-22300.
  - 2. The app never tells the user that a shared scene was changed.
  - 3. A person who mutes a layer mutes it for themselves, on the rule in AMB-20600.
  - 4. The app never counts a change to a shared scene as a new scene.
  - 5. A person who deletes their copy leaves the user's own copy as it was, on the rule in AMB-19903.
  - 6. The app never shows the user a list of who changed what.
  - 7. The user's own changes reach the others only when the user shares them again, on the rule in AMB-22300.
- **Data:** the scene's own share list and each person's copy.
- **API and events:** none.
- **UI:** the scene; states: changed by another person.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene; `packages/db/src/repos/focus-extras.ts` for the share.
- **Dependencies:** AMB-22300.
- **Acceptance:**
  - [ ] Change stays with them.
  - [ ] Nothing told.
  - [ ] Mutes stay local.
  - [ ] Not a new scene.
  - [ ] Copies independent.
- **Test plan:** unit (per person copy), manual script (change a shared scene as the other person).
- **Sources:** our design.
- **Baseline:** no rule covers a household member changing a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22302 A household member who leaves

- **Parent / sub-features:** child of AMB-22300, children AMB-22302.1 (the leaving), AMB-22302.2 (the user), AMB-22302.3 (limits)
- **What it does:** Takes a shared scene off a person's devices when they leave, and never touches the user's own copy.
- **Rules and edge cases:**
  - 1. A person the user stops sharing with loses the scene and the app never leaves it on their devices, on the rule in AMB-22300.
  - 2. The app never removes the user's own copy, on the rule in AMB-22301.
  - 3. A person who leaves keeps the scenes they made themselves.
  - 4. The app never tells the user that the person opened the scene before leaving.
  - 5. The app never counts the change as a withdrawal of the scene, on the rule in AMB-19903.
  - 6. A session the person was running with the scene ends at its own time, on the rule in AMB-19700.
  - 7. The app never shows the person a line about the share ending.
- **Data:** the scene's own share list.
- **API and events:** none.
- **UI:** the scene; states: share ended.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene; `packages/db/src/repos/focus-extras.ts` for the share.
- **Dependencies:** AMB-22300.
- **Acceptance:**
  - [ ] Scene removed for them.
  - [ ] User's copy kept.
  - [ ] Their own scenes kept.
  - [ ] Nothing told.
  - [ ] Session ends on time.
- **Test plan:** unit (share ended), manual script (stop sharing and open the scene as the other person).
- **Sources:** our design.
- **Baseline:** no rule covers a household member who leaves a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22303 A scene two household members play at once

- **Parent / sub-features:** child of AMB-22300, children AMB-22303.1 (the pair), AMB-22303.2 (the user), AMB-22303.3 (limits)
- **What it does:** Lets two people play the same shared scene in one room, and never lets the app join their two sessions.
- **Rules and edge cases:**
  - 1. Two people playing one shared scene have two sessions and the app never counts them as one, on the rule in AMB-17900.
  - 2. The app never keeps the two devices in step with each other.
  - 3. The app never shows one person the other's session record.
  - 4. A chime on one device is heard by both and the app never plays it twice, on the rule in AMB-17901.
  - 5. The app never lowers one device's volume because the other is playing.
  - 6. The app never changes the scene's own settings for either person through the other, on the rule in AMB-22301.
  - 7. The app never stops one session when the other ends.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: two people, one room.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the sessions; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-22300.
- **Acceptance:**
  - [ ] Two sessions.
  - [ ] Nothing kept in step.
  - [ ] Records private.
  - [ ] One chime heard.
  - [ ] Neither session stopped.
- **Test plan:** unit (two sessions), manual script (play a shared scene on two devices in one room).
- **Sources:** our design.
- **Baseline:** no rule covers two people playing one shared scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22304 What a household never changes

- **Parent / sub-features:** child of AMB-22300, children AMB-22304.1 (the limits), AMB-22304.2 (the user), AMB-22304.3 (limits)
- **What it does:** Keeps a household a few people who share scenes, and never a change to the app's own rules or the user's own record.
- **Rules and edge cases:**
  - 1. A household never changes the app's own limits on scenes, on the rule in AMB-21101.
  - 2. A household never changes the user's own session record, on the rule in AMB-19704.
  - 3. A household never changes the user's own volume or chime, on the rule in AMB-21203.
  - 4. A household never changes a scene the user did not share, on the rule in AMB-22300.
  - 5. A household never changes what a person's own account holds, on the rule in AMB-11304.
  - 6. A household never changes the order of the user's own scene list, on the rule in AMB-13300.
  - 7. A household never changes the app's own download of a scene, on the rule in AMB-20201.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: any household.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the share; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-22300.
- **Acceptance:**
  - [ ] Limits unchanged.
  - [ ] Record untouched.
  - [ ] Volume and chime unchanged.
  - [ ] Unshared scenes untouched.
  - [ ] Order unchanged.
- **Test plan:** unit (no stored change), manual script (share a scene and read the user's own settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a household never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
