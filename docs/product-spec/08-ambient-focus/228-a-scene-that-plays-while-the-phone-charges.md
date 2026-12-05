# 08.228 Ambient focus: a scene that plays while the phone charges

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene is AMB-10600, a scene that keeps playing in the background is AMB-11401, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-22800 A scene that plays while the phone charges

- **Parent / sub-features:** child of AMB-10600, children AMB-22800.1 (the charge), AMB-22800.2 (the user), AMB-22800.3 (limits)
- **What it does:** Lets a user keep a scene playing while the phone charges with its screen off, and never keeps it playing after the phone leaves the charger.
- **Rules and edge cases:**
  - 1. A scene the user set to play while charging keeps playing with the screen off, on the rule in AMB-11401.
  - 2. The app never keeps the scene playing when the phone leaves the charger, on the rule in AMB-22801.
  - 3. The app never starts a scene on its own when the phone is put on a charger.
  - 4. A scene that plays while charging keeps its own layers and their own volumes, on the rule in AMB-10700.
  - 5. The app never shows the user's own battery level in the scene's own screen.
  - 6. A user who picks up the phone finds the scene's own controls where they left them.
  - 7. The app never keeps the phone's own screen awake for a scene, on the rule in AMB-19501.
- **Data:** the user's own scene and the charge state.
- **API and events:** none.
- **UI:** the app; states: charging, not charging.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] Plays while charging.
  - [ ] Stops on unplug.
  - [ ] Never starts on plug.
  - [ ] Layers kept.
  - [ ] Screen stays off.
- **Test plan:** unit (charge state read), manual script (play a scene and unplug the phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the playing scene at commit 37105ab and no rule covers a charge.
- **Arabic and RTL:** Direction independent.

### AMB-22801 A charge that stops before the scene's end

- **Parent / sub-features:** child of AMB-22800, children AMB-22801.1 (the stop), AMB-22801.2 (the user), AMB-22801.3 (limits)
- **What it does:** Fades a scene out when the phone leaves the charger, and never cuts the sound or restarts it when the phone goes back on.
- **Rules and edge cases:**
  - 1. A phone that leaves the charger fades the scene out over its own short length and the app never cuts it, on the rule in AMB-11104.
  - 2. The app never restarts the scene when the phone goes back on the charger, on the rule in AMB-22800.
  - 3. A user who plugs the phone back in finds the scene stopped.
  - 4. The app never keeps the scene's own place for a scene the phone ended, on the rule in AMB-22601.
  - 5. A scene that ends because the phone left the charger counts as ended in the user's own history, on the rule in AMB-11100.
  - 6. The app never shows the user a line about the phone leaving the charger.
  - 7. A scene the user stopped by hand before unplugging is already silent and the app never fades it twice.
- **Data:** the user's own scene and the charge state.
- **API and events:** none.
- **UI:** the app; states: unplugged mid scene.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22800.
- **Acceptance:**
  - [ ] Fades out.
  - [ ] No cut.
  - [ ] No restart on replug.
  - [ ] Counted as ended.
  - [ ] No line shown.
- **Test plan:** unit (fade out on unplug), manual script (unplug during a scene and plug back in).
- **Sources:** our design.
- **Baseline:** no rule covers a charge that stops before the scene's end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22802 A scene that plays on a charge pad

- **Parent / sub-features:** child of AMB-22800, children AMB-22802.1 (the pad), AMB-22802.2 (the user), AMB-22802.3 (limits)
- **What it does:** Keeps a scene playing on a phone left on a charge pad, and never treats the pad as a cable it can check.
- **Rules and edge cases:**
  - 1. A phone on a charge pad keeps the scene playing the same way as one on a cable, on the rule in AMB-22800.
  - 2. The app never tells the user which kind of charger the phone is on.
  - 3. The app never stops the scene when the phone's own charge is full.
  - 4. A phone moved off the pad fades the scene out, on the rule in AMB-22801.
  - 5. The app never keeps a scene playing when the phone reports no charge at all.
  - 6. A scene on a charge pad keeps its own layers, on the rule in AMB-10700.
  - 7. The app never asks the user to allow anything for a charge pad it did not ask for a cable, on the rule in AMB-11804.
- **Data:** the user's own scene and the charge state.
- **API and events:** none.
- **UI:** the app; states: pad, cable.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22800.
- **Acceptance:**
  - [ ] Pad treated the same.
  - [ ] Kind not told.
  - [ ] Full charge keeps playing.
  - [ ] Off pad fades out.
  - [ ] No extra ask.
- **Test plan:** unit (charge state only), manual script (play a scene on a charge pad).
- **Sources:** our design.
- **Baseline:** no rule covers a scene on a charge pad at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22803 A scene the user starts charging for

- **Parent / sub-features:** child of AMB-22800, children AMB-22803.1 (the start), AMB-22803.2 (the user), AMB-22803.3 (limits)
- **What it does:** Lets a user start a scene with the charge in mind, and never starts one for them because a phone is charging.
- **Rules and edge cases:**
  - 1. A user who starts a scene while the phone charges gets the scene with its own charge behaviour, on the rule in AMB-22800.
  - 2. The app never starts a scene because the phone is on a charger, on the rule in AMB-22800.
  - 3. The app never offers a scene the user did not open, on the rule in AMB-10600.
  - 4. A user who starts a scene on a low charge sees nothing different from one on a full charge.
  - 5. The app never keeps a scene playing when the phone's own battery is about to run out, on the rule in AMB-12800.
  - 6. A scene started while charging ends the same way as any other, on the rule in AMB-22801.
  - 7. The app never asks the user to confirm a start because of the charge.
- **Data:** the user's own scene and the charge state.
- **API and events:** none.
- **UI:** the app; states: start while charging.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22800.
- **Acceptance:**
  - [ ] Start works.
  - [ ] Never automatic.
  - [ ] Low charge same.
  - [ ] Same end.
  - [ ] No confirm.
- **Test plan:** unit (start path), manual script (start a scene on a phone at low charge).
- **Sources:** our design.
- **Baseline:** no rule covers a scene started while charging at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22804 What a charge never changes

- **Parent / sub-features:** child of AMB-22800, children AMB-22804.1 (the limits), AMB-22804.2 (the user), AMB-22804.3 (limits)
- **What it does:** Keeps the charger a fact about the phone, and never a change to the scene, the user's own history, or another user.
- **Rules and edge cases:**
  - 1. A charge never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A charge never changes the user's own saved scenes.
  - 3. A charge never changes the user's own listening history beyond the time the scene played, on the rule in AMB-11100.
  - 4. A charge never changes the user's own timer, on the rule in AMB-19700.
  - 5. A charge never reaches another user, on the rule in AMB-13502.
  - 6. A charge never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
  - 7. A charge never changes what the app does with the phone's own screen, on the rule in AMB-19501.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any charge.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22800.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] History honest.
  - [ ] Timer untouched.
  - [ ] Screen behaviour unchanged.
- **Test plan:** unit (nothing stored), manual script (play a scene on a charger and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a charge never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
