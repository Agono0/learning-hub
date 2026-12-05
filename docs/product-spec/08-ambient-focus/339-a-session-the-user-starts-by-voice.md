# 08.339 Ambient focus: a session the user starts by voice

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user starts from a key press is AMB-32000, a session the user starts from the home screen is AMB-32700, and a session's own settings live in `packages/db/src/repos/focus-extras.ts`.

### AMB-33900 A session the user starts by voice

- **Parent / sub-features:** child of AMB-32000, children AMB-33900.1 (the words), AMB-33900.2 (the user), AMB-33900.3 (limits)
- **What it does:** Starts a session when the user asks for one out loud, and never listens for words it was not asked to hear.
- **Rules and edge cases:**
  - 1. A user starts a session by asking out loud, on the rule in AMB-32000.
  - 2. The app never listens for words it was not asked to hear, on the rule in AMB-33904.
  - 3. A user who asks sees one plain line that the session started, on the rule in AMB-33900.
  - 4. The app never records the user's own voice to start a session, on the rule in AMB-33900.
  - 5. A session started this way runs as any other, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a voice as a session the user set up, on the rule in AMB-33904.
  - 7. A user who asks again during a session sees it end, on the rule in AMB-33902.
- **Data:** the user's own last settings.
- **API and events:** none.
- **UI:** the session; states: started by voice.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-32000.
- **Acceptance:**
  - [ ] Starts on the words.
  - [ ] Nothing else listened for.
  - [ ] Line shown.
  - [ ] Voice not recorded.
  - [ ] Second ask ends it.
- **Test plan:** unit (voice path), manual script (start a session by voice and end it by voice).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own settings at commit 37105ab and no rule covers starting a session by voice.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33901 A voice the app does not catch

- **Parent / sub-features:** child of AMB-33900, children AMB-33901.1 (the miss), AMB-33901.2 (the user), AMB-33901.3 (limits)
- **What it does:** Says plainly when the app did not catch the user's words, and never starts a session on a guess.
- **Rules and edge cases:**
  - 1. A voice the app does not catch says so in one plain line, on the rule in AMB-32000.
  - 2. The app never starts a session on a guess, on the rule in AMB-33904.
  - 3. A user who misses sees one plain way to start it by hand, on the rule in AMB-33901.
  - 4. The app never starts a session from words close to the ones it knows, on the rule in AMB-33901.
  - 5. A user who asks again hears the same plain line, on the rule in AMB-33900.
  - 6. The app never counts a miss as a failed session, on the rule in AMB-33904.
  - 7. A user who starts it by hand sees it run as any other, on the rule in AMB-33901.
- **Data:** the user's own last settings.
- **API and events:** none.
- **UI:** the session; states: not caught.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-33900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing started on a guess.
  - [ ] Hand start offered.
  - [ ] No near words.
  - [ ] Hand start works.
- **Test plan:** unit (miss path), manual script (ask in a noisy room).
- **Sources:** our design.
- **Baseline:** no rule covers a voice the app does not catch at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33902 A voice the app hears from another person

- **Parent / sub-features:** child of AMB-33900, children AMB-33902.1 (the other voice), AMB-33902.2 (the user), AMB-33902.3 (limits)
- **What it does:** Ignores words from someone else in the room, and never starts or ends a session on another person's voice.
- **Rules and edge cases:**
  - 1. Words from another person in the room start nothing, on the rule in AMB-32000.
  - 2. The app never ends a session on another person's voice, on the rule in AMB-33904.
  - 3. A user who hears someone else ask sees nothing happen, on the rule in AMB-33902.
  - 4. The app never records another person's own voice, on the rule in AMB-33902.
  - 5. A user who asks themselves sees the session start, on the rule in AMB-33900.
  - 6. The app never counts another person's words as a command, on the rule in AMB-33904.
  - 7. A user who wants a session to start for everyone in the room asks themselves, on the rule in AMB-33902.
- **Data:** the user's own last settings.
- **API and events:** none.
- **UI:** the session; states: another voice.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-33900.
- **Acceptance:**
  - [ ] Nothing from others.
  - [ ] Nothing ended by others.
  - [ ] Nothing happens.
  - [ ] No voice recorded.
  - [ ] Own ask works.
- **Test plan:** unit (other voice path), manual script (have another person ask in the room).
- **Sources:** our design.
- **Baseline:** no rule covers a voice the app hears from another person at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33903 A voice while the phone is in a pocket

- **Parent / sub-features:** child of AMB-33900, children AMB-33903.1 (the pocket), AMB-33903.2 (the user), AMB-33903.3 (limits)
- **What it does:** Says plainly that the app cannot hear the user from a pocket, and never starts a session on muffled words.
- **Rules and edge cases:**
  - 1. A voice from a pocket says the app cannot hear, on the rule in AMB-32000.
  - 2. The app never starts a session on muffled words, on the rule in AMB-33904.
  - 3. A user who sees the line sees one plain way to start it by hand, on the rule in AMB-33903.
  - 4. The app never keeps listening after a muffled ask, on the rule in AMB-33903.
  - 5. A user who takes the phone out and asks sees the session start, on the rule in AMB-33900.
  - 6. The app never counts a muffled ask as a session, on the rule in AMB-33904.
  - 7. A user who starts it by hand sees the time kept, on the rule in AMB-33903.
- **Data:** the user's own last settings.
- **API and events:** none.
- **UI:** the session; states: in a pocket.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-33900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing on muffled words.
  - [ ] Hand start offered.
  - [ ] Nothing kept listening.
  - [ ] Out of the pocket works.
- **Test plan:** unit (pocket path), manual script (ask with the phone in a pocket).
- **Sources:** our design.
- **Baseline:** no rule covers a voice while the phone is in a pocket at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33904 What a voice start never changes

- **Parent / sub-features:** child of AMB-33900, children AMB-33904.1 (the limits), AMB-33904.2 (the user), AMB-33904.3 (limits)
- **What it does:** Keeps a voice a way to start a session, and never a change to the user's settings, sounds or anyone else's session.
- **Rules and edge cases:**
  - 1. A voice start never changes the user's own last settings, on the rule in AMB-33904.
  - 2. A voice start never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A voice start never changes the user's own session history, on the rule in AMB-33904.
  - 4. A voice start never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 5. A voice start never keeps a recording of the user's own voice, on the rule in AMB-33904.
  - 6. A voice start never changes another person's own session, on the rule in AMB-33904.
  - 7. A voice start never changes what the app stores about the user's own time, on the rule in AMB-33904.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any voice start.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-33900.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] History kept.
  - [ ] Volume kept.
  - [ ] Nothing recorded.
- **Test plan:** unit (no stored change), manual script (start and end a session by voice and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a voice start never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
