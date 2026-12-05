# 08.344 Ambient focus: a session the user leaves paused overnight

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session that runs to its end is AMB-33000, the timer is `packages/core/src/focus-timer.ts`, and a session's stored extras are in `packages/db/src/repos/focus-extras.ts`.

### AMB-34400 A session the user leaves paused overnight

- **Parent / sub-features:** child of AMB-33000, children AMB-34400.1 (the overnight pause), AMB-34400.2 (the user), AMB-34400.3 (limits)
- **What it does:** Keeps a paused session as it was until the user comes back, and never runs its timer while they are away.
- **Rules and edge cases:**
  - 1. A paused session keeps its remaining time overnight, on the rule in AMB-33000.
  - 2. The app never runs a paused timer while the user is away, on the rule in AMB-34404.
  - 3. A user who comes back sees the remaining time in plain words, on the rule in AMB-34400.
  - 4. The app never changes the session's own length for the pause, on the rule in AMB-34400.
  - 5. A user who comes back the next day sees the same scene ready, on the rule in AMB-34402.
  - 6. The app never counts the overnight hours as session time, on the rule in AMB-34404.
  - 7. A user who gives up on it sees it end as any other, on the rule in AMB-34401.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused overnight.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Remaining time kept.
  - [ ] Timer stopped.
  - [ ] Time shown.
  - [ ] Length kept.
  - [ ] Scene ready.
- **Test plan:** unit (pause path), manual script (pause a session and open the app the next day).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` stores session extras at commit 37105ab and no rule covers a pause that lasts overnight.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-34401 A paused session the user ends the next day

- **Parent / sub-features:** child of AMB-34400, children AMB-34401.1 (the end), AMB-34401.2 (the user), AMB-34401.3 (limits)
- **What it does:** Ends a session the user gives up on and keeps the time they did sit for, and never counts the whole length as done.
- **Rules and edge cases:**
  - 1. A user ends a paused session and keeps the time they sat for, on the rule in AMB-33000.
  - 2. The app never counts a whole length as done when it was not, on the rule in AMB-34404.
  - 3. A user who ends it sees the time they sat in plain words, on the rule in AMB-34401.
  - 4. The app never changes the journal's own record of that time, on the rule in AMB-34401.
  - 5. A user who looks in the journal sees the session with its real time, on the rule in AMB-34400.
  - 6. The app never counts an ended pause as a finished session, on the rule in AMB-34404.
  - 7. A user who starts a fresh session sees it as any other, on the rule in AMB-34401.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: ended after a pause.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34400.
- **Acceptance:**
  - [ ] Real time kept.
  - [ ] Never full length.
  - [ ] Time shown.
  - [ ] Journal kept.
  - [ ] Fresh session works.
- **Test plan:** unit (end path), manual script (pause, come back, end the session).
- **Sources:** our design.
- **Baseline:** no rule covers ending a paused session the next day at commit 37105ab.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-34402 A pause that outlasts the scene's own sound

- **Parent / sub-features:** child of AMB-34400, children AMB-34402.1 (the sound), AMB-34402.2 (the user), AMB-34402.3 (limits)
- **What it does:** Starts a scene's sound again from where it stopped, and never plays a stretch the user missed.
- **Rules and edge cases:**
  - 1. A scene's sound starts again where it stopped, on the rule in AMB-33000.
  - 2. The app never plays a stretch the user missed while away, on the rule in AMB-34404.
  - 3. A user who comes back sees one plain line that the sound carries on, on the rule in AMB-34402.
  - 4. The app never changes the sound's own length for the pause, on the rule in AMB-34402.
  - 5. A user who listens hears the same stretch as before, on the rule in AMB-34400.
  - 6. The app never counts the missed stretch as heard, on the rule in AMB-34404.
  - 7. A user who wants it from the top sees one plain way to do that, on the rule in AMB-34402.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: sound carried on.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34400.
- **Acceptance:**
  - [ ] Carries on.
  - [ ] Nothing missed played.
  - [ ] Line shown.
  - [ ] Length kept.
  - [ ] From the top possible.
- **Test plan:** unit (resume path), manual script (pause mid sound and come back).
- **Sources:** our design.
- **Baseline:** no rule covers a pause that outlasts the scene's own sound at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34403 A paused session on a second device

- **Parent / sub-features:** child of AMB-34400, children AMB-34403.1 (the second device), AMB-34403.2 (the user), AMB-34403.3 (limits)
- **What it does:** Shows a paused session on the user's other device and never lets two devices run it at once.
- **Rules and edge cases:**
  - 1. A paused session shows on the user's other device, on the rule in AMB-33000.
  - 2. The app never lets two devices run one session at once, on the rule in AMB-34404.
  - 3. A user who starts it on the second device sees one plain line that it moved, on the rule in AMB-34403.
  - 4. The app never changes the session's own remaining time for the move, on the rule in AMB-34403.
  - 5. A user who looks at the first device sees it no longer running, on the rule in AMB-34400.
  - 6. The app never counts the move as a second session, on the rule in AMB-34404.
  - 7. A user who pauses again sees the same state on both, on the rule in AMB-34403.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: moved to a device.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-34400.
- **Acceptance:**
  - [ ] Shows on the other device.
  - [ ] One device runs it.
  - [ ] Line shown.
  - [ ] Time kept.
  - [ ] Same state both.
- **Test plan:** unit (second device path), manual script (pause on one device and open another).
- **Sources:** our design.
- **Baseline:** no rule covers a paused session on a second device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34404 What an overnight pause never changes

- **Parent / sub-features:** child of AMB-34400, children AMB-34404.1 (the limits), AMB-34404.2 (the user), AMB-34404.3 (limits)
- **What it does:** Keeps a pause a stopped clock, and never a change to the session's length, its scene or the user's own journal.
- **Rules and edge cases:**
  - 1. A pause never changes the session's own length, on the rule in AMB-34404.
  - 2. A pause never changes the scene's own sounds, on the rule in AMB-34404.
  - 3. A pause never changes the user's own volume, on the rule in AMB-34404.
  - 4. A pause never changes the journal's own record of time already sat, on the rule in AMB-34404.
  - 5. A pause never changes another session's own state, on the rule in AMB-34404.
  - 6. A pause never changes the user's own device settings, on the rule in AMB-34404.
  - 7. A pause never changes a scene the user shared with someone else, on the rule in AMB-34404.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any pause.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-34400.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Sounds kept.
  - [ ] Volume kept.
  - [ ] Journal kept.
  - [ ] Other sessions kept.
- **Test plan:** unit (no stored change), manual script (pause a session and compare it the next day).
- **Sources:** our design.
- **Baseline:** no rule covers what an overnight pause never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
