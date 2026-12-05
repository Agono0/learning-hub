# 08.366 Ambient focus: a session run with the phone in a pocket

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session run while walking is AMB-35000, a session with one earphone in is AMB-34400, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-36600 A session run with the phone in a pocket

- **Parent / sub-features:** child of AMB-35000, children AMB-36600.1 (the pocket), AMB-36600.2 (the user), AMB-36600.3 (limits)
- **What it does:** Keeps a session playing with the phone in a pocket, and never stops it because the screen is covered.
- **Rules and edge cases:**
  - 1. A session keeps playing with the phone in a pocket, on the rule in AMB-35000.
  - 2. The app never stops a session because the screen is covered, on the rule in AMB-36604.
  - 3. A user who takes the phone out sees the session as it was, on the rule in AMB-36600.
  - 4. The app never changes the sound's own place for the pocket, on the rule in AMB-36600.
  - 5. A user who listens hears the sound without a break, on the rule in AMB-36602.
  - 6. The app never counts the pocket as a pause, on the rule in AMB-36604.
  - 7. A user who walks on sees the time keep counting, on the rule in AMB-36601.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: in a pocket.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-35000.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] Nothing stops.
  - [ ] State kept.
  - [ ] Sound place kept.
  - [ ] Time counts.
- **Test plan:** unit (pocket path), manual script (pocket the phone for ten minutes).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session state at commit 37105ab and no rule covers a phone in a pocket.
- **Arabic and RTL:** Direction independent.

### AMB-36601 A pocket tap the app must not take

- **Parent / sub-features:** child of AMB-36600, children AMB-36601.1 (the tap), AMB-36601.2 (the user), AMB-36601.3 (limits)
- **What it does:** Ignores taps the phone picks up in a pocket, and never ends a session because of one.
- **Rules and edge cases:**
  - 1. A pocket tap does not end a session, on the rule in AMB-35000.
  - 2. The app never takes a tap made against fabric as a command, on the rule in AMB-36604.
  - 3. A user who takes the phone out sees the session still running, on the rule in AMB-36601.
  - 4. The app never changes the session's own clock for a pocket tap, on the rule in AMB-36601.
  - 5. A user who looks sees the same time as before, on the rule in AMB-36600.
  - 6. The app never counts a pocket tap as a pause, on the rule in AMB-36604.
  - 7. A user who does want to end it sees the end work when the phone is out, on the rule in AMB-36601.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: tap ignored.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36600.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No false command.
  - [ ] Clock kept.
  - [ ] End works when out.
  - [ ] Nothing counted.
- **Test plan:** unit (tap path), manual script (press the pocket against a table mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a pocket tap at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36602 A session whose sound the fabric muffles

- **Parent / sub-features:** child of AMB-36600, children AMB-36602.1 (the muffling), AMB-36602.2 (the user), AMB-36602.3 (limits)
- **What it does:** Says plainly that a pocket muffles the phone's own speaker, and never raises the volume to make up for it.
- **Rules and edge cases:**
  - 1. A pocket muffles a phone's own speaker, and the app says so, on the rule in AMB-35000.
  - 2. The app never raises the volume to make up for fabric, on the rule in AMB-36604.
  - 3. A user who reads it sees the plain line once, on the rule in AMB-36602.
  - 4. The app never changes the user's own volume for the line, on the rule in AMB-36602.
  - 5. A user who listens with earphones hears no change, on the rule in AMB-34400.
  - 6. The app never counts the muffling as a fault, on the rule in AMB-36604.
  - 7. A user who takes the phone out sees the line go, on the rule in AMB-36602.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: muffled speaker.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36600.
- **Acceptance:**
  - [ ] Line shown once.
  - [ ] Volume not raised.
  - [ ] Earphones unaffected.
  - [ ] Nothing counted.
  - [ ] Line clears.
- **Test plan:** unit (muffle path), manual script (pocket the phone on speaker).
- **Sources:** our design.
- **Baseline:** no rule covers fabric muffling the speaker at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36603 A session the user checks with the phone still in a pocket

- **Parent / sub-features:** child of AMB-36600, children AMB-36603.1 (the check), AMB-36603.2 (the user), AMB-36603.3 (limits)
- **What it does:** Lets a user hear how much time is left without taking the phone out, and never reads the session's own name aloud in public.
- **Rules and edge cases:**
  - 1. A user hears the time left without taking the phone out, on the rule in AMB-35000.
  - 2. The app never reads a session's own name aloud where others hear, on the rule in AMB-36604.
  - 3. A user who checks hears the minutes in plain words, on the rule in AMB-36603.
  - 4. The app never changes the session's own clock for the check, on the rule in AMB-36603.
  - 5. A user who listens on hears the sound return, on the rule in AMB-36600.
  - 6. The app never counts the check as a pause, on the rule in AMB-36604.
  - 7. A user who turns the spoken check off hears nothing, on the rule in AMB-36603.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the session screen; states: time spoken.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36600.
- **Acceptance:**
  - [ ] Time spoken.
  - [ ] No name read out.
  - [ ] Minutes only.
  - [ ] Clock kept.
  - [ ] Can be turned off.
- **Test plan:** unit (spoken path), manual script (check the time with the phone in a pocket).
- **Sources:** our design.
- **Baseline:** no rule covers checking a session from a pocket at commit 37105ab.
- **Arabic and RTL:** The minutes are spoken in the user's own language.

### AMB-36604 What a pocket never changes

- **Parent / sub-features:** child of AMB-36600, children AMB-36604.1 (the limits), AMB-36604.2 (the user), AMB-36604.3 (limits)
- **What it does:** Keeps a pocket a place the phone sits, and never a change to the session, the sound or the user's history.
- **Rules and edge cases:**
  - 1. A pocket never changes the session's own start time, on the rule in AMB-36604.
  - 2. A pocket never changes the sound's own volume, on the rule in AMB-36604.
  - 3. A pocket never changes the user's own history of sessions, on the rule in AMB-36604.
  - 4. A pocket never changes the next session's own settings, on the rule in AMB-36604.
  - 5. A pocket never changes another device's own session, on the rule in AMB-36604.
  - 6. A pocket never changes the sound's own layers, on the rule in AMB-36604.
  - 7. A pocket never changes the user's own reminders, on the rule in AMB-36604.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any pocket.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36600.
- **Acceptance:**
  - [ ] Start time kept.
  - [ ] Volume kept.
  - [ ] History kept.
  - [ ] Next settings kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (pocket the phone and compare the session).
- **Sources:** our design.
- **Baseline:** no rule covers what a pocket never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
