# 08.331 Ambient focus: a scene the user sends to a friend who has no app

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session a user shares with a friend is AMB-25300, the sounds a user picks are AMB-17200, and scenes live in `packages/core/src/focus-soundscape.ts`.

### AMB-33100 A scene the user sends to a friend who has no app

- **Parent / sub-features:** child of AMB-25300, children AMB-33100.1 (the send), AMB-33100.2 (the user), AMB-33100.3 (limits)
- **What it does:** Sends one of the user's own scenes to a friend as a link that plays in a browser, and never needs the friend to install anything.
- **Rules and edge cases:**
  - 1. A user sends a scene of their own as a link, on the rule in AMB-25300.
  - 2. The app never needs the friend to install anything to hear it, on the rule in AMB-33104.
  - 3. A user who sends sees the link's own address once, on the rule in AMB-33100.
  - 4. The app never adds the user's own name or history to the link, on the rule in AMB-33100.
  - 5. A friend who opens it hears the scene with a plain play button, on the rule in AMB-33102.
  - 6. The app never counts a friend's play as the user's own session, on the rule in AMB-33104.
  - 7. A user who stops sharing sees the link stop playing, on the rule in AMB-33101.
- **Data:** the user's own scene.
- **API and events:** none.
- **UI:** the sounds screen; states: link sent.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own sound.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] Link plays in a browser.
  - [ ] Nothing to install.
  - [ ] Address shown once.
  - [ ] No name or history.
  - [ ] Stop sharing works.
- **Test plan:** unit (link path), manual script (open a shared scene link in a browser with no app).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own sound at commit 37105ab and no rule covers sending a scene to someone without the app.
- **Arabic and RTL:** Direction independent.

### AMB-33101 A link the user stops sharing

- **Parent / sub-features:** child of AMB-33100, children AMB-33101.1 (the stop), AMB-33101.2 (the user), AMB-33101.3 (limits)
- **What it does:** Stops a shared scene playing for anyone with the link, and never takes the user's own scene away.
- **Rules and edge cases:**
  - 1. A user stops sharing a scene, on the rule in AMB-25300.
  - 2. The app never takes the user's own scene away, on the rule in AMB-33104.
  - 3. A user who stops sees one plain line that the link no longer plays, on the rule in AMB-33101.
  - 4. The app never keeps a friend's own copy of the scene playing, on the rule in AMB-33101.
  - 5. A friend who opens the link sees one plain line that it no longer plays, on the rule in AMB-33100.
  - 6. The app never counts a stopped link as a deleted scene, on the rule in AMB-33104.
  - 7. A user who shares again sees a fresh link, on the rule in AMB-33101.
- **Data:** the user's own scene.
- **API and events:** none.
- **UI:** the sounds screen; states: sharing stopped.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own sound.
- **Dependencies:** AMB-33100.
- **Acceptance:**
  - [ ] Link stops.
  - [ ] Scene kept.
  - [ ] Line shown.
  - [ ] Friend sees it stopped.
  - [ ] Fresh link works.
- **Test plan:** unit (stop path), manual script (stop sharing and open the old link).
- **Sources:** our design.
- **Baseline:** no rule covers a shared scene link the user stops at commit 37105ab.
- **Arabic and RTL:** The line reads in the friend's own direction.

### AMB-33102 A friend who plays a shared scene

- **Parent / sub-features:** child of AMB-33100, children AMB-33102.1 (the play), AMB-33102.2 (the user), AMB-33102.3 (limits)
- **What it does:** Plays a shared scene for a friend at a level they choose, and never tells the user what they did with it.
- **Rules and edge cases:**
  - 1. A friend plays a shared scene at a level they choose, on the rule in AMB-25300.
  - 2. The app never tells the user what a friend did with the link, on the rule in AMB-33104.
  - 3. A friend who plays it hears the scene as the user built it, on the rule in AMB-33102.
  - 4. The app never changes the scene's own sound for a friend, on the rule in AMB-33102.
  - 5. A user who looks sees a count of plays, not names, on the rule in AMB-33100.
  - 6. The app never counts a friend's play as a purchase, on the rule in AMB-33104.
  - 7. A friend who plays it twice sees the same scene, on the rule in AMB-33102.
- **Data:** the user's own scene.
- **API and events:** none.
- **UI:** the shared page; states: played.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-33100.
- **Acceptance:**
  - [ ] Friend picks a level.
  - [ ] Nothing reported back.
  - [ ] Scene as built.
  - [ ] Count only.
  - [ ] Same scene twice.
- **Test plan:** unit (play path), manual script (play a shared scene twice as a friend).
- **Sources:** our design.
- **Baseline:** no rule covers a friend who plays a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33103 A shared scene the user later changes

- **Parent / sub-features:** child of AMB-33100, children AMB-33103.1 (the change), AMB-33103.2 (the user), AMB-33103.3 (limits)
- **What it does:** Keeps a shared link playing the scene as it was when it was sent, and never changes under a friend without a new link.
- **Rules and edge cases:**
  - 1. A shared link keeps playing the scene as it was sent, on the rule in AMB-25300.
  - 2. The app never changes a scene under a friend without a new link, on the rule in AMB-33104.
  - 3. A user who changes their scene sees one plain line that the old link stays as it was, on the rule in AMB-33103.
  - 4. The app never changes the user's own scene for a shared link, on the rule in AMB-33103.
  - 5. A friend who plays the old link hears the scene as it was, on the rule in AMB-33100.
  - 6. The app never counts an old link as a new share, on the rule in AMB-33104.
  - 7. A user who sends a new link sees the new scene play, on the rule in AMB-33103.
- **Data:** the user's own scene.
- **API and events:** none.
- **UI:** the sounds screen; states: scene changed after sharing.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own sound.
- **Dependencies:** AMB-33100.
- **Acceptance:**
  - [ ] Old link unchanged.
  - [ ] Nothing changed under a friend.
  - [ ] Line shown.
  - [ ] Scene kept.
  - [ ] New link plays the new scene.
- **Test plan:** unit (change path), manual script (share a scene, change it, open both links).
- **Sources:** our design.
- **Baseline:** no rule covers a shared scene the user later changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33104 What a shared scene link never changes

- **Parent / sub-features:** child of AMB-33100, children AMB-33104.1 (the limits), AMB-33104.2 (the user), AMB-33104.3 (limits)
- **What it does:** Keeps a link a way to hear one scene, and never a change to the user's own scenes, settings or history.
- **Rules and edge cases:**
  - 1. A link never changes the user's own scene, on the rule in AMB-33104.
  - 2. A link never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A link never changes the user's own session history, on the rule in AMB-33104.
  - 4. A link never changes a sound the marketplace offers, on the rule in `packages/db/src/repos/audio.ts`.
  - 5. A link never changes another person's own scenes, on the rule in AMB-33104.
  - 6. A link never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 7. A link never changes what the app stores about a friend, on the rule in AMB-33104.
- **Data:** none.
- **API and events:** none.
- **UI:** the shared page; states: any link.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own sound.
- **Dependencies:** AMB-33100.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Settings kept.
  - [ ] History kept.
  - [ ] Marketplace sounds kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (share and stop sharing a scene and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a shared scene link never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
