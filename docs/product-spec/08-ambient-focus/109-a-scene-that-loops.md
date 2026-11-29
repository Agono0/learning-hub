# 08.109 Ambient focus: a scene that plays for hours

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and `apps/web/src/lib/audio-graph.ts`. A scene's volume is AMB-9600; a long session is AMB-10400.

### AMB-10800 A scene that runs past its recording

- **Parent / sub-features:** child of AMB-4000, children AMB-10800.1 (the loop), AMB-10800.2 (the join), AMB-10800.3 (limits)
- **What it does:** Keeps a scene playing for a whole session, where its own recording is shorter than the session.
- **Rules and edge cases:**
  - 1. A scene repeats for as long as the session or break runs, and the app never stops a scene at the end of its recording.
  - 2. The join between two passes is drawn without a silence and without a click, so a user cannot hear where one pass ends.
  - 3. The app never fades a scene down between passes and never marks a pass.
  - 4. A scene's loop keeps its balance between its parts, on the rule in AMB-9602, at every pass.
  - 5. The app never counts a scene's passes and never shows how long a recording is.
  - 6. A scene that ends with a long silence in its own recording keeps that silence as part of its sound, and the app does not trim it.
  - 7. A scene repeats the same way on every device, and the app never varies the pass to sound different.
- **Data:** scene.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** soundscape, audio graph.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Repeats for the whole session.
  - [ ] No silence or click at the join.
  - [ ] Balance kept at every pass.
  - [ ] No pass count.
  - [ ] Same on every device.
- **Test plan:** device check of an hour of one scene, listen at the joins; unit (loop points).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` builds a scene's sound and `apps/web/src/lib/audio-graph.ts` plays it; nothing sets a loop point or a join.
- **Arabic and RTL:** Direction independent.

### AMB-10801 A scene whose join can be heard

- **Parent / sub-features:** child of AMB-10800, children AMB-10801.1 (the fault), AMB-10801.2 (the fix), AMB-10801.3 (limits)
- **What it does:** Keeps a scene from starting again in the user's ear when its parts do not meet cleanly.
- **Rules and edge cases:**
  - 1. A scene built from parts whose ends do not meet is joined over a short overlap, so no gap and no click reaches the user.
  - 2. The app never lengthens a scene's recording to hide a join and never adds a sound of its own to cover one.
  - 3. Where a scene cannot be joined cleanly, the app plays it as it stands rather than changing its sound.
  - 4. The app never lowers a scene's volume at a join and never fades one pass into the next.
  - 5. A join never shifts a scene's balance between its parts.
  - 6. The app never shows a user a mark at a join and never says a scene is looping.
  - 7. A scene's join is the same at every pass and never drifts with the session's length.
- **Data:** scene.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio graph.
- **Dependencies:** AMB-10800.
- **Acceptance:**
  - [ ] Overlap covers an uneven join.
  - [ ] No added sound.
  - [ ] No volume dip.
  - [ ] Balance unchanged.
  - [ ] Join identical at every pass.
- **Test plan:** device check of a scene with an uneven end, unit (join points across passes).
- **Sources:** our design.
- **Baseline:** `[ ]` no loop point or join exists.
- **Arabic and RTL:** Direction independent.

### AMB-10802 A scene that changes scene mid-session

- **Parent / sub-features:** child of AMB-10800, children AMB-10802.1 (the change), AMB-10802.2 (the old scene), AMB-10802.3 (limits)
- **What it does:** Keeps a scene change from carrying the old scene's pass position or its sound into the new one.
- **Rules and edge cases:**
  - 1. A new scene starts at its own beginning, and the app never resumes a scene where the user last left it.
  - 2. The old scene stops when the new one starts, and the app never plays both at once, on the rule in AMB-10304.
  - 3. The change takes a moment rather than cutting, and the app never fades the old scene out over more than a second.
  - 4. The new scene plays at its own volume, on the rule in AMB-9601.
  - 5. The app never keeps the old scene's sound in memory after the change, on the rule in AMB-10401.
  - 6. The session's clock keeps running across the change.
  - 7. The app never records a scene change in the session's record, and the record names the scene the session ended with.
- **Data:** session, scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** audio graph, session state.
- **Dependencies:** AMB-10800.
- **Acceptance:**
  - [ ] New scene from its beginning.
  - [ ] One scene at a time.
  - [ ] Short crossfade only.
  - [ ] New scene's own volume.
  - [ ] Record names the last scene.
- **Test plan:** device check of three changes in one session, unit (record's scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene loop and no scene change path exist.
- **Arabic and RTL:** Direction independent.

### AMB-10803 A scene and the device sleeping

- **Parent / sub-features:** child of AMB-10800, children AMB-10803.1 (sleep), AMB-10803.2 (return), AMB-10803.3 (limits)
- **What it does:** Keeps a scene's place sensible when the device sleeps and wakes during a session.
- **Rules and edge cases:**
  - 1. A scene that stops when the device sleeps stays stopped when it wakes, and the app never restarts it on its own.
  - 2. Where the device keeps the sound playing through a sleep, the scene carries on and the app does not restart its pass.
  - 3. The app never counts the time the device slept against the session, and the session's clock follows its start and length, on the rule in AMB-9701.
  - 4. A scene that stopped while the device slept shows no line on waking and no notice.
  - 5. The app never asks the user to restart the scene and never offers a control on waking.
  - 6. A user may choose the scene again, and the app starts it from its beginning, on the rule in AMB-10802.
  - 7. The app keeps no record of a device sleeping and sends nothing about it anywhere.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio graph.
- **Dependencies:** AMB-10800.
- **Acceptance:**
  - [ ] No restart on waking.
  - [ ] No pass restart when sound continues.
  - [ ] Clock follows start and length.
  - [ ] Nothing said on waking.
  - [ ] Nothing recorded about sleep.
- **Test plan:** device checks with the device asleep and with sound continuing through a lock.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene loop exists to resume.
- **Arabic and RTL:** Direction independent.

### AMB-10804 What a looping scene does not do

- **Parent / sub-features:** child of AMB-10800, children AMB-10804.1 (no change over time), AMB-10804.2 (no layers), AMB-10804.3 (limits)
- **What it does:** Keeps a long scene the same sound from its first minute to its last.
- **Rules and edge cases:**
  - 1. A scene sounds the same in its tenth pass as in its first, and the app never changes it as a session runs.
  - 2. The app never adds a layer over time and never brings a part in after a while.
  - 3. The app never varies a scene from day to day and never picks a variation.
  - 4. The app never stops a scene before the session ends, unless the user stops it or the device does.
  - 5. No copy says a scene adapts, evolves or follows a user's state.
  - 6. The app never measures a user's session to change a scene, on the rule in AMB-9904.
  - 7. The help states in one sentence that a scene repeats for as long as the session or break runs.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10800.
- **Acceptance:**
  - [ ] Same sound at every pass.
  - [ ] No layers.
  - [ ] No variation.
  - [ ] No adaptive claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no variation path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene loop exists.
- **Arabic and RTL:** The sentence is translated.
