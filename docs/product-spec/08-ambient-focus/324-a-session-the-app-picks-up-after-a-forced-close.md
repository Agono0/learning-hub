# 08.324 Ambient focus: a session the app picks up after a forced close

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the app restores after a crash is AMB-21600, a session the user resumes is AMB-22100, and session records live in `packages/db/src/repos/focus-extras.ts`.

### AMB-32400 A session the app picks up after a forced close

- **Parent / sub-features:** child of AMB-21600, children AMB-32400.1 (the pick up), AMB-32400.2 (the user), AMB-32400.3 (limits)
- **What it does:** Picks a session up where it stood when the system closed the app, and never counts the closed time as focus.
- **Rules and edge cases:**
  - 1. A session the system closed comes back where it stood, on the rule in AMB-21600.
  - 2. The app never counts the closed time as focus, on the rule in AMB-32404.
  - 3. A user who opens the app sees one plain line that the session came back, on the rule in AMB-32400.
  - 4. The app never restarts a session the user had ended, on the rule in AMB-32400.
  - 5. A user who carries on sees the sound resume in a moment, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a picked-up session as a new one, on the rule in AMB-32404.
  - 7. A user who ends it sees the time before the close kept, on the rule in AMB-32402.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: picked up.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-21600.
- **Acceptance:**
  - [ ] Picked up where it stood.
  - [ ] Closed time not counted.
  - [ ] Line shown.
  - [ ] Ended sessions not restarted.
  - [ ] Time kept on end.
- **Test plan:** unit (pick-up path), manual script (force close the app mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds a session's own record at commit 37105ab and no rule covers a forced close.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32401 A session the system closed more than once

- **Parent / sub-features:** child of AMB-32400, children AMB-32401.1 (the repeats), AMB-32401.2 (the user), AMB-32401.3 (limits)
- **What it does:** Keeps one session across several forced closes, and never adds up the closed time twice.
- **Rules and edge cases:**
  - 1. One session survives several forced closes, on the rule in AMB-21600.
  - 2. The app never adds up the closed time twice, on the rule in AMB-32404.
  - 3. A user who sees the session back three times sees one time line, on the rule in AMB-32401.
  - 4. The app never keeps a copy of a session for each close, on the rule in AMB-32401.
  - 5. A user who ends it sees the total time before the closes, on the rule in AMB-32400.
  - 6. The app never counts a repeat close as a broken session, on the rule in AMB-32404.
  - 7. A user who starts a new session sees the old one kept in their history, on the rule in AMB-32401.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: closed twice.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-32400.
- **Acceptance:**
  - [ ] One session across closes.
  - [ ] Closed time counted once.
  - [ ] One time line.
  - [ ] No copies.
  - [ ] Old session in history.
- **Test plan:** unit (repeat path), manual script (force close the app twice in one session).
- **Sources:** our design.
- **Baseline:** no rule covers a session closed more than once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32402 A session the user does not want back

- **Parent / sub-features:** child of AMB-32400, children AMB-32402.1 (the refusal), AMB-32402.2 (the user), AMB-32402.3 (limits)
- **What it does:** Lets a user put away a picked-up session in one tap, and never asks again about that session.
- **Rules and edge cases:**
  - 1. A user puts a picked-up session away in one tap, on the rule in AMB-21600.
  - 2. The app never asks about that session again, on the rule in AMB-32404.
  - 3. A user who puts it away sees the time before the close kept in their history, on the rule in AMB-32402.
  - 4. The app never deletes the time a user already focused, on the rule in AMB-32402.
  - 5. A user who starts a new session sees a clean start, on the rule in AMB-32400.
  - 6. The app never counts a put-away session as a finished one, on the rule in AMB-32404.
  - 7. A user who changes their mind sees the session in their history, on the rule in AMB-32402.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: put away.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-32400.
- **Acceptance:**
  - [ ] One tap to put away.
  - [ ] Never asked again.
  - [ ] Time kept.
  - [ ] Nothing deleted.
  - [ ] Clean new start.
- **Test plan:** unit (refusal path), manual script (put away a picked-up session and reopen the app).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user does not want back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32403 A session picked up after a change of day

- **Parent / sub-features:** child of AMB-32400, children AMB-32403.1 (the next day), AMB-32403.2 (the user), AMB-32403.3 (limits)
- **What it does:** Puts a session the system closed before midnight into the day it started, and never moves its time into the next day.
- **Rules and edge cases:**
  - 1. A session closed before midnight keeps its own day, on the rule in AMB-21600.
  - 2. The app never moves a session's own time into the next day, on the rule in AMB-32404.
  - 3. A user who opens the app the next morning sees the session under the day it started, on the rule in AMB-32403.
  - 4. The app never counts a picked-up session as today's, on the rule in AMB-32403.
  - 5. A user who ends it sees the time added to the day it started, on the rule in AMB-32400.
  - 6. The app never counts a session across midnight as two sessions, on the rule in AMB-32404.
  - 7. A user who looks at the next day sees no time from it, on the rule in AMB-32403.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the history; states: across midnight.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-32400.
- **Acceptance:**
  - [ ] Day kept.
  - [ ] Nothing moved.
  - [ ] Shown under its day.
  - [ ] Not today's.
  - [ ] One session across midnight.
- **Test plan:** unit (day path), manual script (close the app before midnight and open it after).
- **Sources:** our design.
- **Baseline:** no rule covers a session picked up after a change of day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32404 What a forced close never changes

- **Parent / sub-features:** child of AMB-32400, children AMB-32404.1 (the limits), AMB-32404.2 (the user), AMB-32404.3 (limits)
- **What it does:** Keeps a forced close a gap in a session, and never a change to the user's own time, settings or history.
- **Rules and edge cases:**
  - 1. A forced close never changes the time the user already focused, on the rule in AMB-32404.
  - 2. A forced close never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A forced close never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 4. A forced close never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 5. A forced close never changes the app's own stored time for another day, on the rule in AMB-32404.
  - 6. A forced close never changes another person's own session, on the rule in AMB-32404.
  - 7. A forced close never changes what the app stores about the user's own time, on the rule in AMB-32404.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any forced close.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-32400.
- **Acceptance:**
  - [ ] Time kept.
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] Volume kept.
  - [ ] Other days kept.
- **Test plan:** unit (no stored change), manual script (force close the app and compare settings and history).
- **Sources:** our design.
- **Baseline:** no rule covers what a forced close never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
