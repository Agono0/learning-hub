# 08.104 Ambient focus: the scene list on a phone

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and `apps/web/src/components/SoundscapeBar.tsx`. A scene's volume is AMB-9600; the order of the list is AMB-9000.

### AMB-10300 The scene list on a narrow screen

- **Parent / sub-features:** child of AMB-4000, children AMB-10300.1 (the shape), AMB-10300.2 (choosing), AMB-10300.3 (limits)
- **What it does:** Shows a phone's scene list as a short row of names a thumb can reach.
- **Rules and edge cases:**
  - 1. The scene list draws as one row of names that scrolls sideways, with the chosen scene in view when the list opens.
  - 2. A name is drawn in full where it fits and cut with a mark where it does not, and the app never wraps a name to a second line.
  - 3. A press on a name chooses the scene at once, and the app never opens a second screen for a choice.
  - 4. The row holds at most eight names before it scrolls, and the app never hides the rest behind a more control.
  - 5. The app never draws a picture for a scene and never shows a sound wave beside a name.
  - 6. The chosen scene is marked by its weight and its underline, and the app never marks it with a tick.
  - 7. The row never covers the start control and never sits over the page's own content.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** soundscape, app shell.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] One row, sideways scroll.
  - [ ] Names never wrapped.
  - [ ] One press chooses.
  - [ ] No more control.
  - [ ] Chosen scene in view.
- **Test plan:** device check on a phone with eight scenes, visual check of a long name.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/SoundscapeBar.tsx` draws the scene controls and `packages/core/src/focus-soundscape.ts` holds the scenes; neither sets a narrow screen shape.
- **Arabic and RTL:** The row scrolls the other way on an Arabic device and names read right to left.

### AMB-10301 Choosing a scene with one hand

- **Parent / sub-features:** child of AMB-10300, children AMB-10301.1 (reach), AMB-10301.2 (the press), AMB-10301.3 (limits)
- **What it does:** Keeps the scene list within reach of a thumb while a session runs.
- **Rules and edge cases:**
  - 1. The row sits above the start control and within the lower half of the screen, so a thumb reaches it without moving the hand.
  - 2. A press on a name changes the scene as the session runs, and the app never restarts the session.
  - 3. A sideways swipe on the row moves the row and never changes the scene.
  - 4. A press that lands between two names chooses nothing, and the app never guesses the nearer name.
  - 5. The app never asks the user to confirm a scene change during a session.
  - 6. A name is at least the size of a fingertip in both directions, and the app never packs names closer to fit more.
  - 7. The row's position stays the same as the session runs, so a second press lands where the first did.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** app shell.
- **Dependencies:** AMB-10300.
- **Acceptance:**
  - [ ] Row within thumb reach.
  - [ ] Session not restarted.
  - [ ] Swipe moves the row.
  - [ ] No guess between names.
  - [ ] Position steady.
- **Test plan:** device check one handed during a session, check the session's clock across a change.
- **Sources:** our design.
- **Baseline:** `[ ]` no narrow screen shape exists for the scene bar.
- **Arabic and RTL:** Direction follows the device.

### AMB-10302 The scene list on a phone with a large text setting

- **Parent / sub-features:** child of AMB-10300, children AMB-10302.1 (text size), AMB-10302.2 (cutting), AMB-10302.3 (limits)
- **What it does:** Keeps the scene row usable when the device's text is set large.
- **Rules and edge cases:**
  - 1. A name grows with the device's text setting, and the row grows taller rather than cutting every name to one letter.
  - 2. At the largest setting the row holds three names in view and scrolls for the rest, and the app never shrinks the text to fit more.
  - 3. A name cut with a mark keeps at least a few letters, and the app never cuts a name to a single letter.
  - 4. The row's height follows its names, and the app never sets a fixed height that would clip them.
  - 5. The start control keeps its size and stays below the row, and the app never moves it off screen to make room.
  - 6. The app never asks the user to change their text setting to fit the row.
  - 7. A scene's name is the app's own and never a user's words, so no name is ever cut to nothing.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** app shell.
- **Dependencies:** AMB-10300.
- **Acceptance:**
  - [ ] Row grows with text.
  - [ ] Three names at the largest setting.
  - [ ] Never a single letter.
  - [ ] No fixed height.
  - [ ] Start control stays.
- **Test plan:** device check at the largest text setting, visual check of the row and the start control.
- **Sources:** our design.
- **Baseline:** `[ ]` no narrow screen shape exists for the scene bar.
- **Arabic and RTL:** Direction follows the device.

### AMB-10303 A scene list that does not fit at all

- **Parent / sub-features:** child of AMB-10300, children AMB-10303.1 (one scene), AMB-10303.2 (many), AMB-10303.3 (limits)
- **What it does:** Keeps the row sensible when the app ships one scene or a great many.
- **Rules and edge cases:**
  - 1. Where the app ships one scene, the row shows that name and no scroll, and the app draws no arrows.
  - 2. Where the row holds more names than fit, it scrolls and shows no count of scenes.
  - 3. The app never puts the names on two rows to fit more, since a second row would cover the page.
  - 4. A scene added later appears at the end of the row, on the rule in AMB-9000, and the app does not move the chosen one.
  - 5. The row never empties itself when a scene is missing, and a missing scene's name stays with a mark.
  - 6. The app never sorts the row by how often a scene was chosen.
  - 7. The row's scroll position resets to the chosen scene each time the session screen opens.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** app shell.
- **Dependencies:** AMB-10300.
- **Acceptance:**
  - [ ] One scene, no arrows.
  - [ ] No count.
  - [ ] One row only.
  - [ ] New scene at the end.
  - [ ] Scroll resets to the chosen scene.
- **Test plan:** unit (row build for one and many scenes), device check of a missing scene.
- **Sources:** our design.
- **Baseline:** `[ ]` no narrow screen shape exists for the scene bar.
- **Arabic and RTL:** Direction follows the device.

### AMB-10304 What the phone scene list does not do

- **Parent / sub-features:** child of AMB-10300, children AMB-10304.1 (no search), AMB-10304.2 (no mixing), AMB-10304.3 (limits)
- **What it does:** Keeps the phone's row a chooser and nothing more.
- **Rules and edge cases:**
  - 1. The row offers no search, no filter and no grouping, since the app's scenes fit in one row.
  - 2. The row never mixes two scenes and offers no control that would play one over another.
  - 3. The app never shows a scene's volume on the row, and the volume stays in the scene panel.
  - 4. The row never opens a scene's own screen from a long press, and a long press does nothing.
  - 5. The app never reorders the row from the row itself.
  - 6. The row never shows a scene's length and never stops a scene on its own.
  - 7. The help states in one sentence that a scene is chosen from one row on a phone.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10300.
- **Acceptance:**
  - [ ] No search or filter.
  - [ ] No mixing.
  - [ ] No volume on the row.
  - [ ] Long press does nothing.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no search or mixing path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no narrow screen shape exists for the scene bar.
- **Arabic and RTL:** The sentence is translated.
