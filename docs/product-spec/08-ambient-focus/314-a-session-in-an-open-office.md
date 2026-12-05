# 08.314 Ambient focus: a session in an open office

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in a library is AMB-29700, a session at a desk with a second screen is AMB-29800, and the audio graph lives in `apps/web/src/lib/audio-graph.ts`.

### AMB-31400 A session in an open office

- **Parent / sub-features:** child of AMB-29800, children AMB-31400.1 (the office), AMB-31400.2 (the listener), AMB-31400.3 (limits)
- **What it does:** Plays a scene at a low volume through earphones in an open office, and never plays it out loud where others sit.
- **Rules and edge cases:**
  - 1. A session in an open office plays through earphones at the user's own volume, on the rule in AMB-29800.
  - 2. The app never plays a scene out loud where others sit without the user's own choice, on the rule in AMB-31404.
  - 3. A user who starts a session in an office sees one plain line about earphones, on the rule in AMB-31400.
  - 4. The app never turns the phone's own speaker on for a scene, on the rule in AMB-31400.
  - 5. A user who takes an earphone out hears the scene in one ear only, on the rule in AMB-27100.
  - 6. The app never counts an office as a quiet room, on the rule in AMB-31404.
  - 7. A user who moves to a meeting room sees the session carry on, on the rule in AMB-31402.
- **Data:** the session's own output and volume.
- **API and events:** none.
- **UI:** the player; states: at a desk.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-29800.
- **Acceptance:**
  - [ ] Earphones used.
  - [ ] No speaker on its own.
  - [ ] Line shown.
  - [ ] One ear works.
  - [ ] Carries on in another room.
- **Test plan:** unit (office path), manual script (play a session at a desk with earphones).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds the session's own output at commit 37105ab and no rule covers a session in an open office.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31401 A colleague who talks over the scene

- **Parent / sub-features:** child of AMB-31400, children AMB-31401.1 (the talking), AMB-31401.2 (the listener), AMB-31401.3 (limits)
- **What it does:** Pauses a scene when the user takes an earphone out to talk, and never plays it into the conversation.
- **Rules and edge cases:**
  - 1. A scene pauses when the user takes an earphone out, on the rule in AMB-31400.
  - 2. The app never plays the scene into a conversation, on the rule in AMB-31404.
  - 3. A user who takes an earphone out sees the timer hold, on the rule in AMB-31401.
  - 4. The app never resumes the scene on its own when the earphone goes back in, on the rule in AMB-31401.
  - 5. A user who resumes by hand hears the scene from where it paused, on the rule in AMB-31400.
  - 6. The app never counts the pause as a break in the record, on the rule in AMB-31404.
  - 7. A user who set the session to keep playing hears it carry on, on the rule in AMB-30101.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: paused to talk.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31400.
- **Acceptance:**
  - [ ] Pauses on removal.
  - [ ] Nothing into the talk.
  - [ ] Timer holds.
  - [ ] No auto resume.
  - [ ] Setting honoured.
- **Test plan:** unit (pause path), manual script (take an earphone out mid-session and put it back).
- **Sources:** our design.
- **Baseline:** no rule covers a colleague who talks over the scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31402 A session the user carries into a meeting room

- **Parent / sub-features:** child of AMB-31400, children AMB-31402.1 (the move), AMB-31402.2 (the listener), AMB-31402.3 (limits)
- **What it does:** Carries a session into a quieter room at the same volume, and never raises it for the quiet.
- **Rules and edge cases:**
  - 1. A session carried into a meeting room keeps the user's own volume, on the rule in AMB-31400.
  - 2. The app never raises the volume for a quieter room, on the rule in AMB-31404.
  - 3. A user who moves sees the scene carry on without a gap, on the rule in AMB-31402.
  - 4. The app never restarts the timer for a move, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A user who lowers the volume by hand sees it kept, on the rule in AMB-31400.
  - 6. The app never counts a move as a new session, on the rule in AMB-31404.
  - 7. A user who goes back to their desk sees the session as it was, on the rule in AMB-31402.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: moved rooms.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31400.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] No raise.
  - [ ] No gap.
  - [ ] Timer kept.
  - [ ] Same on return.
- **Test plan:** unit (move path), manual script (walk a session into a meeting room).
- **Sources:** our design.
- **Baseline:** no rule covers a session carried into a meeting room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31403 A screen the user shares with the session running

- **Parent / sub-features:** child of AMB-31400, children AMB-31403.1 (the share), AMB-31403.2 (the listener), AMB-31403.3 (limits)
- **What it does:** Keeps a scene out of a shared screen's own sound, and never plays it to the people the user shares with.
- **Rules and edge cases:**
  - 1. A scene does not play into a shared screen's own sound, on the rule in AMB-31400.
  - 2. The app never sends the scene to the people on a share, on the rule in AMB-31404.
  - 3. A user who shares their screen sees one plain line about the scene, on the rule in AMB-31403.
  - 4. The app never pauses the scene for a share, on the rule in AMB-31403.
  - 5. A user who ends the share hears the scene as before, on the rule in AMB-31400.
  - 6. The app never counts a share as a new output, on the rule in AMB-31404.
  - 7. A user who shares again sees the same line once, on the rule in AMB-31403.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the player; states: screen shared.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31400.
- **Acceptance:**
  - [ ] Nothing sent to the share.
  - [ ] Line shown once.
  - [ ] Scene not paused.
  - [ ] Same after the share.
  - [ ] No new output counted.
- **Test plan:** unit (share path), manual script (share a screen during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a screen the user shares with the session running at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31404 What an office never changes

- **Parent / sub-features:** child of AMB-31400, children AMB-31404.1 (the limits), AMB-31404.2 (the listener), AMB-31404.3 (limits)
- **What it does:** Keeps an office a place a session happens, and never a change to the scene, the timer or what others hear.
- **Rules and edge cases:**
  - 1. An office never changes the scene's own layers, on the rule in AMB-31404.
  - 2. An office never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. An office never changes the volume the user set, on the rule in AMB-30300.
  - 4. An office never changes the session's own record, on the rule in AMB-31404.
  - 5. An office never changes what other people hear, on the rule in AMB-31404.
  - 6. An office never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. An office never changes what the app stores about the user, on the rule in AMB-31404.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any office.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31400.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Others hear nothing.
- **Test plan:** unit (no stored change), manual script (play a session at a desk and check the speaker stays off).
- **Sources:** our design.
- **Baseline:** no rule covers what an office never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
