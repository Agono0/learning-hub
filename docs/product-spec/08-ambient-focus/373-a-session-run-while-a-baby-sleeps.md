# 08.373 Ambient focus: a session run while a baby sleeps

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user runs in a library is AMB-35500, a session with one earphone in is AMB-34400, and the sound engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-37300 A session run while a baby sleeps

- **Parent / sub-features:** child of AMB-35500, children AMB-37300.1 (the quiet), AMB-37300.2 (the user), AMB-37300.3 (limits)
- **What it does:** Runs a session at a level that will not wake a baby, and never turns it up when the room goes quiet.
- **Rules and edge cases:**
  - 1. A session runs at a quiet level for a sleeping baby, on the rule in AMB-35500.
  - 2. The app never turns a session up when the room goes quiet, on the rule in AMB-37304.
  - 3. A user who picks it sees the level named, on the rule in AMB-37300.
  - 4. The app never changes the scene's own layers for the level, on the rule in AMB-37300.
  - 5. A user who listens hears a steady low sound, on the rule in AMB-37302.
  - 6. The app never counts the quiet level as a muted session, on the rule in AMB-37304.
  - 7. A user who moves away from the cot turns it up by hand, on the rule in AMB-37301.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: quiet level.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-35500.
- **Acceptance:**
  - [ ] Quiet level.
  - [ ] Nothing raised by itself.
  - [ ] Level named.
  - [ ] Layers kept.
  - [ ] Manual raise works.
- **Test plan:** unit (quiet path), manual script (run a session beside a sleeping baby).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers a level set for a sleeping baby.
- **Arabic and RTL:** Direction independent.

### AMB-37301 A sound that carries through a thin wall

- **Parent / sub-features:** child of AMB-37300, children AMB-37301.1 (the wall), AMB-37301.2 (the user), AMB-37301.3 (limits)
- **What it does:** Says plainly that a sound carries through a thin wall, and never promises a level the next room cannot hear.
- **Rules and edge cases:**
  - 1. A thin wall carries sound, and the app says so plainly, on the rule in AMB-35500.
  - 2. The app never promises a level the next room cannot hear, on the rule in AMB-37304.
  - 3. A user who reads it sees the line once, on the rule in AMB-37301.
  - 4. The app never changes the session's own level for the line, on the rule in AMB-37301.
  - 5. A user who uses earphones hears no change, on the rule in AMB-34400.
  - 6. The app never counts the line as a fault, on the rule in AMB-37304.
  - 7. A user who moves the phone closer to the cot sees the line go, on the rule in AMB-37301.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: thin wall.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37300.
- **Acceptance:**
  - [ ] Line shown once.
  - [ ] No promise made.
  - [ ] Level kept.
  - [ ] Earphones unaffected.
  - [ ] Line clears.
- **Test plan:** unit (wall path), manual script (run a quiet session in a room next to the cot).
- **Sources:** our design.
- **Baseline:** no rule covers a sound carrying through a thin wall at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-37302 A baby monitor that picks up the session

- **Parent / sub-features:** child of AMB-37300, children AMB-37302.1 (the monitor), AMB-37302.2 (the user), AMB-37302.3 (limits)
- **What it does:** Says plainly when a baby monitor is picking up the session, and never turns the session off for it.
- **Rules and edge cases:**
  - 1. A monitor picking up the session is named plainly, on the rule in AMB-35500.
  - 2. The app never turns a session off because a monitor hears it, on the rule in AMB-37304.
  - 3. A user who reads it can lower the level there, on the rule in AMB-37302.
  - 4. The app never changes the monitor's own settings, on the rule in AMB-37302.
  - 5. A user who lowers it hears the monitor go quiet, on the rule in AMB-37300.
  - 6. The app never counts the monitor as a listener, on the rule in AMB-37304.
  - 7. A user who turns the monitor off sees the line go, on the rule in AMB-37302.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: monitor hears it.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37300.
- **Acceptance:**
  - [ ] Named plainly.
  - [ ] Nothing turned off.
  - [ ] Lowering offered.
  - [ ] Monitor settings kept.
  - [ ] Line clears.
- **Test plan:** unit (monitor path), manual script (run a session near a monitor).
- **Sources:** our design.
- **Baseline:** no rule covers a baby monitor picking up a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37303 A session the user pauses to check the baby

- **Parent / sub-features:** child of AMB-37300, children AMB-37303.1 (the check), AMB-37303.2 (the user), AMB-37303.3 (limits)
- **What it does:** Pauses a session while the user checks the baby, and never counts the check as a break in the session.
- **Rules and edge cases:**
  - 1. A user pauses to check the baby, on the rule in AMB-35500.
  - 2. The app never counts the check as a break in the session, on the rule in AMB-37304.
  - 3. A user who pauses sees the session held in plain words, on the rule in AMB-37303.
  - 4. The app never changes the session's own clock for the pause, on the rule in AMB-37303.
  - 5. A user who comes back hears it pick up where it stopped, on the rule in AMB-37300.
  - 6. The app never counts the pause as a finished session, on the rule in AMB-37304.
  - 7. A user who pauses twice sees both holds named, on the rule in AMB-37303.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: held.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37300.
- **Acceptance:**
  - [ ] Pause works.
  - [ ] Nothing counted.
  - [ ] Held state shown.
  - [ ] Clock kept.
  - [ ] Picks up after.
- **Test plan:** unit (check path), manual script (pause, check the cot, come back).
- **Sources:** our design.
- **Baseline:** no rule covers a session paused to check a baby at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37304 What a sleeping baby never changes

- **Parent / sub-features:** child of AMB-37300, children AMB-37304.1 (the limits), AMB-37304.2 (the user), AMB-37304.3 (limits)
- **What it does:** Keeps a sleeping baby a reason for a quiet session, and never a change to the scene, the user's volume or their history.
- **Rules and edge cases:**
  - 1. A sleeping baby never changes the scene's own layers, on the rule in AMB-37304.
  - 2. A sleeping baby never changes the user's own volume, on the rule in AMB-37304.
  - 3. A sleeping baby never changes the session's own length, on the rule in AMB-37304.
  - 4. A sleeping baby never changes the user's own history of sessions, on the rule in AMB-37304.
  - 5. A sleeping baby never changes the phone's own sound settings, on the rule in AMB-37304.
  - 6. A sleeping baby never changes another device's own session, on the rule in AMB-37304.
  - 7. A sleeping baby never changes the user's own reminders, on the rule in AMB-37304.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any quiet session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37300.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Volume kept.
  - [ ] Length kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (run a quiet session and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a sleeping baby never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
