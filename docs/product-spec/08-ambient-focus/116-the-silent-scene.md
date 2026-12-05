# 08.116 Ambient focus: the silent scene

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/focus-soundscape.ts` already carries a `none` preset named Silent Calm with `defaultVolume: 0` in `SOUNDSCAPE_CATALOG`. The scene list is AMB-4000 and a scene's volume is AMB-9600.

### AMB-11600 Choosing the silent scene

- **Parent / sub-features:** child of AMB-4000, children AMB-11600.1 (the choice), AMB-11600.2 (the row), AMB-11600.3 (limits)
- **What it does:** Gives a user a scene that plays nothing, without hiding that it is a choice.
- **Rules and edge cases:**
  - 1. The silent scene sits in the scene list like any other and the app never hides it at the end of the list.
  - 2. Choosing it plays no sound and the app never starts one to fill the silence.
  - 3. The silent scene's row shows its own name and the app never shows a volume control that does nothing.
  - 4. A user who chooses it sees the session screen without a sound row, on the rule in AMB-4000.
  - 5. The app never treats the silent scene as no scene chosen and never shows the app's default scene instead.
  - 6. A session run with it records its own name, on the rule in AMB-9100.
  - 7. The app never plays a chime because the silent scene is on, on the rule in AMB-11100.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Shown in the list.
  - [ ] Plays nothing.
  - [ ] No dead volume control.
  - [ ] No default scene swapped in.
  - [ ] Record keeps the name.
- **Test plan:** unit (chosen scene after selecting silent), check the session screen.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` carries the `none` preset as Silent Calm with `defaultVolume: 0` at commit 37105ab.
- **Arabic and RTL:** The name follows the device's language.

### AMB-11601 The silent scene and the phone's own sound

- **Parent / sub-features:** child of AMB-11600, children AMB-11601.1 (the app's part), AMB-11601.2 (the phone's part), AMB-11601.3 (limits)
- **What it does:** Says plainly that silence here means the app plays nothing and does not mean the phone is quiet.
- **Rules and edge cases:**
  - 1. The silent scene stops the app's own sound and the app never changes the phone's volume or its silent switch.
  - 2. A call or a message from another app still sounds and the app says nothing about it.
  - 3. The app never claims a session is silent and never shows a mute mark.
  - 4. A user whose phone is on silent hears nothing from the app in any scene, and the app never says why.
  - 5. The app never asks for control of the phone's volume.
  - 6. The silent scene never stops another app's sound.
  - 7. The help states in one sentence that the app's own scenes play through the phone's volume like any other sound.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11600.
- **Acceptance:**
  - [ ] App sound only.
  - [ ] Phone settings untouched.
  - [ ] No mute mark.
  - [ ] No volume control asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no volume call leaves the app.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene touches the phone's volume at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### AMB-11602 A scene changed to silent mid session

- **Parent / sub-features:** child of AMB-11600, children AMB-11602.1 (the change), AMB-11602.2 (the record), AMB-11602.3 (limits)
- **What it does:** Stops the sound at once when a user picks the silent scene during a session.
- **Rules and edge cases:**
  - 1. Picking the silent scene during a session stops the sound at once and the app never fades it over time.
  - 2. The session keeps its own time and the app never ends it for the change.
  - 3. The record shows the scene the session ended with and the app never shows both names.
  - 4. The app never restarts the sound when the silent scene is already chosen.
  - 5. A user who picks another scene after the silent one hears it start at its own volume, on the rule in AMB-9600.
  - 6. The app never keeps the old scene's sound in memory and never plays it again by accident.
  - 7. The app never asks whether the user meant to go silent.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-11600.
- **Acceptance:**
  - [ ] Stops at once.
  - [ ] Session continues.
  - [ ] One name in the record.
  - [ ] No restart.
  - [ ] No question.
- **Test plan:** unit (scene change mid session), check the record's name.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` carries the preset list and no rule about a mid session change at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11603 The silent scene on a phone scene list

- **Parent / sub-features:** child of AMB-11600, children AMB-11603.1 (the row), AMB-11603.2 (the tap), AMB-11603.3 (limits)
- **What it does:** Keeps the silent scene's row as easy to reach as any other on a small screen.
- **Rules and edge cases:**
  - 1. The silent scene's row is the same height as every other row and the app never makes it smaller.
  - 2. One tap chooses it and the app never asks for a second.
  - 3. The row's name is cut with a mark where the screen is narrow, on the rule in AMB-11400.
  - 4. The app never puts the silent scene in a menu of its own.
  - 5. The app never reorders the list to move the silent scene to the top.
  - 6. The row shows no sound figure and the app never shows a level for silence.
  - 7. The app never plays a sample when the silent row is tapped and never confirms with a sound.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar, phone.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-11600.
- **Acceptance:**
  - [ ] Same height as others.
  - [ ] One tap.
  - [ ] Name cut, not wrapped.
  - [ ] Not in its own menu.
  - [ ] No sample played.
- **Test plan:** visual check on a narrow phone screen.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene row rule exists for a phone at commit 37105ab.
- **Arabic and RTL:** The row follows the device's direction.

### AMB-11604 What the silent scene never is

- **Parent / sub-features:** child of AMB-11600, children AMB-11604.1 (not a pause), AMB-11604.2 (not a limit), AMB-11604.3 (limits)
- **What it does:** Keeps silence a scene rather than a pause, a mute or a way to save battery.
- **Rules and edge cases:**
  - 1. The silent scene never pauses a session and the app never shows a paused state for it.
  - 2. The app never calls the silent scene muted and never shows a crossed out speaker.
  - 3. The app never offers the silent scene as a way to use less battery.
  - 4. The app never chooses the silent scene for a user and never switches to it on its own.
  - 5. The app never counts how long a user spends in the silent scene.
  - 6. The app never hides the silent scene from a user who has chosen it before.
  - 7. The app never makes the silent scene the default for a new user.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-11600.
- **Acceptance:**
  - [ ] Never a pause.
  - [ ] No mute mark.
  - [ ] No battery claim.
  - [ ] Never chosen for a user.
  - [ ] Not the default.
- **Test plan:** unit (default scene for a new user), visual check of the row.
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` lists `none` first at commit 37105ab and nothing makes it a default.
- **Arabic and RTL:** Direction independent.
