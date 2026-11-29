# 08.225 Ambient focus: a scene the user starts with a spoken command

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene is AMB-10600, a scene the user starts from the app's own timer is AMB-19700, and scenes are stored through `packages/db/src/repos/audio.ts`.

### AMB-22500 A scene the user starts with a spoken command

- **Parent / sub-features:** child of AMB-10600, children AMB-22500.1 (the command), AMB-22500.2 (the user), AMB-22500.3 (limits)
- **What it does:** Lets a user start a scene they name out loud without opening the app, and never starts one they did not name.
- **Rules and edge cases:**
  - 1. A command naming a scene the user saved starts that scene and the app never starts another one, on the rule in AMB-10600.
  - 2. The app never listens for a command while a scene is playing, on the rule in AMB-22503.
  - 3. A command naming a scene the user does not have starts nothing and the app never guesses the nearest one.
  - 4. The app never keeps the sound of a command.
  - 5. A user who gives the command twice in a row starts the scene once.
  - 6. The app never starts a scene through a command when the phone is in a call, on the rule in AMB-11403.
  - 7. A command that names a scene and a timer starts both, on the rule in AMB-19700.
- **Data:** the user's own saved scenes.
- **API and events:** none.
- **UI:** the app; states: command heard, not heard.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the saved scenes; `apps/web/src/lib/audio-engine.ts` for the start.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] Named scene starts.
  - [ ] Nothing guessed.
  - [ ] Sound not kept.
  - [ ] Twice is once.
  - [ ] In call does nothing.
- **Test plan:** unit (command matched to a scene), manual script (say a saved scene's name and check what plays).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the user's saved scenes at commit 37105ab and no rule covers a spoken command.
- **Arabic and RTL:** A command in the user's own language is heard as they say it.

### AMB-22501 A command the app does not understand

- **Parent / sub-features:** child of AMB-22500, children AMB-22501.1 (the failure), AMB-22501.2 (the user), AMB-22501.3 (limits)
- **What it does:** Keeps an unclear command from starting anything, and never leaves the user wondering whether something started.
- **Rules and edge cases:**
  - 1. A command the app cannot match to a saved scene starts nothing, on the rule in AMB-22500.
  - 2. The app never plays a sound to say it did not understand, on the rule in AMB-11103.
  - 3. The app never speaks a reply while a scene is playing, on the rule in AMB-22503.
  - 4. A user who gives an unclear command three times sees the app's own scene list once.
  - 5. The app never keeps an unclear command's own sound, on the rule in AMB-22500.
  - 6. The app never treats a word from a scene's own sound as a command.
  - 7. The app never sends an unclear command anywhere.
- **Data:** the user's own saved scenes.
- **API and events:** none.
- **UI:** the app; states: unclear command.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the saved scenes.
- **Dependencies:** AMB-22500.
- **Acceptance:**
  - [ ] Nothing starts.
  - [ ] No sound played.
  - [ ] No reply spoken.
  - [ ] List shown once.
  - [ ] Nothing sent.
- **Test plan:** unit (no match starts nothing), manual script (say something the app does not know).
- **Sources:** our design.
- **Baseline:** no rule covers a command the app does not understand at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22502 A command while the phone is locked

- **Parent / sub-features:** child of AMB-22500, children AMB-22502.1 (the lock), AMB-22502.2 (the user), AMB-22502.3 (limits)
- **What it does:** Lets a user start a scene with a command while the phone is locked, and never does anything else with a locked phone.
- **Rules and edge cases:**
  - 1. A command on a locked phone starts the scene it names and the app never opens another app, on the rule in AMB-22500.
  - 2. The app never shows the user's own saved scenes on a locked screen.
  - 3. The app never reads a message or a notification out loud in answer to a command, on the rule in AMB-11401.
  - 4. A command on a locked phone never changes the user's own saved scenes.
  - 5. The app never starts a scene on a locked phone when the user turned the command off in the app's own settings.
  - 6. A user who gives a command on a locked phone sees the scene's own name on the lock screen.
  - 7. The app never keeps a command's own sound when the phone is locked, on the rule in AMB-22500.
- **Data:** the user's own saved scenes.
- **API and events:** none.
- **UI:** the lock screen; states: command heard.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the saved scenes.
- **Dependencies:** AMB-22500.
- **Acceptance:**
  - [ ] Scene starts.
  - [ ] Nothing else opened.
  - [ ] No scene list shown.
  - [ ] Nothing read aloud.
  - [ ] Name shown.
- **Test plan:** unit (locked path), manual script (say a scene's name with the phone locked).
- **Sources:** our design.
- **Baseline:** no rule covers a command while the phone is locked at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22503 A command while a scene plays

- **Parent / sub-features:** child of AMB-22500, children AMB-22503.1 (the listening), AMB-22503.2 (the user), AMB-22503.3 (limits)
- **What it does:** Keeps a playing scene from hearing itself or the user, and never stops listening to the phone's own microphone without the user knowing.
- **Rules and edge cases:**
  - 1. The app never listens for a command while a scene plays, on the rule in AMB-22500.
  - 2. A user who wants another scene uses the app's own control, on the rule in AMB-19700.
  - 3. The app never mistakes a sound in the scene for a command.
  - 4. A scene's own sound never reaches the app's own command listener.
  - 5. The app never turns the microphone on while a scene plays.
  - 6. A user who pauses a scene still cannot give a command until they leave the scene.
  - 7. The app never shows a listening sign while a scene plays.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: scene playing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22500.
- **Acceptance:**
  - [ ] No listening.
  - [ ] Control works.
  - [ ] No false command.
  - [ ] Microphone off.
  - [ ] No sign shown.
- **Test plan:** unit (listener off while playing), manual script (talk during a scene).
- **Sources:** our design.
- **Baseline:** no rule covers a command while a scene plays at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22504 What a spoken command never changes

- **Parent / sub-features:** child of AMB-22500, children AMB-22504.1 (the limits), AMB-22504.2 (the user), AMB-22504.3 (limits)
- **What it does:** Keeps a command a way to start a scene, and never a change to the scene or to the user's own record of it.
- **Rules and edge cases:**
  - 1. A command never changes a scene's own layers, its volume, or its name, on the rule in AMB-10600.
  - 2. A command never changes the user's own saved scenes.
  - 3. A command never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A command never changes the user's own timer, on the rule in AMB-19700.
  - 5. A command never reaches another user, on the rule in AMB-13502.
  - 6. A command never changes what a scene sounds like for the next user who plays it, on the rule in AMB-15603.
  - 7. A command never appears in the user's own listening history as a scene of its own.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any command.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the saved scenes.
- **Dependencies:** AMB-22500.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] History untouched.
  - [ ] Timer untouched.
  - [ ] Nothing reaches others.
- **Test plan:** unit (no stored change), manual script (give a command and read the scene and the history).
- **Sources:** our design.
- **Baseline:** no rule covers what a spoken command never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
