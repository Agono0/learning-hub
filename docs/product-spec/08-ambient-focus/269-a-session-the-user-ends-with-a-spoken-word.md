# 08.269 Ambient focus: a session the user ends with a spoken word

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene started with a spoken command is AMB-22500, a call takes the audio is AMB-8200, and the session state lives in `packages/core/src/focus-timer.ts`.

### AMB-26900 A session the user ends with a spoken word

- **Parent / sub-features:** child of AMB-22500, children AMB-26900.1 (the word), AMB-26900.2 (the user), AMB-26900.3 (limits)
- **What it does:** Ends a running session when the user says the word they set, and never ends one from a word the app only half heard.
- **Rules and edge cases:**
  - 1. A session ends when the user says the word they set, on the rule in AMB-22500.
  - 2. The app never ends a session from a word it heard only in part, on the rule in AMB-26904.
  - 3. A user who sets a word hears it repeated back once so they know it took, on the rule in AMB-26900.
  - 4. The app never listens for the word while no session runs, on the rule in AMB-26904.
  - 5. A session ended by a word keeps the stretch it ran, on the rule in AMB-15603.
  - 6. The app never counts a spoken end as a pause, on the rule in AMB-26900.
  - 7. A user who says the word twice ends one session and nothing else, on the rule in AMB-26900.
- **Data:** the session's own state and the user's word.
- **API and events:** none.
- **UI:** the session; states: listening for the word, ended by word.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-22500.
- **Acceptance:**
  - [ ] Word ends the session.
  - [ ] Nothing half heard.
  - [ ] Word repeated back once.
  - [ ] No listening without a session.
  - [ ] Stretch kept.
