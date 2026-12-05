# 08.369 Ambient focus: a session the user asks about by voice

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session whose end notice is spoken is AMB-34200, the notice's own language is AMB-35400, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-36900 A session the user asks about by voice

- **Parent / sub-features:** child of AMB-34200, children AMB-36900.1 (the question), AMB-36900.2 (the user), AMB-36900.3 (limits)
- **What it does:** Answers a spoken question about the time left, and never answers a question the user did not ask.
- **Rules and edge cases:**
  - 1. A spoken question about the time left gets an answer, on the rule in AMB-34200.
  - 2. The app never answers a question the user did not ask, on the rule in AMB-36904.
  - 3. A user who asks hears the minutes in plain words, on the rule in AMB-36900.
  - 4. The app never changes the session's own clock for the answer, on the rule in AMB-36900.
  - 5. A user who listens on hears the sound return, on the rule in AMB-36902.
  - 6. The app never counts the question as a pause, on the rule in AMB-36904.
  - 7. A user who asks again hears the same session named, on the rule in AMB-36901.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the session screen; states: asked by voice.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Answer given.
  - [ ] Nothing unasked.
  - [ ] Minutes spoken.
  - [ ] Clock kept.
  - [ ] Sound returns.
- **Test plan:** unit (voice path), manual script (ask the time left mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a spoken question about a session.
- **Arabic and RTL:** The answer is spoken in the user's own language.

### AMB-36901 A spoken question the app does not understand

- **Parent / sub-features:** child of AMB-36900, children AMB-36901.1 (the miss), AMB-36901.2 (the user), AMB-36901.3 (limits)
- **What it does:** Says plainly that it did not understand, and never guesses at a command that changes the session.
- **Rules and edge cases:**
  - 1. A question the app does not understand gets a plain line, on the rule in AMB-34200.
  - 2. The app never guesses at a command that changes a session, on the rule in AMB-36904.
  - 3. A user who hears it gets one short line and nothing else, on the rule in AMB-36901.
  - 4. The app never changes the session's own state for a miss, on the rule in AMB-36901.
  - 5. A user who asks in another way hears the answer, on the rule in AMB-36900.
  - 6. The app never counts the miss as a fault in the user, on the rule in AMB-36904.
  - 7. A user who asks in a noisy room sees the line once, on the rule in AMB-36901.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: not understood.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing guessed.
  - [ ] One line only.
  - [ ] State kept.
  - [ ] Another wording works.
- **Test plan:** unit (miss path), manual script (ask a question the app cannot parse).
- **Sources:** our design.
- **Baseline:** no rule covers a spoken question the app does not understand at commit 37105ab.
- **Arabic and RTL:** The line is spoken in the user's own language.

### AMB-36902 A spoken command to end the session

- **Parent / sub-features:** child of AMB-36900, children AMB-36902.1 (the end), AMB-36902.2 (the user), AMB-36902.3 (limits)
- **What it does:** Ends a session when the user says so, and never ends it on a word that only sounds like a command.
- **Rules and edge cases:**
  - 1. A spoken end ends the session, on the rule in AMB-34200.
  - 2. The app never ends a session on a word that only sounds like one, on the rule in AMB-36904.
  - 3. A user who says it hears the end notice, on the rule in AMB-36902.
  - 4. The app never changes the session's own history for the end, on the rule in AMB-36902.
  - 5. A user who looks sees the session finished, on the rule in AMB-36900.
  - 6. The app never counts the end as a pause, on the rule in AMB-36904.
  - 7. A user who speaks in another language sees the same end work, on the rule in AMB-35400.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: ended by voice.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36900.
- **Acceptance:**
  - [ ] End works.
  - [ ] Nothing ended by accident.
  - [ ] Notice heard.
  - [ ] History kept.
  - [ ] Other languages work.
- **Test plan:** unit (end path), manual script (say the end words during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a spoken command to end a session at commit 37105ab.
- **Arabic and RTL:** The notice is spoken in the user's own language.

### AMB-36903 A spoken question in a room with other people

- **Parent / sub-features:** child of AMB-36900, children AMB-36903.1 (the room), AMB-36903.2 (the user), AMB-36903.3 (limits)
- **What it does:** Keeps answers short and quiet when others are near, and never reads the session's own name out to a room.
- **Rules and edge cases:**
  - 1. Answers stay short when others are near, on the rule in AMB-34200.
  - 2. The app never reads a session's own name out to a room, on the rule in AMB-36904.
  - 3. A user who sets it hears only the minutes, on the rule in AMB-36903.
  - 4. The app never changes the session's own sound for the setting, on the rule in AMB-36903.
  - 5. A user who listens on hears the sound return, on the rule in AMB-36900.
  - 6. The app never counts the short answer as a pause, on the rule in AMB-36904.
  - 7. A user who turns it off hears the full answer at home, on the rule in AMB-36903.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the session screen; states: short answers.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36900.
- **Acceptance:**
  - [ ] Answers short.
  - [ ] No name read out.
  - [ ] Minutes only.
  - [ ] Sound kept.
  - [ ] Full answer at home.
- **Test plan:** unit (room path), manual script (ask the time with others in the room).
- **Sources:** our design.
- **Baseline:** no rule covers a spoken question asked in a room with others at commit 37105ab.
- **Arabic and RTL:** The minutes are spoken in the user's own language.

### AMB-36904 What a spoken question never changes

- **Parent / sub-features:** child of AMB-36900, children AMB-36904.1 (the limits), AMB-36904.2 (the user), AMB-36904.3 (limits)
- **What it does:** Keeps a spoken question a question, and never a change to the session's own settings, the sound or the user's history.
- **Rules and edge cases:**
  - 1. A question never changes the session's own length, on the rule in AMB-36904.
  - 2. A question never changes the sound's own volume, on the rule in AMB-36904.
  - 3. A question never changes the session's own sound, on the rule in AMB-36904.
  - 4. A question never changes the user's own history of sessions, on the rule in AMB-36904.
  - 5. A question never changes another device's own session, on the rule in AMB-36904.
  - 6. A question never changes the notice's own language, on the rule in AMB-35400.
  - 7. A question never changes the user's own reminders, on the rule in AMB-36904.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any question.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36900.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] Sound kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (ask three questions and compare the session).
- **Sources:** our design.
- **Baseline:** no rule covers what a spoken question never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
