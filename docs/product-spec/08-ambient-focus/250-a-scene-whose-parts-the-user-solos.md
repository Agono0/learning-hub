# 08.250 Ambient focus: a scene whose own parts the user solos

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Layers in one soundscape are AMB-200, a scene's own volume is AMB-9600, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-25000 A scene whose own parts the user solos

- **Parent / sub-features:** child of AMB-200, children AMB-25000.1 (the solo), AMB-25000.2 (the user), AMB-25000.3 (limits)
- **What it does:** Lets a user hear one layer of a scene on its own while the rest wait, and never loses the levels they set for the others.
- **Rules and edge cases:**
  - 1. A soloed layer plays while every other layer waits, on the rule in AMB-200.
  - 2. The app never forgets the levels the other layers had, on the rule in AMB-25004.
  - 3. A user who solos a layer hears it at the level they set, on the rule in AMB-9600.
  - 4. The app never changes the scene's own saved levels through a solo, on the rule in AMB-25003.
  - 5. A solo on a scene with one layer changes nothing the user can hear, on the rule in AMB-25000.
  - 6. The app never counts a solo as a change to the scene, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 7. A user who ends the solo hears every layer again as before, on the rule in AMB-25002.
- **Data:** the scene's own layers and the solo.
- **API and events:** none.
- **UI:** the soundscape editor; states: soloed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-200.
- **Acceptance:**
  - [ ] One layer heard.
  - [ ] Others wait.
  - [ ] Levels kept.
  - [ ] Scene unchanged.
  - [ ] Solo ends cleanly.
- **Test plan:** unit (solo state), manual script (solo one layer of a three layer scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own layers at commit 37105ab and no rule covers a solo.
- **Arabic and RTL:** Direction independent.

### AMB-25001 A solo that lands in a running session

- **Parent / sub-features:** child of AMB-25000, children AMB-25001.1 (the session), AMB-25001.2 (the user), AMB-25001.3 (limits)
- **What it does:** Lets a user solo a layer while a session runs, and never restarts the session to do it.
- **Rules and edge cases:**
  - 1. A solo set during a session takes effect without restarting it, on the rule in AMB-25000.
  - 2. The app never restarts the session's own timer for a solo, on the rule in AMB-24900.
  - 3. A user who solos mid session hears the change at once, on the rule in AMB-200.
  - 4. The app never cuts the sound while the solo changes, on the rule in AMB-25004.
  - 5. A session that ends with a solo still set ends normally, on the rule in AMB-25100.
  - 6. The app never keeps a solo for the next session, on the rule in AMB-25003.
  - 7. A user who solos and then leaves the scene alone finds it as it was, on the rule in AMB-25002.
- **Data:** the scene's own layers and the solo.
- **API and events:** none.
- **UI:** the session; states: soloed mid session.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-25000.
- **Acceptance:**
  - [ ] Takes effect at once.
  - [ ] Timer untouched.
  - [ ] No cut.
  - [ ] Ends normally.
  - [ ] Not carried over.
- **Test plan:** unit (live solo), manual script (solo a layer during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a solo in a running session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25002 A solo the user ends

- **Parent / sub-features:** child of AMB-25000, children AMB-25002.1 (the end), AMB-25002.2 (the user), AMB-25002.3 (limits)
- **What it does:** Brings every layer back when a user ends a solo, at the levels they had, and never at a level the app picked.
- **Rules and edge cases:**
  - 1. Ending a solo brings every layer back at its own level, on the rule in AMB-9600.
  - 2. The app never brings a layer back at full volume because the solo ended, on the rule in AMB-25004.
  - 3. A user who ends a solo and solos another layer hears the second alone, on the rule in AMB-25000.
  - 4. The app never fades the layers back in over a length the user did not ask for, on the rule in AMB-25002.
  - 5. A solo ended during a session leaves the timer where it was, on the rule in AMB-25001.
  - 6. The app never counts an ended solo as a scene change, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 7. A user who ends a solo on a scene they share leaves the shared copy as it was, on the rule in AMB-25003.
- **Data:** the scene's own layers and the solo.
- **API and events:** none.
- **UI:** the soundscape editor; states: solo ended.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-25000.
- **Acceptance:**
  - [ ] All back.
  - [ ] Levels as set.
  - [ ] Next solo works.
  - [ ] Timer untouched.
  - [ ] Shared copy unchanged.
- **Test plan:** unit (end path), manual script (solo and end the solo).
- **Sources:** our design.
- **Baseline:** no rule covers a solo the user ends at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25003 A solo on a scene the user shares

- **Parent / sub-features:** child of AMB-25000, children AMB-25003.1 (the share), AMB-25003.2 (the user), AMB-25003.3 (limits)
- **What it does:** Keeps a solo to the user's own device and never sends it with a shared scene.
- **Rules and edge cases:**
  - 1. A shared scene carries its own levels and no solo, on the rule in AMB-22300.
  - 2. The app never sends a solo to another person's device, on the rule in AMB-25004.
  - 3. A person who opens the shared scene hears every layer, on the rule in AMB-200.
  - 4. The app never tells the other person that a layer was soloed, on the rule in AMB-25003.
  - 5. A user who shares a scene while a solo is set sees the scene's own levels in the preview, on the rule in AMB-9600.
  - 6. The app never counts a left out solo as a broken layer, on the rule in AMB-25000.
  - 7. A user who ends the solo and shares again sends the same scene, on the rule in AMB-25002.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: shared with a solo set.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-25000.
- **Acceptance:**
  - [ ] No solo sent.
  - [ ] Every layer heard by others.
  - [ ] Nothing said.
  - [ ] Levels sent.
  - [ ] Same scene both times.
- **Test plan:** unit (share payload), manual script (share a scene with a solo set).
- **Sources:** our design.
- **Baseline:** no rule covers a solo on a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25004 What a solo never changes

- **Parent / sub-features:** child of AMB-25000, children AMB-25004.1 (the limits), AMB-25004.2 (the user), AMB-25004.3 (limits)
- **What it does:** Keeps a solo a way to listen, and never a change to the scene's own levels, the user's own settings, or another person's copy.
- **Rules and edge cases:**
  - 1. A solo never changes the scene's own saved levels, on the rule in AMB-9600.
  - 2. A solo never changes the user's own default scene, on the rule in AMB-21000.
  - 3. A solo never changes another person's own copy of the scene, on the rule in AMB-25003.
  - 4. A solo never changes the session's own stretch, on the rule in AMB-15603.
  - 5. A solo never changes the phone's own volume, on the rule in AMB-9600.
  - 6. A solo never changes the scene's own parts or their order, on the rule in AMB-200.
  - 7. A solo never changes what the user hears in a different scene, on the rule in AMB-25000.
- **Data:** none.
- **API and events:** none.
- **UI:** the soundscape editor; states: any solo.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-25000.
- **Acceptance:**
  - [ ] Levels untouched.
  - [ ] Default untouched.
  - [ ] Copies untouched.
  - [ ] Stretch honest.
  - [ ] Other scenes untouched.
- **Test plan:** unit (no stored change beyond the solo), manual script (solo a layer and reopen the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a solo never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
