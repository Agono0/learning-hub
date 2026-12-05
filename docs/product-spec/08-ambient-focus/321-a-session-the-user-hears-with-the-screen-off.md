# 08.321 Ambient focus: a session the user hears with the screen off

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user runs with the screen dark is AMB-20400, a sound that keeps playing when the window closes is AMB-21300, and the audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-32100 A session the user hears with the screen off

- **Parent / sub-features:** child of AMB-20400, children AMB-32100.1 (the sound), AMB-32100.2 (the user), AMB-32100.3 (limits)
- **What it does:** Keeps a session's own sound playing while the screen is off, and never runs the session's own timer on a screen that is dark by accident.
- **Rules and edge cases:**
  - 1. A session's sound keeps playing while the screen is off, on the rule in AMB-20400.
  - 2. The app never counts a dark screen as a session the user ended, on the rule in AMB-32104.
  - 3. A user who turns the screen off sees the session keep its own time, on the rule in AMB-32100.
  - 4. The app never changes the user's own volume for a dark screen, on the rule in AMB-32100.
  - 5. A user who turns the screen on sees the session where it stood, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a dark stretch as a break, on the rule in AMB-32104.
  - 7. A user who ends the session from a dark screen sees it stop, on the rule in AMB-32102.
- **Data:** the session's own time and sound.
- **API and events:** none.
- **UI:** the session; states: screen off.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-20400.
- **Acceptance:**
  - [ ] Sound keeps playing.
  - [ ] Time kept.
  - [ ] Volume kept.
  - [ ] Session restored.
  - [ ] Ending works.
- **Test plan:** unit (screen-off path), manual script (start a session and turn the screen off).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` runs the sound's own output at commit 37105ab and no rule covers a session with the screen off.
- **Arabic and RTL:** Direction independent.

### AMB-32101 A sound that stops when the device sleeps

- **Parent / sub-features:** child of AMB-32100, children AMB-32101.1 (the sleep), AMB-32101.2 (the user), AMB-32101.3 (limits)
- **What it does:** Says plainly when the user's device slept through part of a session, and never counts the slept time as focus.
- **Rules and edge cases:**
  - 1. A device that slept during a session says so in one plain line, on the rule in AMB-20400.
  - 2. The app never counts slept time as focus, on the rule in AMB-32104.
  - 3. A user who sees the line sees how long the device slept, on the rule in AMB-32101.
  - 4. The app never adds slept time to the user's own history, on the rule in AMB-32101.
  - 5. A user who comes back sees the session as it stood before the sleep, on the rule in AMB-32100.
  - 6. The app never counts a sleep as a finished session, on the rule in AMB-32104.
  - 7. A user who starts again sees a fresh session, on the rule in AMB-32101.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: device slept.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Slept time not counted.
  - [ ] Length shown.
  - [ ] History clean.
  - [ ] Fresh start works.
- **Test plan:** unit (sleep path), manual script (sleep the device mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a sound that stops when the device sleeps at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32102 A user who ends a session from a dark screen

- **Parent / sub-features:** child of AMB-32100, children AMB-32102.1 (the end), AMB-32102.2 (the user), AMB-32102.3 (limits)
- **What it does:** Lets a user end a session without turning the screen on, and never leaves the sound playing after they said stop.
- **Rules and edge cases:**
  - 1. A user ends a session from a dark screen with the same keys as any end, on the rule in AMB-20400.
  - 2. The app never leaves a sound playing after the user said stop, on the rule in AMB-32104.
  - 3. A user who ends it hears the sound fade in a moment, on the rule in AMB-32102.
  - 4. The app never changes the user's own volume for the fade, on the rule in AMB-32102.
  - 5. A user who turns the screen on later sees the session ended, on the rule in AMB-32100.
  - 6. The app never counts an ended session as a finished one, on the rule in AMB-32104.
  - 7. A user who ends it twice sees one end only, on the rule in AMB-32102.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: ended dark.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-32100.
- **Acceptance:**
  - [ ] Ends without the screen.
  - [ ] Sound stops.
  - [ ] Short fade.
  - [ ] Volume kept.
  - [ ] One end only.
- **Test plan:** unit (dark end path), manual script (end a session with the screen off).
- **Sources:** our design.
- **Baseline:** no rule covers ending a session from a dark screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32103 A session the user hears through headphones

- **Parent / sub-features:** child of AMB-32100, children AMB-32103.1 (the headphones), AMB-32103.2 (the user), AMB-32103.3 (limits)
- **What it does:** Keeps a session's sound in the user's own headphones when they unplug and plug back, and never sends it to a room's speaker unasked.
- **Rules and edge cases:**
  - 1. A session keeps playing when headphones are unplugged and plugged back, on the rule in AMB-20400.
  - 2. The app never sends a session's sound to a room's speaker without the user's yes, on the rule in AMB-32104.
  - 3. A user who unplugs sees one plain line asking where the sound should go, on the rule in AMB-32103.
  - 4. The app never changes the user's own volume on a change of output, on the rule in AMB-32103.
  - 5. A user who picks headphones sees the sound carry on, on the rule in `apps/web/src/lib/audio-graph.ts`.
  - 6. The app never counts a change of output as a break, on the rule in AMB-32104.
  - 7. A user who picks the speaker sees the session carry on in the room, on the rule in AMB-32103.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: output changed.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-32100.
- **Acceptance:**
  - [ ] Sound carries on.
  - [ ] Nothing to a speaker unasked.
  - [ ] Line asks where.
  - [ ] Volume kept.
  - [ ] Break not counted.
- **Test plan:** unit (output path), manual script (unplug headphones mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a session heard through headphones at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32104 What a dark screen never changes

- **Parent / sub-features:** child of AMB-32100, children AMB-32104.1 (the limits), AMB-32104.2 (the user), AMB-32104.3 (limits)
- **What it does:** Keeps a dark screen a way to hear a session, and never a change to the user's own time, sounds or anyone else's session.
- **Rules and edge cases:**
  - 1. A dark screen never changes the user's own session history, on the rule in AMB-32104.
  - 2. A dark screen never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A dark screen never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. A dark screen never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 5. A dark screen never changes another person's own session, on the rule in AMB-32104.
  - 6. A dark screen never changes what the app stores about the user's own time, on the rule in AMB-32104.
  - 7. A dark screen never changes the app's own power settings on the device, on the rule in AMB-32104.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any dark screen.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-32100.
- **Acceptance:**
  - [ ] History kept.
  - [ ] Sound kept.
  - [ ] Volume kept.
  - [ ] Settings kept.
  - [ ] Device settings kept.
- **Test plan:** unit (no stored change), manual script (run a session with the screen off and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a dark screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
