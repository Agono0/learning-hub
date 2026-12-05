# 08.336 Ambient focus: a session while do not disturb is on

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's own sounds and silent mode are AMB-4700, a session the user hears with the screen off is AMB-32100, and the audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-33600 A session while do not disturb is on

- **Parent / sub-features:** child of AMB-4700, children AMB-33600.1 (the setting), AMB-33600.2 (the user), AMB-33600.3 (limits)
- **What it does:** Runs a session's own sound while the phone's do not disturb is on, and never makes a sound the setting would have stopped.
- **Rules and edge cases:**
  - 1. A session runs its own sound with do not disturb on, on the rule in AMB-4700.
  - 2. The app never makes a sound the setting would have stopped, on the rule in AMB-33604.
  - 3. A user who starts it sees one plain line that the end chime will not sound, on the rule in AMB-33600.
  - 4. The app never changes the user's own do not disturb setting, on the rule in AMB-33600.
  - 5. A user who hears it hears the scene at their own level, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a quiet end as a stopped session, on the rule in AMB-33604.
  - 7. A user who turns it off sees the chime sound again, on the rule in AMB-33602.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: do not disturb.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] Scene plays.
  - [ ] Nothing setting would stop.
  - [ ] Line about the chime.
  - [ ] Setting kept.
  - [ ] Chime back when off.
- **Test plan:** unit (setting path), manual script (run a session with do not disturb on).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` runs the sound's own output at commit 37105ab and no rule covers do not disturb.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33601 A chime the user asks for anyway

- **Parent / sub-features:** child of AMB-33600, children AMB-33601.1 (the chime), AMB-33601.2 (the user), AMB-33601.3 (limits)
- **What it does:** Plays the end chime even with do not disturb on when the user asked for that, and never does it without their yes.
- **Rules and edge cases:**
  - 1. A user asks for the end chime with do not disturb on, on the rule in AMB-4700.
  - 2. The app never plays a chime through the setting without their yes, on the rule in AMB-33604.
  - 3. A user who asks sees one plain line that this session will chime, on the rule in AMB-33601.
  - 4. The app never changes the phone's own setting for the chime, on the rule in AMB-33601.
  - 5. A user who hears it hears the chime they picked, on the rule in AMB-33600.
  - 6. The app never counts a chimed end as a missed one, on the rule in AMB-33604.
  - 7. A user who asks for one session only sees the next session quiet, on the rule in AMB-33601.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: chime allowed.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-33600.
- **Acceptance:**
  - [ ] Chime on ask.
  - [ ] Nothing without a yes.
  - [ ] Line shown.
  - [ ] Setting kept.
  - [ ] One session only.
- **Test plan:** unit (chime path), manual script (ask for a chime with do not disturb on).
- **Sources:** our design.
- **Baseline:** no rule covers a chime asked for despite do not disturb at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33602 A message that arrives while do not disturb is on

- **Parent / sub-features:** child of AMB-33600, children AMB-33602.1 (the message), AMB-33602.2 (the user), AMB-33602.3 (limits)
- **What it does:** Keeps a message quiet during a session, and never shows it over the session's own screen.
- **Rules and edge cases:**
  - 1. A message stays quiet during a session, on the rule in AMB-4700.
  - 2. The app never shows a message over the session's own screen, on the rule in AMB-33604.
  - 3. A user who looks after the session sees the message where it belongs, on the rule in AMB-33602.
  - 4. The app never reads a message's own words aloud, on the rule in AMB-33602.
  - 5. A user who starts a session sees nothing about messages, on the rule in AMB-33600.
  - 6. The app never counts a held message as a missed one, on the rule in AMB-33604.
  - 7. A user who ends the session sees the message as any other, on the rule in AMB-33602.
- **Data:** the session's own screen.
- **API and events:** none.
- **UI:** the session; states: quiet.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own screen.
- **Dependencies:** AMB-33600.
- **Acceptance:**
  - [ ] Message stays quiet.
  - [ ] Nothing over the screen.
  - [ ] Message after.
  - [ ] Nothing read aloud.
  - [ ] Nothing missed.
- **Test plan:** unit (message path), manual script (receive a message during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a message that arrives during a session at commit 37105ab.
- **Arabic and RTL:** Direction follows the message's own text.

### AMB-33603 A session the user ends with do not disturb on

- **Parent / sub-features:** child of AMB-33600, children AMB-33603.1 (the end), AMB-33603.2 (the user), AMB-33603.3 (limits)
- **What it does:** Ends a session with a mark the user can see and no sound, and never leaves the setting changed afterwards.
- **Rules and edge cases:**
  - 1. A session ends with a mark the user can see, on the rule in AMB-4700.
  - 2. The app never leaves the phone's setting changed after a session, on the rule in AMB-33604.
  - 3. A user who looks sees the session ended and its own time, on the rule in AMB-33603.
  - 4. The app never keeps the setting on after the user turned it off, on the rule in AMB-33603.
  - 5. A user who ends it hears nothing at the end, on the rule in AMB-33600.
  - 6. The app never counts a silent end as a lost session, on the rule in AMB-33604.
  - 7. A user who starts another session sees the same setting again, on the rule in AMB-33603.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: ended quiet.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33600.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Setting restored.
  - [ ] Time shown.
  - [ ] Nothing heard.
  - [ ] Setting again next time.
- **Test plan:** unit (end path), manual script (end a session with do not disturb on).
- **Sources:** our design.
- **Baseline:** no rule covers ending a session with do not disturb on at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33604 What do not disturb never changes

- **Parent / sub-features:** child of AMB-33600, children AMB-33604.1 (the limits), AMB-33604.2 (the user), AMB-33604.3 (limits)
- **What it does:** Keeps the setting the phone's own, and never a change to the user's sounds, settings or another person's session.
- **Rules and edge cases:**
  - 1. The setting never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 2. The setting never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. The setting never changes the phone's own do not disturb, on the rule in AMB-33604.
  - 4. The setting never changes the user's own session history, on the rule in AMB-33604.
  - 5. The setting never changes another app's own notifications, on the rule in AMB-33604.
  - 6. The setting never changes another person's own session, on the rule in AMB-33604.
  - 7. The setting never changes what the app stores about the user's own time, on the rule in AMB-33604.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any setting.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-33600.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] Phone setting kept.
  - [ ] History kept.
  - [ ] Other apps kept.
- **Test plan:** unit (no stored change), manual script (run a session with the setting on and compare the phone).
- **Sources:** our design.
- **Baseline:** no rule covers what do not disturb never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
