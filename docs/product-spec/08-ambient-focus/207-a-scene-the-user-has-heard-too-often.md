# 08.207 Ambient focus: a scene the user has heard too often

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts`, the scene list's order is AMB-13300, and choosing a scene for a task type is AMB-4200.

### AMB-20700 A scene the user has heard too often

- **Parent / sub-features:** child of AMB-13300, children AMB-20700.1 (the scene), AMB-20700.2 (the user), AMB-20700.3 (limits)
- **What it does:** Lets a user put a scene aside for a while, and never hides it or changes it because it was used a lot.
- **Rules and edge cases:**
  - 1. The user puts a scene aside and the app keeps it in the library, out of the way of the others.
  - 2. The app never deletes a scene because it was played many times.
  - 3. The app never changes a scene's own sounds to make it feel new.
  - 4. The app never counts how many times a scene was played and never shows that number to the user, on the rule in AMB-4200.
  - 5. The app never says a scene is worn out or suggests a rest from it.
  - 6. A scene put aside can be brought back in one step and the app puts it back in its own place.
  - 7. Putting a scene aside changes nothing about the sessions that used it, on the rule in AMB-20703.
- **Data:** the user's own setting for the scene.
- **API and events:** none.
- **UI:** the scene list; states: in the library, put aside.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-13300.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Nothing deleted.
  - [ ] Sounds unchanged.
  - [ ] No play count.
  - [ ] Nothing said.
- **Test plan:** unit (setting kept), manual script (put a scene aside and bring it back).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scenes at commit 37105ab and no rule covers putting one aside.
- **Arabic and RTL:** Direction independent.

### AMB-20701 A scene the user rotates with another

- **Parent / sub-features:** child of AMB-20700, children AMB-20701.1 (the rotation), AMB-20701.2 (the user), AMB-20701.3 (limits)
- **What it does:** Lets a user name a second scene to take over when they have used the first for a while, and never switches scenes without them.
- **Rules and edge cases:**
  - 1. The user names a second scene and the app never switches to it on its own, on the rule in AMB-8700.
  - 2. The app says once where the second scene is set and never asks again.
  - 3. The app never counts how long a scene has been used to decide a switch, on the rule in AMB-20700.
  - 4. The app never changes the first scene's own sounds when the second is set.
  - 5. A scene the user puts aside is never chosen as the second scene.
  - 6. The app never sends a reminder to switch scenes.
  - 7. The second scene's own sessions record their own time and the app never merges the two, on the rule in AMB-20703.
- **Data:** the user's own choice of a second scene.
- **API and events:** none.
- **UI:** the scene's own settings; states: no second scene, one named.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-20700, AMB-8700.
- **Acceptance:**
  - [ ] Never switches alone.
  - [ ] Said once.
  - [ ] Nothing counted.
  - [ ] First scene unchanged.
  - [ ] Records apart.
- **Test plan:** unit (second scene stored), manual script (name a second scene and run a session).
- **Sources:** our design.
- **Baseline:** no rule covers a second scene for rotation at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20702 A scene the user stops using

- **Parent / sub-features:** child of AMB-20700, children AMB-20702.1 (the stop), AMB-20702.2 (the user), AMB-20702.3 (limits)
- **What it does:** Keeps a scene's sessions in the record when the user stops using it, and never deletes the scene on its own.
- **Rules and edge cases:**
  - 1. A scene the user stops using stays in the library and the app never removes it.
  - 2. The sessions that used it keep their own scene's name in the record and the app never rewrites them, on the rule in AMB-20703.
  - 3. The app never marks a scene as unused and never says it has not been played.
  - 4. A scene the user deletes takes its own sessions out of nothing and the app keeps the sessions' own time, on the rule in AMB-5800.
  - 5. The app never suggests deleting a scene the user has not used.
  - 6. A scene put aside and then stopped is still in the library, on the rule in AMB-20700.
  - 7. The app never keeps a play count for a scene the user stopped using, on the rule in AMB-20700.
- **Data:** the scene and its own sessions.
- **API and events:** none.
- **UI:** the scene list; states: in use, stopped.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes; db repo `packages/db/src/repos/focus-extras.ts` for the sessions.
- **Dependencies:** AMB-20700.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Records unchanged.
  - [ ] Nothing marked.
  - [ ] Nothing suggested.
  - [ ] Sessions' time kept.
- **Test plan:** unit (scene kept after no use), manual script (stop using a scene and read an old session's record).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user stops using at commit 37105ab; the scenes are in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20703 The record of a session with a scene the user has used a lot

- **Parent / sub-features:** child of AMB-20700, children AMB-20703.1 (the record), AMB-20703.2 (the user), AMB-20703.3 (limits)
- **What it does:** Writes a session's record with the scene it used and the time the user focused, and never with how often that scene was used before.
- **Rules and edge cases:**
  - 1. The record names the scene the session used and the app never leaves it out.
  - 2. The app never stores a play count for the scene in the record, on the rule in AMB-20700.
  - 3. The app never marks a session as the tenth of its kind.
  - 4. A session whose scene was deleted keeps the scene's own name in its record, on the rule in AMB-20702.
  - 5. The app never shows the scene's name in the day's totals, on the rule in AMB-19802.
  - 6. An exported record carries the scene's name and the app never carries a count.
  - 7. A scene the user renamed shows its name as it was at the time of the session and the app never rewrites old records, on the rule in AMB-19601.
- **Data:** the session's own scene and time.
- **API and events:** none.
- **UI:** the record view; states: one session.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-20700.
- **Acceptance:**
  - [ ] Scene named.
  - [ ] No count.
  - [ ] Nothing marked.
  - [ ] Deleted scene's name kept.
  - [ ] Old records kept.
- **Test plan:** unit (record fields), manual script (read a record of a session with a long-used scene).
- **Sources:** our design.
- **Baseline:** `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers how often a scene was used.
- **Arabic and RTL:** The scene's name keeps its own direction in the record.

### AMB-20704 A scene the user builds from one they already have

- **Parent / sub-features:** child of AMB-20700, children AMB-20704.1 (the copy), AMB-20704.2 (the user), AMB-20704.3 (limits)
- **What it does:** Lets a user copy a scene and change the copy, and keeps the two from changing each other.
- **Rules and edge cases:**
  - 1. The copy holds the same layers and volumes as the scene it came from and the app never links the two.
  - 2. A change to the copy leaves the original as it was, and a change to the original leaves the copy as it was.
  - 3. The app never adds a word to the copy's name and the user names it themselves, on the rule in AMB-19601.
  - 4. The copy plays the same as the original until the user changes it.
  - 5. The app never counts the copy as a new download and never downloads its sounds again, on the rule in AMB-20201.
  - 6. Deleting the original leaves the copy working, and the app never takes it out with the original, on the rule in AMB-5800.
  - 7. The app never puts the copy beside the original in the list on its own, on the rule in AMB-13300.
- **Data:** each scene's own layers and volumes.
- **API and events:** none.
- **UI:** the scene list; states: original, copy.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-20700.
- **Acceptance:**
  - [ ] Copy independent.
  - [ ] Changes stay apart.
  - [ ] Name given by the user.
  - [ ] No second download.
  - [ ] Copy survives the original.
- **Test plan:** unit (copy independence), manual script (copy a scene, change it, play both).
- **Sources:** our design.
- **Baseline:** no rule covers copying a scene at commit 37105ab; scenes are in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.
