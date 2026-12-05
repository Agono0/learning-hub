# 08.231 Ambient focus: a scene the app suggests from the user's own habit

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene linked to a habit is AMB-13400, a scene is AMB-10600, and the scene's own record is described in `packages/core/src/focus-soundscape.ts`.

### AMB-23100 A scene the app suggests from the user's own habit

- **Parent / sub-features:** child of AMB-13400, children AMB-23100.1 (the suggestion), AMB-23100.2 (the user), AMB-23100.3 (limits)
- **What it does:** Offers a user the scene they usually play at this hour, and never starts it for them.
- **Rules and edge cases:**
  - 1. A suggestion names one scene the user played before at this hour and the app never starts it on its own, on the rule in AMB-13400.
  - 2. The app never suggests a scene the user never played.
  - 3. A user who takes the suggestion hears that scene from its beginning, on the rule in AMB-10600.
  - 4. The app never shows a suggestion while a scene is playing.
  - 5. A suggestion the user ignores goes away on its own and the app never keeps it in place.
  - 6. The app never suggests more than one scene at a time.
  - 7. A user with no habit at this hour sees no suggestion, on the rule in AMB-23103.
- **Data:** the user's own listening history.
- **API and events:** none.
- **UI:** the app; states: suggestion shown.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene; the user's own history in `packages/db/src/repos/audio.ts`.
- **Dependencies:** AMB-13400.
- **Acceptance:**
  - [ ] One scene named.
  - [ ] Never started.
  - [ ] Plays from its start.
  - [ ] Nothing while playing.
  - [ ] None without a habit.
- **Test plan:** unit (suggestion from history), manual script (play a scene at the same hour for a week).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene at commit 37105ab and no rule covers a suggestion.
- **Arabic and RTL:** The suggestion follows the app's own direction.

### AMB-23101 A suggestion the user turns down

- **Parent / sub-features:** child of AMB-23100, children AMB-23101.1 (the refusal), AMB-23101.2 (the user), AMB-23101.3 (limits)
- **What it does:** Stops a suggestion the user turned down from coming back, and never punishes them for saying no.
- **Rules and edge cases:**
  - 1. A suggestion the user turns down does not come back for that scene at that hour, on the rule in AMB-23100.
  - 2. The app never changes the user's own saved scenes because they turned one down.
  - 3. The app never asks the user why they turned it down.
  - 4. A user who turns down three suggestions at an hour sees none there again until they play a scene there themselves, on the rule in AMB-23100.
  - 5. The app never counts a refusal as a change to the scene's own history, on the rule in AMB-11100.
  - 6. A user who plays the same scene at that hour again sees the suggestion again.
  - 7. The app never tells the user their refusal was kept.
- **Data:** the user's own refusals.
- **API and events:** none.
- **UI:** the app; states: suggestion turned down.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own history.
- **Dependencies:** AMB-23100.
- **Acceptance:**
  - [ ] No repeat at that hour.
  - [ ] Scenes untouched.
  - [ ] No question asked.
  - [ ] Back after a play.
  - [ ] Nothing said.
- **Test plan:** unit (refusal stored), manual script (turn a suggestion down and open the app at the same hour next day).
- **Sources:** our design.
- **Baseline:** no rule covers a suggestion turned down at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23102 A suggestion at a time the user is not free

- **Parent / sub-features:** child of AMB-23100, children AMB-23102.1 (the time), AMB-23102.2 (the user), AMB-23102.3 (limits)
- **What it does:** Keeps a suggestion from landing while the user is in a call or a meeting, and never holds it until they are free without them asking.
- **Rules and edge cases:**
  - 1. The app never shows a suggestion while the user is in a call, on the rule in AMB-11403.
  - 2. The app never shows a suggestion while the phone's own screen shows a meeting, on the rule in AMB-12100.
  - 3. A suggestion the app held goes away and the app never shows it later on its own.
  - 4. The app never plays a sound to announce a suggestion, on the rule in AMB-11103.
  - 5. A user who opens the app after a call sees the suggestion if they open it themselves, on the rule in AMB-23100.
  - 6. The app never counts a held suggestion as shown.
  - 7. A suggestion never appears on the lock screen, on the rule in AMB-19503.
- **Data:** the user's own history and the phone's own state.
- **API and events:** none.
- **UI:** the app; states: suggestion held.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-23100.
- **Acceptance:**
  - [ ] Nothing in a call.
  - [ ] Nothing in a meeting.
  - [ ] Not shown later on its own.
  - [ ] No sound.
  - [ ] Not on the lock screen.
- **Test plan:** unit (hold path), manual script (open the app during a call).
- **Sources:** our design.
- **Baseline:** no rule covers a suggestion at a time the user is not free at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23103 A suggestion the user's own history cannot support

- **Parent / sub-features:** child of AMB-23100, children AMB-23103.1 (the history), AMB-23103.2 (the user), AMB-23103.3 (limits)
- **What it does:** Keeps the app from guessing a scene for a user whose own history says nothing, and never fills the gap with another user's habit.
- **Rules and edge cases:**
  - 1. A user with no history at an hour sees no suggestion, on the rule in AMB-23100.
  - 2. The app never suggests a scene from another user's own history, on the rule in AMB-13502.
  - 3. The app never suggests a scene a user played once, on the rule in AMB-23100.
  - 4. A user who plays scenes at different hours every day sees no suggestion, on the rule in AMB-23100.
  - 5. The app never asks the user to say what they like so it can suggest, on the rule in AMB-23100.
  - 6. The app never suggests a scene the user deleted, on the rule in AMB-20800.
  - 7. A user whose own history is empty sees the scene list as it is with no suggestion on it.
- **Data:** the user's own listening history.
- **API and events:** none.
- **UI:** the app; states: no suggestion.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's own history.
- **Dependencies:** AMB-23100.
- **Acceptance:**
  - [ ] None without history.
  - [ ] Nothing borrowed.
  - [ ] Nothing from one play.
  - [ ] Nothing asked.
  - [ ] Deleted scenes never suggested.
- **Test plan:** unit (no suggestion without history), manual script (open the app as a new user).
- **Sources:** our design.
- **Baseline:** no rule covers a suggestion the history cannot support at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23104 What a suggestion never changes

- **Parent / sub-features:** child of AMB-23100, children AMB-23104.1 (the limits), AMB-23104.2 (the user), AMB-23104.3 (limits)
- **What it does:** Keeps a suggestion an offer the user can ignore, and never a change to the scene, the history, or anyone else.
- **Rules and edge cases:**
  - 1. A suggestion never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A suggestion never changes the user's own saved scenes.
  - 3. A suggestion never appears in the user's own listening history as a scene played, on the rule in AMB-11100.
  - 4. A suggestion never changes the user's own timer, on the rule in AMB-19700.
  - 5. A suggestion never reaches another user, on the rule in AMB-13502.
  - 6. A suggestion never changes the scene list's own order, on the rule in AMB-13300.
  - 7. A suggestion never changes what the app does when the user opens it without a history, on the rule in AMB-23103.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any suggestion.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-23100.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] Not in history.
  - [ ] Timer untouched.
  - [ ] List order unchanged.
- **Test plan:** unit (no stored change), manual script (take a suggestion and read the history).
- **Sources:** our design.
- **Baseline:** no rule covers what a suggestion never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
