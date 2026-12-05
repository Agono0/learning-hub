# 08.301 Ambient focus: earphones that run out of battery mid-session

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session with one earphone out is AMB-27100, a session while the screen is recorded is AMB-27700, and the audio graph lives in `apps/web/src/lib/audio-graph.ts`.

### AMB-30100 Earphones that run out of battery mid-session

- **Parent / sub-features:** child of AMB-27100, children AMB-30100.1 (the switch), AMB-30100.2 (the listener), AMB-30100.3 (limits)
- **What it does:** Moves a session to the phone's own speaker when earphones die, and never ends the session or the timer.
- **Rules and edge cases:**
  - 1. A session moves to the phone's own speaker when earphones die, on the rule in AMB-27100.
  - 2. The app never ends a session because an output went away, on the rule in AMB-30104.
  - 3. A user who hears the switch sees one plain line about where the sound went, on the rule in AMB-30100.
  - 4. The app never restarts the timer on an output change, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A user who plugs earphones back in sees the session move back, on the rule in AMB-30102.
  - 6. The app never turns the volume up for a speaker on its own, on the rule in AMB-30104.
  - 7. A user who was in a quiet carrel sees the session pause if they had set it to, on the rule in AMB-30100.
- **Data:** the session's own output and volume.
- **API and events:** none.
- **UI:** the player; states: output changed.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-27100.
- **Acceptance:**
  - [ ] Sound moves to the speaker.
  - [ ] Session not ended.
  - [ ] Line shown.
  - [ ] Timer untouched.
  - [ ] No volume jump.
- **Test plan:** unit (output path), manual script (let earphones die during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds the session's own output at commit 37105ab and no rule covers earphones that die mid-session.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30101 A session the user wants paused when earphones go

- **Parent / sub-features:** child of AMB-30100, children AMB-30101.1 (the setting), AMB-30101.2 (the listener), AMB-30101.3 (limits)
- **What it does:** Pauses a session when earphones go if the user set it to, and never pauses one they set to keep playing.
- **Rules and edge cases:**
  - 1. A user can set a session to pause when earphones go, on the rule in AMB-30100.
  - 2. The app never pauses a session the user set to keep playing, on the rule in AMB-30104.
  - 3. A user who set a pause sees the timer hold where it was, on the rule in AMB-30101.
  - 4. The app never resumes a paused session on its own when earphones return, on the rule in AMB-30101.
  - 5. A user who resumes by hand sees the session carry on at the same point, on the rule in AMB-30100.
  - 6. The app never counts a pause for earphones as a break, on the rule in AMB-30104.
  - 7. A user who changes the setting sees it hold for later sessions, on the rule in AMB-30101.
- **Data:** the user's own setting.
- **API and events:** none.
- **UI:** the player's settings; states: pause chosen.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-30100.
- **Acceptance:**
  - [ ] Pause honoured.
  - [ ] Playing session kept.
  - [ ] Timer holds.
  - [ ] No auto resume.
  - [ ] Setting kept.
- **Test plan:** unit (pause path), manual script (set a pause and unplug earphones).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user wants paused when earphones go at commit 37105ab.
- **Arabic and RTL:** The setting reads in the user's own direction.

### AMB-30102 Earphones that come back mid-session

- **Parent / sub-features:** child of AMB-30100, children AMB-30102.1 (the return), AMB-30102.2 (the listener), AMB-30102.3 (limits)
- **What it does:** Moves a session back to earphones when they return, and never leaves the speaker playing beside them.
- **Rules and edge cases:**
  - 1. A session moves back to earphones when they come back, on the rule in AMB-30100.
  - 2. The app never leaves the speaker playing once earphones are in, on the rule in AMB-30104.
  - 3. A user who hears the return sees the volume they set for earphones again, on the rule in AMB-30102.
  - 4. The app never keeps two outputs playing one scene, on the rule in AMB-30102.
  - 5. A user in a shared room hears no gap in the scene, on the rule in AMB-30100.
  - 6. The app never counts an output return as a new session, on the rule in AMB-30104.
  - 7. A user who unplugs again sees the speaker take over as before, on the rule in AMB-30102.
- **Data:** the session's own output and volume.
- **API and events:** none.
- **UI:** the player; states: earphones back.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-30100.
- **Acceptance:**
  - [ ] Sound back in earphones.
  - [ ] Speaker silent.
  - [ ] Volume restored.
  - [ ] One output only.
  - [ ] No new session.
- **Test plan:** unit (return path), manual script (unplug and replug earphones during a session).
- **Sources:** our design.
- **Baseline:** no rule covers earphones that come back mid-session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30103 A phone call that takes the earphones

- **Parent / sub-features:** child of AMB-30100, children AMB-30103.1 (the call), AMB-30103.2 (the listener), AMB-30103.3 (limits)
- **What it does:** Pauses a scene while a call holds the earphones, and never plays the scene into the call.
- **Rules and edge cases:**
  - 1. A scene pauses while a call holds the earphones, on the rule in AMB-30100.
  - 2. The app never plays the scene into a call, on the rule in AMB-30104.
  - 3. A user who takes a call sees the timer hold for the call's own length, on the rule in AMB-30103.
  - 4. The app never resumes the scene into the call's own speaker, on the rule in AMB-30103.
  - 5. A user who ends the call sees the scene offer to carry on, on the rule in AMB-30100.
  - 6. The app never counts the call as a break in the record, on the rule in AMB-30104.
  - 7. A user who ignores the offer sees the session stay paused, on the rule in AMB-30103.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: on a call.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-30100.
- **Acceptance:**
  - [ ] Scene paused.
  - [ ] Nothing into the call.
  - [ ] Timer holds.
  - [ ] Offer to continue.
  - [ ] Stays paused if ignored.
- **Test plan:** unit (call path), manual script (take a call during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a phone call that takes the earphones at commit 37105ab.
- **Arabic and RTL:** The offer reads in the user's own direction.

### AMB-30104 What an output change never changes

- **Parent / sub-features:** child of AMB-30100, children AMB-30104.1 (the limits), AMB-30104.2 (the listener), AMB-30104.3 (limits)
- **What it does:** Keeps an output change a move of the same sound, and never a change to the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. An output change never changes the scene's own layers, on the rule in AMB-30104.
  - 2. An output change never changes the timer's own length or its remaining time, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. An output change never changes the scene's own order, on the rule in AMB-29900.
  - 4. An output change never changes the volume the user set, on the rule in AMB-30002.
  - 5. An output change never changes the session's own record, on the rule in AMB-30104.
  - 6. An output change never turns the app's own microphone on, on the rule in AMB-30104.
  - 7. An output change never changes what the app stores about the user, on the rule in AMB-30104.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any output.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-30100.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Order kept.
  - [ ] Volume kept.
  - [ ] Microphone never on.
- **Test plan:** unit (no stored change), manual script (switch outputs twice and compare the session's own record).
- **Sources:** our design.
- **Baseline:** no rule covers what an output change never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
