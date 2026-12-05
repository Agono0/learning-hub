# 08.178 Ambient focus: a scene whose volume is set to nothing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Setting a scene's volume is AMB-9600 and the silent scene is AMB-11600. Volume sits in `packages/core/src/focus-soundscape.ts` and plays through `apps/web/src/lib/audio-engine.ts`.

### AMB-17800 A scene whose volume is set to nothing

- **Parent / sub-features:** child of AMB-9600, children AMB-17800.1 (the scene), AMB-17800.2 (the session), AMB-17800.3 (limits)
- **What it does:** Keeps a scene the user silenced available without playing it.
- **Rules and edge cases:**
  - 1. A scene whose volume the user set to nothing stays in their list and the app never removes it.
  - 2. A session on that scene runs silent and the app never plays it at a low volume instead.
  - 3. The app keeps the scene's own place in the list, on the rule in AMB-13300.
  - 4. The app never shows the scene as the silent scene, on the rule in AMB-11600.
  - 5. The app never shows a line about a silenced scene.
  - 6. The app records the session and its length, on the rule in AMB-4000.
  - 7. A user who raises the scene's volume hears it in the next session.
- **Data:** the user's scene volume.
- **API and events:** none.
- **UI:** the scene list; states: audible, silenced.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-9600, AMB-13300, AMB-11600.
- **Acceptance:**
  - [ ] Scene stays in the list.
  - [ ] Silent session.
  - [ ] Place kept.
  - [ ] Not shown as the silent scene.
  - [ ] Volume applies next session.
- **Test plan:** unit (zero scene volume), manual script (set a scene's volume to nothing and start it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's volume at commit 37105ab and no rule covers a volume set to nothing.
- **Arabic and RTL:** Direction independent.

### AMB-17801 A scene silenced on one device only

- **Parent / sub-features:** child of AMB-17800, children AMB-17801.1 (the device), AMB-17801.2 (the list), AMB-17801.3 (limits)
- **What it does:** Keeps a silenced scene silenced on every device the user opens.
- **Rules and edge cases:**
  - 1. A scene silenced on one device plays silent on the user's other devices too and the app never plays it there.
  - 2. The app keeps each device's own screen showing the scene as silenced.
  - 3. The app never silences a different scene for the user.
  - 4. The app never shows a line about another device.
  - 5. The app keeps the scene's own sound file for when the volume comes back.
  - 6. A session started on a second device while the scene is silenced runs silent, on the rule in AMB-5600.
  - 7. A device that is offline keeps its own setting until it comes back, on the rule in AMB-2300.
- **Data:** the user's scene volume.
- **API and events:** none.
- **UI:** the scene list; states: silenced on two devices.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-17800, AMB-5600, AMB-2300.
- **Acceptance:**
  - [ ] Silent on other devices.
  - [ ] Marked on each.
  - [ ] Other scenes untouched.
  - [ ] Sound file kept.
  - [ ] Offline device keeps its setting.
- **Test plan:** unit (volume sync), manual script (silence a scene on a phone and open the desktop list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene silenced on one device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17802 A scene the user silences during a session

- **Parent / sub-features:** child of AMB-17800, children AMB-17802.1 (the moment), AMB-17802.2 (the session), AMB-17802.3 (limits)
- **What it does:** Keeps a session running when the user silences its scene in the middle.
- **Rules and edge cases:**
  - 1. A scene silenced during a session goes quiet at once and the app never fades it over several seconds.
  - 2. The app keeps the session running and the app never pauses it.
  - 3. The app never ends the session when the sound reaches nothing.
  - 4. The app keeps the session's own length, on the rule in AMB-13600.
  - 5. The app never shows a line about the sound stopping.
  - 6. The app keeps the user's habit day marked, on the rule in AMB-13200.
  - 7. A user who raises the volume again hears the scene at its own place in the sound.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: audible, silenced.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17800, AMB-13600, AMB-13200.
- **Acceptance:**
  - [ ] Goes quiet at once.
  - [ ] Session kept.
  - [ ] Length kept.
  - [ ] Habit day marked.
  - [ ] Sound resumes at its place.
- **Test plan:** unit (volume to nothing mid session), manual script (silence the scene mid session and raise it again).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers silencing a scene mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17803 A silenced scene and the end chime

- **Parent / sub-features:** child of AMB-17800, children AMB-17803.1 (the chime), AMB-17803.2 (the notice), AMB-17803.3 (limits)
- **What it does:** Keeps the end chime at the user's own level when the scene is silent.
- **Rules and edge cases:**
  - 1. A silent scene never makes the end chime louder and the app never raises it to be heard, on the rule in AMB-11100.
  - 2. The app keeps the chime at the user's own setting and the app never silences it for a silent scene.
  - 3. The app shows the end on the screen whether or not the chime sounds.
  - 4. The app never repeats the chime when the scene was silent.
  - 5. The app never shows a line about the chime.
  - 6. The app keeps the user's spoken end notice as they set it, on the rule in AMB-9200.
  - 7. A user who silenced the chime in settings hears nothing and the app never overrides that.
- **Data:** none.
- **API and events:** none.
- **UI:** the session's end screen; states: chime, silent.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17800, AMB-11100, AMB-9200.
- **Acceptance:**
  - [ ] Chime not raised.
  - [ ] Chime not silenced.
  - [ ] End shown on screen.
  - [ ] No repeat chime.
  - [ ] Settings honoured.
- **Test plan:** unit (chime level), manual script (end a silent session and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers the end chime with a silent scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17804 What a silenced scene never does

- **Parent / sub-features:** child of AMB-17800, children AMB-17804.1 (no removal), AMB-17804.2 (no report), AMB-17804.3 (limits)
- **What it does:** Keeps a silenced scene from being removed, played elsewhere or reported.
- **Rules and edge cases:**
  - 1. A silenced scene is never removed from the user's list for being silent.
  - 2. The app never plays a silenced scene through another app or a call.
  - 3. The app never reports which scenes a user silenced.
  - 4. The app never tells a focus partner that a user's session was silent, on the rule in AMB-3600.
  - 5. The app never sets a scene's volume for the user.
  - 6. The app never counts a silent session as a break, on the rule in AMB-11200.
  - 7. The help states in one sentence that a scene can be kept at any volume.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17800, AMB-3600, AMB-11200.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] No sound elsewhere.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (silence a scene and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a silenced scene may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
