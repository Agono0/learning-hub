# 08.381 Ambient focus: a scene built from two recordings

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene built from a recording of the user's own room is AMB-34300, a scene whose layers the user orders is AMB-35300, and scenes live in `packages/core/src/focus-soundscape.ts`.

### AMB-38100 A scene built from two recordings

- **Parent / sub-features:** child of AMB-34300, children AMB-38100.1 (the pair), AMB-38100.2 (the user), AMB-38100.3 (limits)
- **What it does:** Puts two of the user's own recordings together into one scene, and never plays one of them alone by accident.
- **Rules and edge cases:**
  - 1. A user puts two of their own recordings together, on the rule in AMB-34300.
  - 2. The app never plays one of them alone by accident, on the rule in AMB-38104.
  - 3. A user who builds one sees both named, on the rule in AMB-38100.
  - 4. The app never changes either recording's own file, on the rule in AMB-38100.
  - 5. A user who listens hears both, on the rule in AMB-38102.
  - 6. The app never counts the pair as one recording, on the rule in AMB-38104.
  - 7. A user who takes one out hears the other alone, on the rule in AMB-38101.
- **Data:** the scene's own recordings.
- **API and events:** none.
- **UI:** the scene editor; states: two recordings.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Both play.
  - [ ] Nothing alone.
  - [ ] Both named.
  - [ ] Files kept.
  - [ ] Taking one out works.
- **Test plan:** unit (pair path), manual script (build a scene from two recordings).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers two recordings in one scene.
- **Arabic and RTL:** Direction independent.

### AMB-38101 Two recordings with different lengths

- **Parent / sub-features:** child of AMB-38100, children AMB-38101.1 (the lengths), AMB-38101.2 (the user), AMB-38101.3 (limits)
- **What it does:** Loops the shorter recording to match the longer, and never stops the scene when the shorter one ends.
- **Rules and edge cases:**
  - 1. A shorter recording loops to match the longer, on the rule in AMB-34300.
  - 2. The app never stops a scene when the shorter one ends, on the rule in AMB-38104.
  - 3. A user who builds it sees the loop named, on the rule in AMB-38101.
  - 4. The app never changes either recording's own file for the loop, on the rule in AMB-38101.
  - 5. A user who listens hears no gap, on the rule in AMB-38100.
  - 6. The app never counts the loop as a third recording, on the rule in AMB-38104.
  - 7. A user who turns the loop off hears the scene end with the shorter one, on the rule in AMB-38101.
- **Data:** the scene's own recordings.
- **API and events:** none.
- **UI:** the scene editor; states: shorter one loops.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38100.
- **Acceptance:**
  - [ ] Loop works.
  - [ ] Nothing stops early.
  - [ ] Loop named.
  - [ ] Files kept.
  - [ ] Turning it off works.
- **Test plan:** unit (length path), manual script (join a one minute and a ten minute recording).
- **Sources:** our design.
- **Baseline:** no rule covers two recordings of different lengths at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38102 Two recordings that do not sit well together

- **Parent / sub-features:** child of AMB-38100, children AMB-38102.1 (the clash), AMB-38102.2 (the user), AMB-38102.3 (limits)
- **What it does:** Says plainly when two recordings clash, and never leaves the user with a scene that sounds wrong.
- **Rules and edge cases:**
  - 1. Two recordings that clash say so plainly, on the rule in AMB-34300.
  - 2. The app never leaves a scene that sounds wrong without a word, on the rule in AMB-38104.
  - 3. A user who hears it sees which recording clashes, on the rule in AMB-38102.
  - 4. The app never changes either recording's own file for the line, on the rule in AMB-38102.
  - 5. A user who turns one down hears a scene that fits, on the rule in AMB-38100.
  - 6. The app never counts the clash as a fault in the user, on the rule in AMB-38104.
  - 7. A user who keeps both still hears them, on the rule in AMB-38102.
- **Data:** the scene's own recordings.
- **API and events:** none.
- **UI:** the scene editor; states: recordings clash.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing left wrong.
  - [ ] Recording named.
  - [ ] Files kept.
  - [ ] Turning one down works.
- **Test plan:** unit (clash path), manual script (join a quiet room and a loud street).
- **Sources:** our design.
- **Baseline:** no rule covers two recordings that clash at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-38103 A second recording the user adds later

- **Parent / sub-features:** child of AMB-38100, children AMB-38103.1 (the add), AMB-38103.2 (the user), AMB-38103.3 (limits)
- **What it does:** Adds a recording to a scene the user already saved, and never changes the scene others already play.
- **Rules and edge cases:**
  - 1. A user adds a recording to a saved scene, on the rule in AMB-34300.
  - 2. The app never changes a scene others already play, on the rule in AMB-38104.
  - 3. A user who adds one sees the scene named as their own, on the rule in AMB-38103.
  - 4. The app never changes the other recording's own place for the add, on the rule in AMB-38103.
  - 5. A user who listens hears the new recording, on the rule in AMB-38100.
  - 6. The app never counts the add as a new scene, on the rule in AMB-38104.
  - 7. A user who takes it out sees the scene as before, on the rule in AMB-38103.
- **Data:** the scene's own recordings.
- **API and events:** none.
- **UI:** the scene editor; states: recording added.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38100.
- **Acceptance:**
  - [ ] Added.
  - [ ] Others unaffected.
  - [ ] Named as own.
  - [ ] Places kept.
  - [ ] Taking it out works.
- **Test plan:** unit (add path), manual script (add a recording to a saved scene).
- **Sources:** our design.
- **Baseline:** no rule covers a recording added to a saved scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38104 What a second recording never changes

- **Parent / sub-features:** child of AMB-38100, children AMB-38104.1 (the limits), AMB-38104.2 (the user), AMB-38104.3 (limits)
- **What it does:** Keeps a second recording another layer of the user's own scene, and never a change to either recording or to a scene already saved.
- **Rules and edge cases:**
  - 1. A second recording never changes the first recording's own file, on the rule in AMB-38104.
  - 2. A second recording never changes the first recording's own level, on the rule in AMB-38104.
  - 3. A second recording never changes a scene already saved by someone else, on the rule in AMB-38104.
  - 4. A second recording never changes the user's own volume, on the rule in AMB-38104.
  - 5. A second recording never changes the session's own length, on the rule in AMB-38104.
  - 6. A second recording never changes the user's own history of sessions, on the rule in AMB-38104.
  - 7. A second recording never changes another device's own scene, on the rule in AMB-38104.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any second recording.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38100.
- **Acceptance:**
  - [ ] First file kept.
  - [ ] First level kept.
  - [ ] Others' scenes kept.
  - [ ] Volume kept.
  - [ ] History kept.
- **Test plan:** unit (no stored change), manual script (add a recording and compare the first).
- **Sources:** our design.
- **Baseline:** no rule covers what a second recording never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
