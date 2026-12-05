# 08.380 Ambient focus: a session beside a colleague talking

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that masks noise from outside is AMB-36800, a session the user runs in a library is AMB-35500, and sound output lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-38000 A session beside a colleague talking

- **Parent / sub-features:** child of AMB-36800, children AMB-38000.1 (the speech), AMB-38000.2 (the user), AMB-38000.3 (limits)
- **What it does:** Runs a scene that covers nearby speech, and never claims to make a voice inaudible.
- **Rules and edge cases:**
  - 1. A scene covers nearby speech, on the rule in AMB-36800.
  - 2. The app never claims to make a voice inaudible, on the rule in AMB-38004.
  - 3. A user who picks one sees it named for speech, on the rule in AMB-38000.
  - 4. The app never changes the scene's own layers for the speech, on the rule in AMB-38000.
  - 5. A user who listens hears the voice less, on the rule in AMB-38002.
  - 6. The app never counts the voice as part of the scene, on the rule in AMB-38004.
  - 7. A user whose colleague stops hears the scene as it was, on the rule in AMB-38001.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: nearby speech.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36800.
- **Acceptance:**
  - [ ] Speech covered.
  - [ ] Nothing claimed silent.
  - [ ] Named for speech.
  - [ ] Layers kept.
  - [ ] Steady when it stops.
- **Test plan:** unit (speech path), manual script (play a scene beside a talking colleague).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers nearby speech.
- **Arabic and RTL:** Direction independent.

### AMB-38001 A colleague who asks the user a question

- **Parent / sub-features:** child of AMB-38000, children AMB-38001.1 (the question), AMB-38001.2 (the user), AMB-38001.3 (limits)
- **What it does:** Lowers a scene when someone speaks to the user, and never leaves the user straining to hear over it.
- **Rules and edge cases:**
  - 1. A scene lowers when someone speaks to the user, on the rule in AMB-36800.
  - 2. The app never leaves the user straining over a scene, on the rule in AMB-38004.
  - 3. A user who hears it sees the lowering named, on the rule in AMB-38001.
  - 4. The app never changes the scene's own layers for the lowering, on the rule in AMB-38001.
  - 5. A user who listens hears the question, on the rule in AMB-38000.
  - 6. The app never counts the lowering as a pause, on the rule in AMB-38004.
  - 7. A user who turns it off hears the scene steady, on the rule in AMB-38001.
- **Data:** the scene's own sound.
- **API and events:** none.
- **UI:** the session screen; states: lowered for a voice.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-38000.
- **Acceptance:**
  - [ ] Lowers.
  - [ ] Nothing strained.
  - [ ] Lowering named.
  - [ ] Layers kept.
  - [ ] Turning it off works.
- **Test plan:** unit (question path), manual script (speak to the user during a scene).
- **Sources:** our design.
- **Baseline:** no rule covers a colleague asking a question over a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38002 A scene the user cannot play at work

- **Parent / sub-features:** child of AMB-38000, children AMB-38002.1 (the rule), AMB-38002.2 (the user), AMB-38002.3 (limits)
- **What it does:** Offers a quiet version for a desk where sound is not allowed, and never plays the loud one there.
- **Rules and edge cases:**
  - 1. A quiet version is offered where sound is not allowed, on the rule in AMB-36800.
  - 2. The app never plays the loud one at such a desk, on the rule in AMB-38004.
  - 3. A user who picks it sees the quiet one named, on the rule in AMB-38002.
  - 4. The app never changes the scene's own layers for the quiet version, on the rule in AMB-38002.
  - 5. A user who listens hears a level that stays at the desk, on the rule in AMB-38000.
  - 6. The app never counts the quiet version as a different scene, on the rule in AMB-38004.
  - 7. A user who moves to a room of their own sees the loud one offered, on the rule in AMB-38002.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: quiet at the desk.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-38000.
- **Acceptance:**
  - [ ] Quiet version offered.
  - [ ] Nothing loud.
  - [ ] Named.
  - [ ] Layers kept.
  - [ ] Loud one later.
- **Test plan:** unit (desk path), manual script (open the scene list at a shared desk).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that cannot be played at work at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38003 A meeting that starts beside the user

- **Parent / sub-features:** child of AMB-38000, children AMB-38003.1 (the meeting), AMB-38003.2 (the user), AMB-38003.3 (limits)
- **What it does:** Says plainly when a meeting starts beside the user, and never keeps playing into it.
- **Rules and edge cases:**
  - 1. A meeting starting beside the user is named plainly, on the rule in AMB-36800.
  - 2. The app never keeps playing into a meeting, on the rule in AMB-38004.
  - 3. A user who looks sees the session paused with its reason, on the rule in AMB-38003.
  - 4. The app never changes the session's own clock for the pause, on the rule in AMB-38003.
  - 5. A user who comes back hears it pick up where it stopped, on the rule in AMB-38000.
  - 6. The app never counts the meeting as a fault, on the rule in AMB-38004.
  - 7. A user who ends it during the meeting sees it stay ended, on the rule in AMB-38003.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: meeting beside.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-38000.
- **Acceptance:**
  - [ ] Named.
  - [ ] Nothing into the meeting.
  - [ ] Reason shown.
  - [ ] Clock kept.
  - [ ] Picks up after.
- **Test plan:** unit (meeting path), manual script (start a meeting beside a running session).
- **Sources:** our design.
- **Baseline:** no rule covers a meeting starting beside the user at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-38004 What nearby speech never changes

- **Parent / sub-features:** child of AMB-38000, children AMB-38004.1 (the limits), AMB-38004.2 (the user), AMB-38004.3 (limits)
- **What it does:** Keeps nearby speech someone else's sound, and never a change to the scene, the user's volume or their history.
- **Rules and edge cases:**
  - 1. Nearby speech never changes the scene's own layers, on the rule in AMB-38004.
  - 2. Nearby speech never changes the user's own volume, on the rule in AMB-33000.
  - 3. Nearby speech never changes the session's own length, on the rule in AMB-38004.
  - 4. Nearby speech never changes the user's own history of sessions, on the rule in AMB-38004.
  - 5. Nearby speech never changes the phone's own sound settings, on the rule in AMB-38004.
  - 6. Nearby speech never changes another device's own session, on the rule in AMB-38004.
  - 7. Nearby speech never changes the user's own reminders, on the rule in AMB-38004.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any speech.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-38000.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Volume kept.
  - [ ] Length kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (play a scene beside speech and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what nearby speech never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
