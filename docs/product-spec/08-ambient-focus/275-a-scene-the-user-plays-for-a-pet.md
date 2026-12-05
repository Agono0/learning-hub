# 08.275 Ambient focus: a scene the user plays for a pet

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Volume limits and hearing comfort are AMB-2400, a scene heard through the home's own speakers is AMB-25300, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-27500 A scene the user plays for a pet

- **Parent / sub-features:** child of AMB-25300, children AMB-27500.1 (the pet), AMB-27500.2 (the user), AMB-27500.3 (limits)
- **What it does:** Lets a user play a scene for a pet in a room while their own session runs elsewhere, and never counts it as the user's own listening.
- **Rules and edge cases:**
  - 1. A scene played for a pet runs in the room it was started in, on the rule in AMB-25300.
  - 2. The app never counts a pet's own scene as the user's listening, on the rule in AMB-27504.
  - 3. A user who starts a scene for a pet sees it marked as one in their own list, on the rule in AMB-27500.
  - 4. The app never starts a scene for a pet on its own, on the rule in AMB-27504.
  - 5. A user who runs their own session elsewhere sees both sessions in the app, on the rule in AMB-27500.
  - 6. The app never raises the volume past the user's own limit for a pet's scene, on the rule in AMB-2400.
  - 7. A user who ends the pet's own scene sees their own session keep running, on the rule in AMB-27502.
- **Data:** the session's own output and its mark.
- **API and events:** none.
- **UI:** the session; states: played for a pet.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] Room kept.
  - [ ] Not counted as listening.
  - [ ] Marked in the list.
  - [ ] Nothing started alone.
  - [ ] Volume limit kept.
- **Test plan:** unit (pet path), manual script (start a scene for a pet and a session of the user's own).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own layers at commit 37105ab and no rule covers playing one for a pet.
- **Arabic and RTL:** Direction independent.

### AMB-27501 A pet's own scene that runs all day

- **Parent / sub-features:** child of AMB-27500, children AMB-27501.1 (the long run), AMB-27501.2 (the user), AMB-27501.3 (limits)
- **What it does:** Keeps a scene for a pet running past the user's own session lengths, and never counts the hours as a session of theirs.
- **Rules and edge cases:**
  - 1. A pet's own scene runs past any session length the user has, on the rule in AMB-27500.
  - 2. The app never ends a pet's own scene at the user's own session length, on the rule in AMB-27504.
  - 3. A user who comes back after hours sees the scene still playing and its own mark, on the rule in AMB-27501.
  - 4. The app never counts the hours in the user's own record, on the rule in AMB-15603.
  - 5. A user who ends it after hours sees the app's own storage unchanged, on the rule in AMB-27501.
  - 6. The app never plays a chime for a pet's own scene, on the rule in AMB-27504.
  - 7. A user whose phone battery runs low sees the low battery behaviour take over, on the rule in AMB-27501.
- **Data:** the session's own output and its mark.
- **API and events:** none.
- **UI:** the session; states: running all day.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-27500.
- **Acceptance:**
  - [ ] Runs past a session length.
  - [ ] Not ended by a timer.
  - [ ] Mark kept.
  - [ ] Not in the record.
  - [ ] No chime.
- **Test plan:** unit (long run path), manual script (start a pet's scene and come back the next day).
- **Sources:** our design.
- **Baseline:** no rule covers a pet's own scene that runs all day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27502 A pet's own scene and the user's own session

- **Parent / sub-features:** child of AMB-27500, children AMB-27502.1 (the two), AMB-27502.2 (the user), AMB-27502.3 (limits)
- **What it does:** Keeps a pet's own scene and the user's own session separate when both run, and never mixes their ends.
- **Rules and edge cases:**
  - 1. A pet's own scene and the user's own session run as two sessions, on the rule in AMB-27500.
  - 2. The app never ends one because the other ended, on the rule in AMB-27504.
  - 3. A user who ends their own session hears the pet's own scene continue, on the rule in AMB-27502.
  - 4. The app never counts both in one figure in the user's own record, on the rule in AMB-15603.
  - 5. A user who ends the pet's own scene sees their own session keep its own timer, on the rule in AMB-27500.
  - 6. The app never moves the pet's own scene to the phone's own speaker when the user starts theirs, on the rule in AMB-27504.
  - 7. A user who ends both sees two ends in their own list, on the rule in AMB-27502.
- **Data:** both sessions' own state.
- **API and events:** none.
- **UI:** the session; states: two running sessions.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-27500.
- **Acceptance:**
  - [ ] Two separate sessions.
  - [ ] Nothing ended together.
  - [ ] Pet's scene continues.
  - [ ] One figure for the user only.
  - [ ] Two ends listed.
- **Test plan:** unit (two session path), manual script (run a pet's scene and the user's own session at once).
- **Sources:** our design.
- **Baseline:** no rule covers a pet's own scene and the user's own session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27503 A guest in the room with a pet's own scene

- **Parent / sub-features:** child of AMB-27500, children AMB-27503.1 (the guest), AMB-27503.2 (the user), AMB-27503.3 (limits)
- **What it does:** Lets someone in the room end or change a pet's own scene without the user's phone, and never lets them reach the user's own session.
- **Rules and edge cases:**
  - 1. Someone in the room can end a pet's own scene from the room's own control, on the rule in AMB-25301.
  - 2. The app never lets them end the user's own session, on the rule in AMB-27504.
  - 3. A user who comes back sees who ended the pet's own scene, on the rule in AMB-27503.
  - 4. The app never changes the user's own record through a guest's end, on the rule in AMB-15603.
  - 5. Someone in the room who raises the volume stays under the user's own limit, on the rule in AMB-2400.
  - 6. The app never tells the guest anything about the user's own session, on the rule in AMB-27504.
  - 7. A user who turns the room's own control off keeps the pet's own scene running, on the rule in AMB-27500.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: ended by someone in the room.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-27500.
- **Acceptance:**
  - [ ] Room control works.
  - [ ] User's session untouched.
  - [ ] Who ended it shown.
  - [ ] Limit kept.
  - [ ] Nothing told about the user.
- **Test plan:** unit (guest path), manual script (end a pet's scene from the room's control).
- **Sources:** our design.
- **Baseline:** no rule covers a guest in the room with a pet's own scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27504 What a pet's own scene never changes

- **Parent / sub-features:** child of AMB-27500, children AMB-27504.1 (the limits), AMB-27504.2 (the user), AMB-27504.3 (limits)
- **What it does:** Keeps a scene for a pet a session the user started, and never a change to their own record, their own default, or the scene itself.
- **Rules and edge cases:**
  - 1. A pet's own scene never changes the scene's own layers, on the rule in AMB-200.
  - 2. A pet's own scene never changes the user's own record of listening, on the rule in AMB-15603.
  - 3. A pet's own scene never changes the user's own default scene, on the rule in AMB-21000.
  - 4. A pet's own scene never changes the phone's own volume, on the rule in AMB-9600.
  - 5. A pet's own scene never changes another person's own session in the room, on the rule in AMB-22300.
  - 6. A pet's own scene never changes the app's own break setting, on the rule in AMB-8600.
  - 7. A pet's own scene never changes what the app stores about the user, on the rule in AMB-27504.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any pet's scene.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-27500.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Record kept.
  - [ ] Default kept.
  - [ ] Volume kept.
  - [ ] Break setting kept.
- **Test plan:** unit (no stored change beyond the session), manual script (run a pet's scene and read the user's own record).
- **Sources:** our design.
- **Baseline:** no rule covers what a pet's own scene never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
