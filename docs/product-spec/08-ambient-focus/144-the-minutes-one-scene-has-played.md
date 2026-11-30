# 08.144 Ambient focus: the minutes one scene has played

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Scenes come from `packages/core/src/focus-soundscape.ts` and the record is AMB-9100. The week's total is AMB-13700 and the scene list's order is AMB-13300.

### AMB-14400 The minutes a scene has played

- **Parent / sub-features:** child of AMB-9100, children AMB-14400.1 (the number), AMB-14400.2 (the list), AMB-14400.3 (limits)
- **What it does:** Shows how long one scene has played, so a user can see which scene they actually use.
- **Rules and edge cases:**
  - 1. The minutes a scene has played add the sessions that used that scene and the app never counts a session twice.
  - 2. The number is the app's own sum from the record and the app never shows an estimate.
  - 3. The app counts only the minutes a session ran and never counts a paused stretch, on the rule in AMB-13800.
  - 4. A scene the user has never played shows a zero and the app never hides the number.
  - 5. The app writes the number in the form set in AMB-14000 and never in a second form.
  - 6. The app never shows the number for a scene the user hid, on the rule in AMB-14100.
  - 7. The app never shows a line about how the number is made.
- **Data:** sessions.scene_id and sessions.minutes summed per scene; no new table.
- **API and events:** none; the sum is made from the record the app holds.
- **UI:** the scene list; states: scene with minutes, scene with none.
- **Repo placement:** core focus module `packages/core/src/focus-soundscape.ts`, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-9100, AMB-14000, AMB-14100.
- **Acceptance:**
  - [ ] Each session counted once.
  - [ ] Paused minutes left out.
  - [ ] Zero shown for an unused scene.
  - [ ] One written form.
  - [ ] Hidden scene left out.