- **Test plan:** unit (word path), manual script (set a word, start a session, and say it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own state at commit 37105ab and no rule covers ending one with a spoken word.
- **Arabic and RTL:** A word in either direction is recognised as the user wrote it, and the repeat back uses the same direction.

### AMB-26901 A word the app hears from the scene itself

- **Parent / sub-features:** child of AMB-26900, children AMB-26901.1 (the false word), AMB-26901.2 (the user), AMB-26901.3 (limits)
- **What it does:** Keeps the app from ending a session on a word that came out of the scene's own sound, and never from another person in the room.
- **Rules and edge cases:**
  - 1. A word inside the scene's own sound never ends a session, on the rule in AMB-26900.
  - 2. The app never ends a session on a word another person in the room says, on the rule in AMB-26904.
  - 3. A user who hears a false end sees the session still running, on the rule in AMB-26901.
  - 4. The app never ends a session from a word in a recording the user plays, on the rule in AMB-26901.
  - 5. A user who speaks the word close to the phone ends the session as usual, on the rule in AMB-26900.
  - 6. The app never ends a session on a word said in a call the phone is on, on the rule in AMB-8200.
  - 7. A user who speaks the word in a noisy room sees the session end or not, with no guess in between, on the rule in AMB-26901.
- **Data:** the session's own state and the user's word.
- **API and events:** none.
- **UI:** the session; states: false word ignored.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-26900.
- **Acceptance:**
  - [ ] Scene sound ignored.
  - [ ] Other voices ignored.
  - [ ] Session still running after a false end.
  - [ ] No guess in a noisy room.
  - [ ] Usual end still works.
- **Test plan:** unit (false word path), manual script (play a scene whose sound holds the word and speak it).
- **Sources:** our design.
- **Baseline:** no rule covers a word the app hears from the scene itself at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26902 A word said while another person is in the room

- **Parent / sub-features:** child of AMB-26900, children AMB-26902.1 (the company), AMB-26902.2 (the user), AMB-26902.3 (limits)
- **What it does:** Tells a user when a spoken end could be heard by someone else in the room, and never hides that from them.
- **Rules and edge cases:**
  - 1. A spoken end works with another person in the room, on the rule in AMB-26900.
  - 2. The app never reads out the user's word when someone else is in the room, on the rule in AMB-26904.
  - 3. A user who sets a word while someone is near sees the plain line that it will be spoken aloud, on the rule in AMB-26902.
  - 4. The app never plays the repeat back through the room's own speakers, on the rule in AMB-25300.
  - 5. A user whose word is said by the other person sees the session end as if they said it, on the rule in AMB-26902.
  - 6. The app never tells the other person what the word is, on the rule in AMB-26904.
  - 7. A user who turns the word off while someone is in the room ends the session by hand, on the rule in AMB-26900.
- **Data:** the session's own state and the user's word.
- **API and events:** none.
- **UI:** the session; states: someone else in the room.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-26900.
- **Acceptance:**
  - [ ] End works with company.
  - [ ] Word not read out.
  - [ ] Plain line shown.
  - [ ] Repeat back stays on the phone.
  - [ ] Nothing told to the other person.
- **Test plan:** unit (company path), manual script (set a word with a second person in the room).
- **Sources:** our design.
- **Baseline:** no rule covers a word said while another person is in the room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26903 A word said while the phone is in a pocket

- **Parent / sub-features:** child of AMB-26900, children AMB-26903.1 (the pocket), AMB-26903.2 (the user), AMB-26903.3 (limits)
- **What it does:** Ends a session from a word said into a phone in a pocket, and never keeps listening when the phone cannot hear clearly.
- **Rules and edge cases:**
  - 1. A word said with the phone in a pocket ends the session, on the rule in AMB-26900.
  - 2. The app never keeps listening after the phone cannot hear clearly, on the rule in AMB-26904.
  - 3. A user who says the word twice from a pocket ends the session once, on the rule in AMB-26903.
  - 4. The app never shows a listening indicator the user cannot see in a pocket, on the rule in AMB-24500.
  - 5. A user who takes the phone out and says the word ends the session as usual, on the rule in AMB-26900.
  - 6. The app never plays a sound in the pocket to confirm the end, on the rule in AMB-26904.
  - 7. A user whose session ended from a pocket word sees the stretch kept, on the rule in AMB-15603.
- **Data:** the session's own state and the user's word.
- **API and events:** none.
- **UI:** the session; states: phone in a pocket.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-26900.
- **Acceptance:**
  - [ ] Pocket word ends it.
  - [ ] Listening stops when unclear.
  - [ ] Once per session.
  - [ ] No confirmation sound.
  - [ ] Stretch kept.
- **Test plan:** unit (pocket path), manual script (say the word with the phone in a pocket).
- **Sources:** our design.
- **Baseline:** no rule covers a word said while the phone is in a pocket at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26904 What a spoken end never changes

- **Parent / sub-features:** child of AMB-26900, children AMB-26904.1 (the limits), AMB-26904.2 (the user), AMB-26904.3 (limits)
- **What it does:** Keeps a spoken end a way to stop a session, and never a change to the scene, the phone's own microphone settings, or the user's record beyond its stretch.
- **Rules and edge cases:**
  - 1. A spoken end never changes the scene or its layers, on the rule in AMB-200.
  - 2. A spoken end never changes the phone's own microphone or assistant settings, on the rule in AMB-26904.
  - 3. A spoken end never changes the user's own record beyond the stretch, on the rule in AMB-15603.
  - 4. A spoken end never changes the user's own word or their default length, on the rule in AMB-26900.
  - 5. A spoken end never changes another person's own session in the room, on the rule in AMB-22300.
  - 6. A spoken end never changes what the app keeps of the user's own voice, on the rule in AMB-26904.
  - 7. A spoken end never changes the phone's own volume, on the rule in AMB-9600.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any spoken end.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-26900.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] Phone settings kept.
  - [ ] Record honest.
  - [ ] Word and length kept.
  - [ ] Nothing of the voice kept.
- **Test plan:** unit (no stored change), manual script (end a session by word and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a spoken end never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
