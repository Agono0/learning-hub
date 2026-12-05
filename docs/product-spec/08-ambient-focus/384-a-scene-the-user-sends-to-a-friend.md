# 08.384 Ambient focus: a scene the user sends to a friend

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene built from two recordings is AMB-38100, a scene whose layers the user orders is AMB-35300, and scenes live in `packages/core/src/focus-soundscape.ts`.

### AMB-38400 A scene the user sends to a friend

- **Parent / sub-features:** child of AMB-35300, children AMB-38400.1 (the link), AMB-38400.2 (the user), AMB-38400.3 (limits)
- **What it does:** Lets the user send a scene to a friend as a link, and never plays it for the friend before they choose to.
- **Rules and edge cases:**
  - 1. A user sends a scene to a friend as a link, on the rule in AMB-35300.
  - 2. The app never plays it for the friend before they choose, on the rule in AMB-38404.
  - 3. A user who sends one sees the layers listed, on the rule in AMB-38400.
  - 4. The app never changes the user's own scene by sending it, on the rule in AMB-38400.
  - 5. A friend who opens it hears the scene as sent, on the rule in AMB-38402.
  - 6. The app never needs the friend to hold an account to listen, on the rule in AMB-38404.
  - 7. A user who sends it twice makes two links, on the rule in AMB-38401.
- **Data:** the scene's own link.
- **API and events:** none.
- **UI:** the scene editor; states: link made.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-35300.
- **Acceptance:**
  - [ ] Link made.
  - [ ] Chosen play.
  - [ ] Layers listed.
  - [ ] Scene kept.
  - [ ] No account needed.
- **Test plan:** unit (link path), manual script (send a scene and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers sending a scene.
- **Arabic and RTL:** Direction independent.

### AMB-38401 A scene with a private recording

- **Parent / sub-features:** child of AMB-38400, children AMB-38401.1 (the recording), AMB-38401.2 (the user), AMB-38401.3 (limits)
- **What it does:** Leaves the user's own room recording out of a sent scene, and never sends a sound of the user's home.
- **Rules and edge cases:**
  - 1. A scene with a room recording is sent without it, on the rule in AMB-34300.
  - 2. The app never sends a sound of the user's home, on the rule in AMB-38404.
  - 3. A user who sends one is told which layer was left out, on the rule in AMB-38401.
  - 4. The app never deletes the layer from the user's scene, on the rule in AMB-38401.
  - 5. A friend who opens it hears the other layers, on the rule in AMB-38402.
  - 6. The app never fills the gap with a guessed sound, on the rule in AMB-38404.
  - 7. A user who wants it sent finds a separate choice, on the rule in AMB-38400.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene editor; states: layer left out.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38400.
- **Acceptance:**
  - [ ] Layer left out.
  - [ ] Home not sent.
  - [ ] User told.
  - [ ] Layer kept.
  - [ ] Separate choice.
- **Test plan:** unit (left out path), manual script (send a scene with a room recording).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a private layer in a sent scene.
- **Arabic and RTL:** Direction independent.

### AMB-38402 A scene the friend changes

- **Parent / sub-features:** child of AMB-38400, children AMB-38402.1 (the copy), AMB-38402.2 (the user), AMB-38402.3 (limits)
- **What it does:** Gives the friend their own copy to change, and never alters the scene the user sent.
- **Rules and edge cases:**
  - 1. A friend who changes a sent scene works on a copy, on the rule in AMB-35300.
  - 2. The app never alters the scene the user sent, on the rule in AMB-38404.
  - 3. A friend who changes it sees the copy named, on the rule in AMB-38402.
  - 4. The app never tells the user what the friend changed, on the rule in AMB-38402.
  - 5. A friend who saves it keeps it, on the rule in AMB-38403.
  - 6. The app never links the copy back to the user, on the rule in AMB-38404.
  - 7. A user who sends again sends the original, on the rule in AMB-38401.
- **Data:** the copy's own layers.
- **API and events:** none.
- **UI:** the scene editor; states: copy made.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38400.
- **Acceptance:**
  - [ ] Copy made.
  - [ ] Original kept.
  - [ ] Copy named.
  - [ ] No report back.
  - [ ] Friend keeps it.
- **Test plan:** unit (copy path), manual script (change a sent scene as the friend).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a friend's copy.
- **Arabic and RTL:** Direction independent.

### AMB-38403 A link the user takes back

- **Parent / sub-features:** child of AMB-38400, children AMB-38403.1 (the end), AMB-38403.2 (the user), AMB-38403.3 (limits)
- **What it does:** Lets the user end a link at any time, and never leaves a copy playing from it.
- **Rules and edge cases:**
  - 1. A user ends a link at any time, on the rule in AMB-35300.
  - 2. The app never leaves a copy playing from it, on the rule in AMB-38404.
  - 3. A user who ends one sees it listed as ended, on the rule in AMB-38403.
  - 4. The app never ends the friend's saved copy, on the rule in AMB-38403.
  - 5. A friend who opens an ended link is told it has ended, on the rule in AMB-38402.
  - 6. The app never shows the friend who sent it after the end, on the rule in AMB-38404.
  - 7. A user who wants to send again makes a new link, on the rule in AMB-38400.
- **Data:** the link's own state.
- **API and events:** none.
- **UI:** the scene editor; states: link ended.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38400.
- **Acceptance:**
  - [ ] Link ends.
  - [ ] Nothing plays.
  - [ ] Listed as ended.
  - [ ] Saved copy kept.
  - [ ] New link works.
- **Test plan:** unit (end path), manual script (end a link and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers ending a scene link.
- **Arabic and RTL:** Direction independent.

### AMB-38404 Limits of a scene sent to a friend

- **Parent / sub-features:** child of AMB-38400, children AMB-38404.1 (the limits), AMB-38404.2 (the user), AMB-38404.3 (checks)
- **What it does:** Holds the limits for sending a scene, and never lets one case widen what the app shares.
- **Rules and edge cases:**
  - 1. A sent scene follows the limits here, on the rule in AMB-35300.
  - 2. The app never shares more than the layers listed, on the rule in AMB-38404.
  - 3. A user who reads the limits finds them in plain words, on the rule in AMB-38404.
  - 4. The app never changes a limit for one friend, on the rule in AMB-38400.
  - 5. A user who hits a limit sees which one, on the rule in AMB-38401.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38403.
  - 7. A user who reports a limit finds it logged, on the rule in AMB-38402.
- **Data:** the scene's own limits.
- **API and events:** none.
- **UI:** the scene editor; states: limit shown.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-38400.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Nothing extra shared.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (hit a limit when sending).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers sharing limits.
- **Arabic and RTL:** Direction independent.
