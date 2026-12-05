# 08.277 Ambient focus: a session while the phone's screen is being recorded

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record on a phone is AMB-18001, a scene the user hears through the home's own speakers is AMB-25300, and the app's own output is `apps/web/src/lib/audio-engine.ts`.

### AMB-27700 A session while the phone's screen is being recorded

- **Parent / sub-features:** child of AMB-18001, children AMB-27700.1 (the recording), AMB-27700.2 (the user), AMB-27700.3 (limits)
- **What it does:** Keeps a session running while the phone records its own screen, and never puts the user's own record into the recording unasked.
- **Rules and edge cases:**
  - 1. A session keeps running while the screen is recorded, on the rule in AMB-18001.
  - 2. The app never puts the user's own record into a screen recording on its own, on the rule in AMB-27704.
  - 3. A user who records a session sees the session screen as it is, on the rule in AMB-27700.
  - 4. The app never shows a note the user wrote in a screen recording, on the rule in AMB-27704.
  - 5. A user who records a session and ends it sees the end in the recording, on the rule in AMB-27700.
  - 6. The app never stops a session because the screen is being recorded, on the rule in AMB-27704.
  - 7. A user who records while the phone plays a scene hears the scene in the recording at the same level, on the rule in `apps/web/src/lib/audio-engine.ts`.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: screen recorded.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-18001.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Record not shown unasked.
  - [ ] Session screen as it is.
  - [ ] Notes kept out.
  - [ ] Level kept in the recording.
- **Test plan:** unit (recording path), manual script (record the screen during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a screen being recorded.
- **Arabic and RTL:** Direction independent.

### AMB-27701 A recording that shows the user's own record

- **Parent / sub-features:** child of AMB-27700, children AMB-27701.1 (the shown record), AMB-27701.2 (the user), AMB-27701.3 (limits)
- **What it does:** Tells a user when a screen recording would show their own record, and never hides that from them.
- **Rules and edge cases:**
  - 1. A user who opens the record while recording sees a plain line that it will be recorded, on the rule in AMB-27700.
  - 2. The app never claims the record is hidden from a recording, on the rule in AMB-27704.
  - 3. A user who keeps the record open sees it recorded as it appears, on the rule in AMB-27701.
  - 4. The app never blurs the record without the user asking, on the rule in AMB-27701.
  - 5. A user who closes the record before recording sees it kept out, on the rule in AMB-27700.
  - 6. The app never tells the user what to do about a recording, on the rule in AMB-27704.
  - 7. A user who records a session's own summary sees the figures it shows, on the rule in AMB-15603.
- **Data:** the record and the session's own state.
- **API and events:** none.
- **UI:** the record view; states: recording.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27700.
- **Acceptance:**
  - [ ] Plain line shown.
  - [ ] Nothing claimed hidden.
  - [ ] Record as it appears.
  - [ ] No blur without a word.
  - [ ] Summary figures as shown.
- **Test plan:** unit (record path), manual script (open the record during a screen recording).
- **Sources:** our design.
- **Baseline:** no rule covers a recording that shows the user's own record at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27702 A recording that catches the app's own chime

- **Parent / sub-features:** child of AMB-27700, children AMB-27702.1 (the chime), AMB-27702.2 (the user), AMB-27702.3 (limits)
- **What it does:** Keeps the app's own chime out of a screen recording when the user asked for it to be, and never silences the session to do it.
- **Rules and edge cases:**
  - 1. A user who records with the chime off hears no chime in the recording, on the rule in AMB-27700.
  - 2. The app never silences the scene to keep a chime out, on the rule in AMB-27704.
  - 3. A user who records with the chime on hears it in the recording, on the rule in AMB-27702.
  - 4. The app never changes the phone's own recording settings, on the rule in AMB-27702.
  - 5. A user who turns the chime off for a recording sees the setting only for that session, on the rule in AMB-27700.
  - 6. The app never plays a chime after a session that had it off, on the rule in AMB-27704.
  - 7. A user who records a session on a phone that mixes all sound hears the chime as the phone does, on the rule in AMB-27702.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: chime and recording.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27700.
- **Acceptance:**
  - [ ] Chime off means off in the recording.
  - [ ] Scene not silenced.
  - [ ] Chime on means on.
  - [ ] Phone settings untouched.
  - [ ] Setting only for that session.
- **Test plan:** unit (chime path), manual script (record a session to its end with the chime off).
- **Sources:** our design.
- **Baseline:** no rule covers a recording that catches the app's own chime at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27703 A recording the user stops mid session

- **Parent / sub-features:** child of AMB-27700, children AMB-27703.1 (the stop), AMB-27703.2 (the user), AMB-27703.3 (limits)
- **What it does:** Keeps a session running when a recording stops, and never stops the scene with it.
- **Rules and edge cases:**
  - 1. A session keeps running when a screen recording stops, on the rule in AMB-27700.
  - 2. The app never stops the scene because a recording stopped, on the rule in AMB-27704.
  - 3. A user who stops recording sees the session's own timer unchanged, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. The app never restarts the scene when a recording stops, on the rule in AMB-27703.
  - 5. A user who stops recording and starts again hears the same stretch continue, on the rule in AMB-27700.
  - 6. The app never counts a stopped recording as a pause, on the rule in AMB-27703.
  - 7. A user who stops recording while the phone is in a pocket sees the session unaffected, on the rule in AMB-24500.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: recording stopped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27700.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Timer unchanged.
  - [ ] No restart.
  - [ ] Not a pause.
  - [ ] Pocket case unaffected.
- **Test plan:** unit (stop path), manual script (stop a screen recording mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a recording the user stops mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27704 What a screen recording never changes

- **Parent / sub-features:** child of AMB-27700, children AMB-27704.1 (the limits), AMB-27704.2 (the user), AMB-27704.3 (limits)
- **What it does:** Keeps a recording a thing the phone does, and never a change to the session, the user's own record, or the scene.
- **Rules and edge cases:**
  - 1. A recording never changes the session's own length or its scene, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. A recording never changes the user's own record of listening, on the rule in AMB-15603.
  - 3. A recording never changes the app's own chime setting beyond the session, on the rule in AMB-27702.
  - 4. A recording never changes the phone's own recording settings, on the rule in AMB-27704.
  - 5. A recording never changes another person's own session in the room, on the rule in AMB-22300.
  - 6. A recording never changes the phone's own volume, on the rule in AMB-9600.
  - 7. A recording never changes what the app stores about the user, on the rule in AMB-27704.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any recording.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-27700.
- **Acceptance:**
  - [ ] Session kept.
  - [ ] Record kept.
  - [ ] Chime setting kept.
  - [ ] Phone settings kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (record a session and compare the record and the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a screen recording never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
