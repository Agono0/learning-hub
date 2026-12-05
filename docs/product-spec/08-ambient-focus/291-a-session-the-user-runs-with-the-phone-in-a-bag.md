# 08.291 Ambient focus: a session the user runs with the phone in a bag

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session with the phone in a pocket is AMB-24500, a scene the user plays while walking is AMB-28000, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-29100 A session the user runs with the phone in a bag

- **Parent / sub-features:** child of AMB-24500, children AMB-29100.1 (the bag), AMB-29100.2 (the user), AMB-29100.3 (limits)
- **What it does:** Keeps a session going with the phone shut in a bag and its screen covered, and never stops it because the phone cannot see the light.
- **Rules and edge cases:**
  - 1. A session keeps playing with the phone in a bag, on the rule in AMB-24500.
  - 2. The app never stops a session because the phone's own screen is covered, on the rule in AMB-29104.
  - 3. A user who closes the bag hears the scene unchanged, on the rule in AMB-29100.
  - 4. The app never raises the level to get through the bag's own cloth, on the rule in AMB-29104.
  - 5. A user who opens the bag sees the session as it is, on the rule in AMB-26301.
  - 6. The app never counts time in a bag as a pause, on the rule in AMB-29100.
  - 7. A user whose earphones are in the bag hears the scene through them, on the rule in AMB-28300.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: phone in a bag.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-24500.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] Nothing stopped by the cover.
  - [ ] Level unchanged.
  - [ ] Session shown as it is.
  - [ ] Not a pause.
- **Test plan:** unit (bag path), manual script (start a session and zip the phone into a bag).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers the phone in a bag.
- **Arabic and RTL:** Direction independent.

### AMB-29101 A scene the bag muffles

- **Parent / sub-features:** child of AMB-29100, children AMB-29101.1 (the muffled scene), AMB-29101.2 (the user), AMB-29101.3 (limits)
- **What it does:** Says a scene will sound muffled from inside a bag, and never raises it to make up for the cloth.
- **Rules and edge cases:**
  - 1. A scene that will sound muffled says so in one plain line, on the rule in AMB-29100.
  - 2. The app never raises the level to make up for a bag's own cloth, on the rule in AMB-29104.
  - 3. A user who sees the line can use earphones instead, on the rule in AMB-29101.
  - 4. The app never changes the scene's own layers for a muffled room, on the rule in AMB-29101.
  - 5. A user who plays it anyway hears it as the bag allows, on the rule in AMB-29100.
  - 6. The app never counts the line as a warning about the scene, on the rule in AMB-29104.
  - 7. A user who takes the phone out sees the line go, on the rule in AMB-29101.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: muffled.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing raised.
  - [ ] Earphones offered.
  - [ ] Layers kept.
  - [ ] Line goes when out.
- **Test plan:** unit (muffled path), manual script (play a scene inside a closed bag and then outside it).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the bag muffles at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-29102 A session the user starts from inside a bag

- **Parent / sub-features:** child of AMB-29100, children AMB-29102.1 (the start), AMB-29102.2 (the user), AMB-29102.3 (limits)
- **What it does:** Lets a user start a session from the phone's own button with the phone in a bag, and never needs them to open it.
- **Rules and edge cases:**
  - 1. A session starts from the phone's own button with the phone in a bag, on the rule in AMB-27000.
  - 2. The app never needs the user to open the bag to start a session, on the rule in AMB-29104.
  - 3. A user who presses the button hears the scene start within a moment, on the rule in AMB-29102.
  - 4. The app never starts a different scene from the last one through that button, on the rule in AMB-29102.
  - 5. A user who presses twice does not start two sessions, on the rule in AMB-28200.
  - 6. The app never counts a button start as a different kind of session, on the rule in AMB-15603.
  - 7. A user who wants it stopped presses the button again, on the rule in AMB-27000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: started from a bag.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29100.
- **Acceptance:**
  - [ ] Button starts it.
  - [ ] Bag not opened.
  - [ ] Starts within a moment.
  - [ ] Same scene as last.
  - [ ] Two presses, one session.
- **Test plan:** unit (button path), manual script (start a session through a bag with the phone's button).
- **Sources:** our design.
- **Baseline:** no rule covers a session started from inside a bag at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29103 A bag the user's phone reports as a pocket

- **Parent / sub-features:** child of AMB-29100, children AMB-29103.1 (the pocket report), AMB-29103.2 (the user), AMB-29103.3 (limits)
- **What it does:** Ignores the phone's own guess that it is in a pocket, and never pauses a session on that guess.
- **Rules and edge cases:**
  - 1. A phone's own guess about a pocket never pauses a session, on the rule in AMB-29100.
  - 2. The app never trusts the phone's own guess over the user's own start, on the rule in AMB-29104.
  - 3. A user whose phone reports a pocket hears the scene keep playing, on the rule in AMB-29103.
  - 4. The app never counts a pocket report as the user leaving, on the rule in AMB-29103.
  - 5. A user who takes the phone out sees no change, on the rule in AMB-29100.
  - 6. The app never asks the phone for more about where it is, on the rule in AMB-29104.
  - 7. A user who walks with the phone in a coat pocket hears the scene as any other, on the rule in AMB-28000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: pocket reported.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29100.
- **Acceptance:**
  - [ ] No pause from the guess.
  - [ ] User's start trusted.
  - [ ] Scene keeps playing.
  - [ ] Not counted as leaving.
  - [ ] No extra location asked.
- **Test plan:** unit (pocket path), manual script (cover the phone's own sensor during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a bag the phone reports as a pocket at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29104 What a bag never changes

- **Parent / sub-features:** child of AMB-29100, children AMB-29104.1 (the limits), AMB-29104.2 (the user), AMB-29104.3 (limits)
- **What it does:** Keeps a bag a place the phone sits, and never a change to the scene, the session, or the user's own record.
- **Rules and edge cases:**
  - 1. A bag never changes the scene's own layers, on the rule in AMB-200.
  - 2. A bag never changes the level the user set, on the rule in AMB-9600.
  - 3. A bag never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. A bag never changes the user's own record, on the rule in AMB-15603.
  - 5. A bag never changes another person's own session, on the rule in AMB-23600.
  - 6. A bag never changes the app's own default scene, on the rule in AMB-21000.
  - 7. A bag never changes what the app stores about the user, on the rule in AMB-29104.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any bag.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29100.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Level kept.
  - [ ] Length kept.
  - [ ] Record kept.
  - [ ] Default kept.
- **Test plan:** unit (no stored change), manual script (run a session in a bag and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a bag never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
