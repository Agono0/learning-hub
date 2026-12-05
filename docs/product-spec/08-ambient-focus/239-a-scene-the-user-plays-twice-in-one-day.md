# 08.239 Ambient focus: a scene the user plays twice in one day

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene is AMB-10600, two scenes playing at once is AMB-17200, and the user's own record is AMB-11100.

### AMB-23900 A scene the user plays twice in one day

- **Parent / sub-features:** child of AMB-11100, children AMB-23900.1 (the second play), AMB-23900.2 (the user), AMB-23900.3 (limits)
- **What it does:** Lets a user play the same scene twice in a day, and never merges the two into one stretch in their own record.
- **Rules and edge cases:**
  - 1. A second play of the same scene is its own stretch in the user's own record, on the rule in AMB-11100.
  - 2. The app never counts the two plays as one, on the rule in AMB-23901.
  - 3. A user who plays a scene twice sees both with their own times, on the rule in AMB-16700.
  - 4. The app never starts the second play where the first ended, on the rule in AMB-22601.
  - 5. The app never keeps the first play's own volumes for the second, on the rule in AMB-9600.
  - 6. The app never counts the gap between the two plays as listening, on the rule in AMB-11100.
  - 7. A second play the user starts while the first still runs is a scene change, on the rule in AMB-23902.
- **Data:** the user's own record.
- **API and events:** none.
- **UI:** the app; states: played twice.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's record.
- **Dependencies:** AMB-11100.
- **Acceptance:**
  - [ ] Two stretches.
  - [ ] Own times.
  - [ ] No merge.
  - [ ] Starts at the beginning.
  - [ ] Gap not counted.
- **Test plan:** unit (two records), manual script (play a scene twice in a day and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the user's own record at commit 37105ab and no rule covers two plays of one scene in a day.
- **Arabic and RTL:** Direction independent.

### AMB-23901 A second play and the first one's record

- **Parent / sub-features:** child of AMB-23900, children AMB-23901.1 (the record), AMB-23901.2 (the user), AMB-23901.3 (limits)
- **What it does:** Keeps the first play's own record whole when a second play starts, and never rewrites it.
- **Rules and edge cases:**
  - 1. A first play's own record keeps its own start and end when a second play begins, on the rule in AMB-11100.
  - 2. The app never extends the first play's own end to the second, on the rule in AMB-23900.
  - 3. A user who reads the record after a second play finds the first one as it was.
  - 4. The app never counts the second play's own time in the first, on the rule in AMB-23900.
  - 5. A first play the user ended early stays ended, on the rule in AMB-23303.
  - 6. The app never merges two plays that touch each other in time, on the rule in AMB-23900.
  - 7. A record the user took out of the app keeps both plays as they were, on the rule in AMB-11100.
- **Data:** the user's own record.
- **API and events:** none.
- **UI:** the app; states: record after a second play.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's record.
- **Dependencies:** AMB-23900.
- **Acceptance:**
  - [ ] First record kept.
  - [ ] No extension.
  - [ ] Nothing merged.
  - [ ] Early end kept.
  - [ ] Taken out record honest.
- **Test plan:** unit (first record unchanged), manual script (play a scene twice and read the first play).
- **Sources:** our design.
- **Baseline:** no rule covers a second play against the first one's record at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23902 A second play the user starts while the first still runs

- **Parent / sub-features:** child of AMB-23900, children AMB-23902.1 (the start), AMB-23902.2 (the user), AMB-23902.3 (limits)
- **What it does:** Keeps a user from playing the same scene twice at once, and never mixes two copies of one scene's own sound.
- **Rules and edge cases:**
  - 1. A second start of a playing scene restarts it and the app never plays two copies, on the rule in AMB-17200.
  - 2. The app never mixes a scene with itself.
  - 3. A user who starts the scene again hears it from its beginning, on the rule in AMB-10600.
  - 4. The app never counts the restart as a second play in the record, on the rule in AMB-23900.
  - 5. The app never keeps the first copy's own place for later.
  - 6. A scene that restarts keeps its own layers and their own volumes, on the rule in AMB-10700.
  - 7. The app never shows the user a line about the restart.
- **Data:** the user's own scene and record.
- **API and events:** none.
- **UI:** the app; states: restarted.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-23900.
- **Acceptance:**
  - [ ] One copy only.
  - [ ] Restart from the beginning.
  - [ ] Not a second play.
  - [ ] Layers kept.
  - [ ] No line shown.
- **Test plan:** unit (restart path), manual script (press play on a scene that is already playing).
- **Sources:** our design.
- **Baseline:** no rule covers a second start of a playing scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23903 A second play and the scene's own loop

- **Parent / sub-features:** child of AMB-23900, children AMB-23903.1 (the loop), AMB-23903.2 (the user), AMB-23903.3 (limits)
- **What it does:** Keeps a scene's own loop starting fresh on a second play, and never carries the first play's place into it.
- **Rules and edge cases:**
  - 1. A second play starts the scene's own loops from their beginning, on the rule in AMB-23600.
  - 2. The app never keeps the first play's own place in a loop, on the rule in AMB-22601.
  - 3. A user who plays a scene twice hears the same opening each time.
  - 4. The app never changes a loop's own length through a second play, on the rule in AMB-23603.
  - 5. A scene whose loop the user lengthened between the two plays plays the new length, on the rule in AMB-23600.
  - 6. The app never plays the first play's own sound under the second, on the rule in AMB-17200.
  - 7. The app never counts a loop's own repeat as a play in the record, on the rule in AMB-23900.
- **Data:** the user's own scene and record.
- **API and events:** none.
- **UI:** the app; states: second play.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's own loop.
- **Dependencies:** AMB-23900.
- **Acceptance:**
  - [ ] Loops start fresh.
  - [ ] Same opening.
  - [ ] Length kept.
  - [ ] New length plays.
  - [ ] One play counted.
- **Test plan:** unit (loop start on a second play), manual script (play a scene twice and listen to the openings).
- **Sources:** our design.
- **Baseline:** no rule covers a second play and the scene's own loop at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23904 What a second play never changes

- **Parent / sub-features:** child of AMB-23900, children AMB-23904.1 (the limits), AMB-23904.2 (the user), AMB-23904.3 (limits)
- **What it does:** Keeps a second play its own stretch of time, and never a change to the scene or to the first play's record.
- **Rules and edge cases:**
  - 1. A second play never changes the scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A second play never changes the user's own saved scenes.
  - 3. A second play never changes the first play's own record, on the rule in AMB-23901.
  - 4. A second play never changes the user's own timer, on the rule in AMB-19700.
  - 5. A second play never reaches another user, on the rule in AMB-13502.
  - 6. A second play never changes the scene list's own order, on the rule in AMB-13300.
  - 7. A second play never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any second play.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's record.
- **Dependencies:** AMB-23900.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] First record untouched.
  - [ ] Timer untouched.
  - [ ] List order unchanged.
- **Test plan:** unit (nothing stored beyond the record), manual script (play a scene twice and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a second play never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