- **Test plan:** unit (sum per scene), UI (scene list), manual script (compare a hand count with the number).
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` carries each scene's description and volume at commit 37105ab and no played minutes.
- **Arabic and RTL:** The number uses Arabic numerals under the numbers research file and the phrase follows the language's own word order.

### AMB-14401 A scene's minutes across two devices

- **Parent / sub-features:** child of AMB-14400, children AMB-14401.1 (the merge), AMB-14401.2 (a repeat), AMB-14401.3 (limits)
- **What it does:** Keeps a scene's minutes whole when the user ran sessions on a phone and on a computer.
- **Rules and edge cases:**
  - 1. A scene's minutes add sessions from every device the user ran them on and the app never counts one device only.
  - 2. A session that reached the record twice counts once and the app never adds a copy, on the rule in AMB-13702.
  - 3. The app merges by the session's own id and never by its length or its start minute.
  - 4. A device that was offline sends its sessions when it is back online and the app never asks the user to do it.
  - 5. The app never shows a line about two devices.
  - 6. The number on one device matches the number on the other within the app's own delay of a minute, proposal.
  - 7. The app never drops a session that arrived after the scene was hidden.
- **Data:** sessions carry a device id and a session id; the merge keeps one row per session id.
- **API and events:** the app's own sync path writes sessions.
- **UI:** the scene list; states: merged, waiting for a device.
- **Repo placement:** core focus module, db repo for sessions (path unknown).
- **Dependencies:** AMB-14400, AMB-13702.
- **Acceptance:**
  - [ ] Every device counted.
  - [ ] A repeat counts once.
  - [ ] Merge by session id.
  - [ ] No line about devices.
  - [ ] Numbers match across devices.
- **Test plan:** unit (merge two devices), manual script (run one scene on two devices in a week).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross device merge rule exists for a scene's minutes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14402 A scene's minutes in the record's own view

- **Parent / sub-features:** child of AMB-14400, children AMB-14402.1 (the rows), AMB-14402.2 (the order), AMB-14402.3 (limits)
- **What it does:** Puts the scenes a user played in one short list in the record, with the minutes beside each.
- **Rules and edge cases:**
  - 1. A record's view of scenes shows only the scenes the user played and the app never lists the whole catalog.
  - 2. The rows come in the order of the minutes played, largest first, and the app never breaks a tie by name.
  - 3. A tie keeps the order set in AMB-13300 and the app never shuffles it between two opens.
  - 4. The app never shows a chart and never draws the minutes as a bar.
  - 5. The app never shows a scene's minutes as a share of a total.
  - 6. The app never shows a line about the order of the rows.
  - 7. A user who played no scene sees one plain sentence and the app never shows an empty table.
- **Data:** sessions summed per scene for the rows.
- **API and events:** none.
- **UI:** the record screen; states: rows shown, nothing played, a tie.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14400, AMB-13300.
- **Acceptance:**
  - [ ] Only played scenes.
  - [ ] Largest first.
  - [ ] Tie order steady.
  - [ ] No chart.
  - [ ] One sentence when empty.
- **Test plan:** unit (row order with a tie), visual check of the record view, manual script (play two scenes and read the view).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene minutes view exists at commit 37105ab.
- **Arabic and RTL:** The rows follow the page's direction and the minutes line up on the row's own side.

### AMB-14403 A scene's minutes and a scene that was renamed

- **Parent / sub-features:** child of AMB-14400, children AMB-14403.1 (the name), AMB-14403.2 (an old name), AMB-14403.3 (limits)
- **What it does:** Keeps a scene's minutes with the scene when the app changes the scene's name.
- **Rules and edge cases:**
  - 1. A scene the app renamed keeps its minutes and the app never starts the count again.
  - 2. The record keeps the scene's id and the app never keeps the name the scene had when a session ran.
  - 3. A scene the app removed keeps its minutes under the name it last had and the app never drops them.
  - 4. The app never merges two scenes' minutes because their names look alike.
  - 5. A user who renames nothing sees no change and the app never shows a line about a name.
  - 6. The app never shows an old name beside a new one.
  - 7. The app never counts minutes under a name that belongs to no scene.
- **Data:** sessions.scene_id, never the name, for the sum.
- **API and events:** none.
- **UI:** the record screen; states: renamed scene, removed scene.
- **Repo placement:** core focus module, db repo for sessions (path unknown).
- **Dependencies:** AMB-14400, AMB-14402.
- **Acceptance:**
  - [ ] Minutes kept on a rename.
  - [ ] Count by id.
  - [ ] Removed scene keeps its minutes.
  - [ ] No merge by name.
  - [ ] No old name shown.
- **Test plan:** unit (rename a scene and re-sum), manual script (rename a scene the app names, read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene minutes exist at commit 37105ab.
- **Arabic and RTL:** A renamed scene's name follows the page's direction and the app never keeps a Latin name's direction in an Arabic list.

### AMB-14404 What a scene's minutes never do

- **Parent / sub-features:** child of AMB-14400, children AMB-14404.1 (no ranking), AMB-14404.2 (no report), AMB-14404.3 (limits)
- **What it does:** Keeps a scene's minutes a plain number and never a favourite, a recommendation or a measure of the user.
- **Rules and edge cases:**
  - 1. The app never marks the scene with the most minutes as a favourite.
  - 2. The app never recommends a scene because of the minutes it has played.
  - 3. The app never reports a scene's minutes to a service, including the model features.
  - 4. The app never tells another person which scene the user plays most.
  - 5. The app never shows a target for a scene's minutes and never marks one as reached.
  - 6. The app never changes the scene list's order because of the minutes, on the rule in AMB-13300.
  - 7. The help states in one sentence that a scene's minutes are the sum of the sessions that used it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14400, AMB-13300.
- **Acceptance:**
  - [ ] No favourite mark.
  - [ ] No recommendation.
  - [ ] Nothing reported.
  - [ ] No target.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes scene minutes, manual script (play one scene for a week).
- **Sources:** our design.
- **Baseline:** `[ ]` no scene minutes exist at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
