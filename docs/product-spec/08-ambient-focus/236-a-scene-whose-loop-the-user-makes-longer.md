# 08.236 Ambient focus: a scene whose loop the user makes longer

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are AMB-10700, a scene whose layers cross fade is AMB-21500, and the sound graph is `apps/web/src/lib/audio-graph.ts`.

### AMB-23600 A scene whose loop the user makes longer

- **Parent / sub-features:** child of AMB-10700, children AMB-23600.1 (the loop), AMB-23600.2 (the user), AMB-23600.3 (limits)
- **What it does:** Lets a user stretch a layer's own loop so it repeats less often, and never changes the sound the layer holds.
- **Rules and edge cases:**
  - 1. A longer loop plays the layer's own sound over more time and the app never changes the sound itself, on the rule in AMB-10700.
  - 2. The app never makes a loop longer than the layer's own file can hold without saying so, on the rule in AMB-23601.
  - 3. A user who makes a loop longer hears no gap at the join, on the rule in AMB-11104.
  - 4. The app never changes the scene's own saved volumes through the loop, on the rule in AMB-9600.
  - 5. A loop the user makes longer applies to the scene as it plays and the app never restarts the scene to do it, on the rule in AMB-23603.
  - 6. The app never makes one layer's loop longer than another's on its own.
  - 7. A scene played again keeps the loop the user set, on the rule in AMB-10600.
- **Data:** the layer's own loop.
- **API and events:** none.
- **UI:** the app; states: loop lengthened.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's own loop.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] Longer loop plays.
  - [ ] Sound unchanged.
  - [ ] No gap at the join.
  - [ ] Volumes kept.
  - [ ] No restart.
- **Test plan:** unit (loop length), manual script (lengthen a layer's loop and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds a layer's own loop at commit 37105ab and no rule covers making it longer.
- **Arabic and RTL:** Direction independent.

### AMB-23601 A loop longer than the sound file

- **Parent / sub-features:** child of AMB-23600, children AMB-23601.1 (the file), AMB-23601.2 (the user), AMB-23601.3 (limits)
- **What it does:** Keeps a loop longer than its own file from playing silence, and never repeats the file to fill the time.
- **Rules and edge cases:**
  - 1. A loop longer than the layer's own file repeats the file to fill its own time, on the rule in AMB-23600.
  - 2. The app never plays silence at the end of a loop, on the rule in AMB-23600.
  - 3. The app never stretches a file's own sound to fill a longer loop.
  - 4. A user hears the file's own join as many times as the loop repeats, on the rule in AMB-23600.
  - 5. The app never shortens the user's own loop back to the file's own length, on the rule in AMB-23603.
  - 6. A loop whose file is shorter than a second still repeats without a gap, on the rule in AMB-11104.
  - 7. The app never shows the user the file's own length.
- **Data:** the layer's own loop and its own file.
- **API and events:** none.
- **UI:** the app; states: loop over a short file.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's own loop.
- **Dependencies:** AMB-23600.
- **Acceptance:**
  - [ ] File repeats.
  - [ ] No silence.
  - [ ] No stretching.
  - [ ] No shortening.
  - [ ] No length shown.
- **Test plan:** unit (loop over a short file), manual script (set a loop of a minute on a five second file).
- **Sources:** our design.
- **Baseline:** no rule covers a loop longer than the sound file at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23602 A loop and a cross fade

- **Parent / sub-features:** child of AMB-23600, children AMB-23602.1 (the fade), AMB-23602.2 (the user), AMB-23602.3 (limits)
- **What it does:** Keeps a longer loop's own join smooth when the layer cross fades, and never shortens the fade to fit the loop.
- **Rules and edge cases:**
  - 1. A cross fade at a loop's own join runs over the fade the user set, on the rule in AMB-21500.
  - 2. The app never cuts the fade short because the loop is long, on the rule in AMB-23600.
  - 3. A user who makes a loop longer keeps the fade they set, on the rule in AMB-23600.
  - 4. The app never adds a fade the user did not set.
  - 5. A loop with no fade joins without one, on the rule in AMB-11104.
  - 6. The app never plays two copies of the file at once to make the fade work.
  - 7. A fade longer than the loop's own time is shortened to the loop and the app never refuses it, on the rule in AMB-23601.
- **Data:** the layer's own loop and its own fade.
- **API and events:** none.
- **UI:** the app; states: fade at the join.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's own loop.
- **Dependencies:** AMB-23600.
- **Acceptance:**
  - [ ] Fade runs its length.
  - [ ] Not cut.
  - [ ] No fade added.
  - [ ] One copy at a time.
  - [ ] Long fade shortened.
- **Test plan:** unit (fade at the join), manual script (lengthen a loop with a cross fade).
- **Sources:** our design.
- **Baseline:** no rule covers a longer loop and a cross fade at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23603 A loop the user shortens

- **Parent / sub-features:** child of AMB-23600, children AMB-23603.1 (the shortening), AMB-23603.2 (the user), AMB-23603.3 (limits)
- **What it does:** Lets a user make a loop shorter again, and never leaves the longer one in the scene they saved.
- **Rules and edge cases:**
  - 1. A user who shortens a loop hears it repeat sooner, on the rule in AMB-23600.
  - 2. The app never keeps the longer loop in the scene's own saved layers.
  - 3. The app never shortens a loop below the fade the user set, on the rule in AMB-23602.
  - 4. A user who shortens a loop twice keeps the second length.
  - 5. The app never restarts the scene to apply a shorter loop, on the rule in AMB-23600.
  - 6. A loop the user shortens keeps the layer's own sound, on the rule in AMB-23601.
  - 7. The app never changes another layer's own loop when one is shortened.
- **Data:** the layer's own loop.
- **API and events:** none.
- **UI:** the app; states: loop shortened.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's own loop.
- **Dependencies:** AMB-23600.
- **Acceptance:**
  - [ ] Repeats sooner.
  - [ ] Saved length updated.
  - [ ] Fade respected.
  - [ ] Second length wins.
  - [ ] Other layers kept.
- **Test plan:** unit (loop shortened), manual script (shorten a loop and play the scene again).
- **Sources:** our design.
- **Baseline:** no rule covers a loop the user shortens at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23604 What a loop never changes

- **Parent / sub-features:** child of AMB-23600, children AMB-23604.1 (the limits), AMB-23604.2 (the user), AMB-23604.3 (limits)
- **What it does:** Keeps a loop a length one layer repeats over, and never a change to its own sound or to the user's own record.
- **Rules and edge cases:**
  - 1. A loop never changes a layer's own sound or its own file, on the rule in AMB-10700.
  - 2. A loop never changes another layer's own loop, on the rule in AMB-23603.
  - 3. A loop never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A loop never changes the user's own timer, on the rule in AMB-19700.
  - 5. A loop never reaches another user's own copy of the scene, on the rule in AMB-15603.
  - 6. A loop never changes the scene's own length, on the rule in AMB-19900.
  - 7. A loop never changes the phone's own volume, on the rule in AMB-11103.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any loop.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's own loop.
- **Dependencies:** AMB-23600.
- **Acceptance:**
  - [ ] Sound untouched.
  - [ ] Other layers untouched.
  - [ ] History untouched.
  - [ ] Timer untouched.
  - [ ] Phone volume untouched.
- **Test plan:** unit (no stored change beyond the loop), manual script (lengthen a loop and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a loop never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
