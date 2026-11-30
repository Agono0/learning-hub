# 08.340 Ambient focus: a sound that plays once and stops

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays a sound is AMB-33000, the sound engine is `apps/web/src/lib/audio-engine.ts`, and stored sound settings are in `packages/db/src/repos/audio.ts`.

### AMB-34000 A sound that plays once and stops

- **Parent / sub-features:** child of AMB-33000, children AMB-34000.1 (the one shot), AMB-34000.2 (the user), AMB-34000.3 (limits)
- **What it does:** Lets a user set a sound to play through once and stop, and never loops it like the rest of a scene.
- **Rules and edge cases:**
  - 1. A sound set to play once stops at its own end, on the rule in AMB-33000.
  - 2. The app never loops a one shot sound, on the rule in AMB-34004.
  - 3. A user who sets one sees the choice in plain words, on the rule in AMB-34000.
  - 4. The app never changes the sound's own length for the setting, on the rule in AMB-34000.
  - 5. A user who looks after it ends sees the scene still running if other sounds play, on the rule in AMB-34002.
  - 6. The app never counts a one shot as a scene stop, on the rule in AMB-34004.
  - 7. A user who sets a second one shot sees both play in turn, on the rule in AMB-34001.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene editor; states: one shot set.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Plays once.
  - [ ] Never loops.
  - [ ] Choice shown.
  - [ ] Length kept.
  - [ ] Scene keeps running.
- **Test plan:** unit (one shot path), manual script (set a one shot and let it finish).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` stores sound settings at commit 37105ab and no rule covers a sound that plays once.
- **Arabic and RTL:** Direction independent.

### AMB-34001 A second one shot that starts before the first ends

- **Parent / sub-features:** child of AMB-34000, children AMB-34001.1 (the overlap), AMB-34001.2 (the user), AMB-34001.3 (limits)
- **What it does:** Lets two one shots play in turn and never mixes them over each other unless the user says so.
- **Rules and edge cases:**
  - 1. A second one shot waits for the first to end, on the rule in AMB-33000.
  - 2. The app never mixes two one shots unless the user says so, on the rule in AMB-34004.
  - 3. A user who sets them sees the order in plain words, on the rule in AMB-34001.
  - 4. The app never changes the first sound's own length to fit the second, on the rule in AMB-34001.
  - 5. A user who says mix sees both at once, on the rule in AMB-34000.
  - 6. The app never counts the pair as one sound, on the rule in AMB-34004.
  - 7. A user who stops the scene sees both stop, on the rule in AMB-34001.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene editor; states: two one shots.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34000.
- **Acceptance:**
  - [ ] In turn by default.
  - [ ] Mix only if asked.
  - [ ] Order shown.
  - [ ] Lengths kept.
  - [ ] Scene stop stops both.
- **Test plan:** unit (overlap path), manual script (set two one shots and listen).
- **Sources:** our design.
- **Baseline:** no rule covers two one shots at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34002 A scene where every sound plays once

- **Parent / sub-features:** child of AMB-34000, children AMB-34002.1 (the empty scene), AMB-34002.2 (the user), AMB-34002.3 (limits)
- **What it does:** Says plainly when every sound in a scene plays once, and never leaves a scene running with nothing to hear.
- **Rules and edge cases:**
  - 1. A scene whose sounds all play once says so in plain words, on the rule in AMB-33000.
  - 2. The app never leaves a scene running with nothing to hear, on the rule in AMB-34004.
  - 3. A user who starts one sees the timer run and one line that the sound is done, on the rule in AMB-34002.
  - 4. The app never changes the scene's own timer for the setting, on the rule in AMB-34002.
  - 5. A user who adds a looping sound sees it keep going, on the rule in AMB-34000.
  - 6. The app never counts the quiet stretch as a scene failure, on the rule in AMB-34004.
  - 7. A user who stops the scene sees it stop as any other, on the rule in AMB-34002.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene; states: quiet stretch.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Never silently running.
  - [ ] Timer kept.
  - [ ] Loop still loops.
  - [ ] Stop works.
- **Test plan:** unit (all one shot path), manual script (start a scene of one shots and wait).
- **Sources:** our design.
- **Baseline:** no rule covers a scene where every sound plays once at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34003 A one shot the user starts again by hand

- **Parent / sub-features:** child of AMB-34000, children AMB-34003.1 (the replay), AMB-34003.2 (the user), AMB-34003.3 (limits)
- **What it does:** Lets a user play a one shot again by hand, and never starts it again on its own.
- **Rules and edge cases:**
  - 1. A user plays a one shot again by hand, on the rule in AMB-33000.
  - 2. The app never starts a one shot again on its own, on the rule in AMB-34004.
  - 3. A user who plays it again sees it start from its own beginning, on the rule in AMB-34003.
  - 4. The app never changes the scene's own order for a replay, on the rule in AMB-34003.
  - 5. A user who plays it twice sees two plays, not one long one, on the rule in AMB-34000.
  - 6. The app never counts a replay as a new scene start, on the rule in AMB-34004.
  - 7. A user who replays while it plays sees it start over, not stack, on the rule in AMB-34003.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene; states: replay.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34000.
- **Acceptance:**
  - [ ] Replay works.
  - [ ] Nothing automatic.
  - [ ] Starts at beginning.
  - [ ] Order kept.
  - [ ] Restart, not stack.
- **Test plan:** unit (replay path), manual script (replay a one shot by hand).
- **Sources:** our design.
- **Baseline:** no rule covers replaying a one shot by hand at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34004 What a one shot never changes

- **Parent / sub-features:** child of AMB-34000, children AMB-34004.1 (the limits), AMB-34004.2 (the user), AMB-34004.3 (limits)
- **What it does:** Keeps a one shot a length setting, and never a change to the sound, the scene's timer or the user's own volume.
- **Rules and edge cases:**
  - 1. A one shot never changes the sound's own file, on the rule in AMB-34004.
  - 2. A one shot never changes the scene's own timer, on the rule in AMB-32700.
  - 3. A one shot never changes the user's own volume, on the rule in AMB-34004.
  - 4. A one shot never changes another scene's own sounds, on the rule in AMB-34004.
  - 5. A one shot never changes what the app stores about the user's hearing settings, on the rule in AMB-34004.
  - 6. A one shot never changes a sound in a scene the user shared, on the rule in AMB-34004.
  - 7. A one shot never changes the scene's own name or order, on the rule in AMB-34004.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any one shot.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-34000.
- **Acceptance:**
  - [ ] File kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Other scenes kept.
  - [ ] Name and order kept.
- **Test plan:** unit (no stored change), manual script (set a one shot and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a one shot never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
