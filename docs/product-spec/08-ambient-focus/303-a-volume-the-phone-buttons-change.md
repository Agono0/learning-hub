# 08.303 Ambient focus: a volume the phone buttons change

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user plays at a volume they set once is AMB-25900, a scene whose own volume the user sets is AMB-9700, and the audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-30300 A volume the phone buttons change

- **Parent / sub-features:** child of AMB-25900, children AMB-30300.1 (the buttons), AMB-30300.2 (the listener), AMB-30300.3 (limits)
- **What it does:** Follows the phone's own volume buttons during a session, and never fights them with a volume of its own.
- **Rules and edge cases:**
  - 1. A session follows the phone's own volume buttons at once, on the rule in AMB-25900.
  - 2. The app never resets a volume the user changed with the buttons, on the rule in AMB-30304.
  - 3. A user who presses the buttons sees the app's own level match them, on the rule in AMB-30300.
  - 4. The app never shows a volume scale of its own beside the phone's, on the rule in AMB-30300.
  - 5. A user who presses the buttons during a scene change sees the new level kept, on the rule in AMB-30302.
  - 6. The app never counts a button press as a change to the scene, on the rule in AMB-30304.
  - 7. A user who presses the buttons to silence sees the session keep its place, on the rule in AMB-30300.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: buttons used.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-25900.
- **Acceptance:**
  - [ ] Buttons followed at once.
  - [ ] Nothing reset.
  - [ ] One volume scale.
  - [ ] Level kept across a scene change.
  - [ ] Session keeps its place when silenced.
- **Test plan:** unit (button path), manual script (press the phone's buttons during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` sets the session's own volume at commit 37105ab and no rule covers the phone's own buttons.
- **Arabic and RTL:** Direction independent.

### AMB-30301 A session the phone silences with its own switch

- **Parent / sub-features:** child of AMB-30300, children AMB-30301.1 (the silence switch), AMB-30301.2 (the listener), AMB-30301.3 (limits)
- **What it does:** Says plainly when the phone's own silence switch is keeping a scene quiet, and never turns the switch off for the user.
- **Rules and edge cases:**
  - 1. A session kept quiet by the phone's own switch says so in one plain line, on the rule in AMB-30300.
  - 2. The app never turns the phone's own silence switch off, on the rule in AMB-30304.
  - 3. A user who sees the line can turn the switch off and hear the scene at once, on the rule in AMB-30301.
  - 4. The app never plays a scene louder to get past a silence switch, on the rule in AMB-30301.
  - 5. A user who set a spoken end notice hears it only when the switch is off, on the rule in AMB-9500.
  - 6. The app never counts a silenced session as a missed one, on the rule in AMB-30304.
  - 7. A user who ends a silenced session sees the timer's own length kept, on the rule in AMB-30301.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: silenced by the phone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Switch untouched.
  - [ ] Sound at once when switched off.
  - [ ] Nothing played louder.
  - [ ] Length kept.
- **Test plan:** unit (silence path), manual script (silence the phone and start a session).
- **Sources:** our design.
- **Baseline:** no rule covers a session the phone silences with its own switch at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30302 A volume the user changes while a layer is fading in

- **Parent / sub-features:** child of AMB-30300, children AMB-30302.1 (the fade), AMB-30302.2 (the listener), AMB-30302.3 (limits)
- **What it does:** Applies a volume change during a layer's fade without a jump or a restart, and never fades the layer in again.
- **Rules and edge cases:**
  - 1. A volume change during a fade applies to the layer already fading, on the rule in AMB-30300.
  - 2. The app never restarts a fade for a volume change, on the rule in AMB-30304.
  - 3. A user who changes the volume mid fade hears no jump, on the rule in AMB-30302.
  - 4. The app never skips the rest of the fade, on the rule in AMB-30302.
  - 5. A user who changes the volume twice sees the second level kept, on the rule in AMB-30300.
  - 6. The app never counts a volume change as a layer change, on the rule in AMB-30304.
  - 7. A user who changes the volume during a fade sees the timer untouched, on the rule in AMB-30302.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: fading in.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30300.
- **Acceptance:**
  - [ ] Change applied mid fade.
  - [ ] No restart.
  - [ ] No jump.
  - [ ] Fade completes.
  - [ ] Timer untouched.
- **Test plan:** unit (fade path), manual script (change the volume as a layer fades in).
- **Sources:** our design.
- **Baseline:** no rule covers a volume change during a fade at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30303 A volume the app remembers for the next session

- **Parent / sub-features:** child of AMB-30300, children AMB-30303.1 (the memory), AMB-30303.2 (the listener), AMB-30303.3 (limits)
- **What it does:** Starts the next session at the volume the user last set with the buttons, and never at a louder one the app chose.
- **Rules and edge cases:**
  - 1. A new session starts at the volume the user last set, on the rule in AMB-30300.
  - 2. The app never starts a session louder than the user's own last level, on the rule in AMB-30304.
  - 3. A user who set a very low level sees the next session start there, on the rule in AMB-30303.
  - 4. The app never forgets the user's own level between sessions, on the rule in AMB-30303.
  - 5. A user who plugged in earphones sees the level they set for earphones, on the rule in AMB-30102.
  - 6. The app never counts a remembered level as a preference about music, on the rule in AMB-30304.
  - 7. A user who resets the app sees the phone's own level used, on the rule in AMB-30303.
- **Data:** the user's own last volume.
- **API and events:** none.
- **UI:** the player; states: session start.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30300.
- **Acceptance:**
  - [ ] Last level used.
  - [ ] Never louder.
  - [ ] Low level kept.
  - [ ] Level remembered.
  - [ ] Phone level after a reset.
- **Test plan:** unit (memory path), manual script (set a low level, end, start again).
- **Sources:** our design.
- **Baseline:** no rule covers a volume remembered for the next session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30304 What a button press never changes

- **Parent / sub-features:** child of AMB-30300, children AMB-30304.1 (the limits), AMB-30304.2 (the listener), AMB-30304.3 (limits)
- **What it does:** Keeps a button press a change of level, and never a change to the scene, the timer or the session's own record.
- **Rules and edge cases:**
  - 1. A button press never changes the scene's own layers, on the rule in AMB-30304.
  - 2. A button press never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A button press never changes the scene's own order, on the rule in AMB-29900.
  - 4. A button press never changes the session's own record, on the rule in AMB-30304.
  - 5. A button press never changes the phone's own other sound settings, on the rule in AMB-30304.
  - 6. A button press never turns the app's own microphone on, on the rule in AMB-30304.
  - 7. A button press never changes what the app stores about the user beyond the last level, on the rule in AMB-30304.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any level.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30300.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Order kept.
  - [ ] Other sound settings kept.
  - [ ] Microphone never on.
- **Test plan:** unit (no stored change), manual script (press the buttons ten times and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a button press never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
