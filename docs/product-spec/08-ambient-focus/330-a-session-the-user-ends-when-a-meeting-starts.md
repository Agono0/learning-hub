# 08.330 Ambient focus: a session the user ends when a meeting starts

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user starts from the menu bar is AMB-23200, a session the user hears with the screen off is AMB-32100, and a session's own settings live in `packages/db/src/repos/focus-extras.ts`.

### AMB-33000 A session the user ends when a meeting starts

- **Parent / sub-features:** child of AMB-23200, children AMB-33000.1 (the end time), AMB-33000.2 (the user), AMB-33000.3 (limits)
- **What it does:** Ends a session at the time the user's own calendar shows a meeting, and never reads the calendar without the user turning it on.
- **Rules and edge cases:**
  - 1. A user ties a session's end to their own calendar, on the rule in AMB-23200.
  - 2. The app never reads the user's own calendar unless they turn it on, on the rule in AMB-33004.
  - 3. A user who turns it on sees which meeting will end the session, on the rule in AMB-33000.
  - 4. The app never changes the user's own calendar for a session, on the rule in AMB-33000.
  - 5. A user whose meeting starts sees the session end and its time kept, on the rule in AMB-33002.
  - 6. The app never counts a meeting as a break, on the rule in AMB-33004.
  - 7. A user who turns it off sees sessions run their own length again, on the rule in AMB-33001.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session; states: tied to a meeting.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] Tie works.
  - [ ] Calendar untouched unasked.
  - [ ] Meeting named.
  - [ ] Calendar kept.
  - [ ] Turning off works.
- **Test plan:** unit (calendar path), manual script (tie a session to a meeting and let it start).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own settings at commit 37105ab and no rule covers ending a session at a meeting.
- **Arabic and RTL:** The meeting name reads in the user's own direction.

### AMB-33001 A meeting that moves while a session runs

- **Parent / sub-features:** child of AMB-33000, children AMB-33001.1 (the moved meeting), AMB-33001.2 (the user), AMB-33001.3 (limits)
- **What it does:** Follows a meeting that moves to a later time and never cuts a session short for the old time.
- **Rules and edge cases:**
  - 1. A meeting that moves later moves the session's end with it, on the rule in AMB-23200.
  - 2. The app never ends a session at the meeting's old time, on the rule in AMB-33004.
  - 3. A user who sees the move sees one plain line with the new time, on the rule in AMB-33001.
  - 4. The app never changes the user's own meeting for a session, on the rule in AMB-33001.
  - 5. A user who ends it early sees the time kept, on the rule in AMB-33000.
  - 6. The app never counts a moved meeting as a cancelled one, on the rule in AMB-33004.
  - 7. A user whose meeting is cancelled sees the session run its own length, on the rule in AMB-33001.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session; states: meeting moved.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] New time used.
  - [ ] Old time not used.
  - [ ] Line shown.
  - [ ] Meeting kept.
  - [ ] Cancelled means own length.
- **Test plan:** unit (move path), manual script (move the meeting during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a meeting that moves while a session runs at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33002 A session that ends as the meeting starts

- **Parent / sub-features:** child of AMB-33000, children AMB-33002.1 (the end), AMB-33002.2 (the user), AMB-33002.3 (limits)
- **What it does:** Ends a session as the meeting starts with a short fade, and never makes a sound that carries into the meeting.
- **Rules and edge cases:**
  - 1. A session ends as the meeting starts, on the rule in AMB-23200.
  - 2. The app never makes a sound that carries into the meeting, on the rule in AMB-33004.
  - 3. A user who hears it hears the sound fade in a moment, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. The app never changes the user's own volume for the fade, on the rule in AMB-33002.
  - 5. A user who looks sees the session ended and its own time kept, on the rule in AMB-33000.
  - 6. The app never counts a meeting as a finished session, on the rule in AMB-33004.
  - 7. A user who comes back after the meeting sees a clean start, on the rule in AMB-33002.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: ended for a meeting.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] Nothing carries in.
  - [ ] Short fade.
  - [ ] Volume kept.
  - [ ] Clean start after.
- **Test plan:** unit (end path), manual script (let a session end as a meeting starts).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends as the meeting starts at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33003 A meeting the user joins from the same device

- **Parent / sub-features:** child of AMB-33000, children AMB-33003.1 (the join), AMB-33003.2 (the user), AMB-33003.3 (limits)
- **What it does:** Gives the meeting the device's own microphone and speaker when the user joins, and never keeps a session's sound in the way.
- **Rules and edge cases:**
  - 1. A user who joins a meeting from the device gets its own microphone, on the rule in AMB-23200.
  - 2. The app never keeps a session's own sound in the meeting's way, on the rule in AMB-33004.
  - 3. A user who joins sees one plain line that the session ended first, on the rule in AMB-33003.
  - 4. The app never holds the device's own microphone for a session, on the rule in AMB-33003.
  - 5. A user who leaves the meeting sees the app as before, on the rule in AMB-33000.
  - 6. The app never counts a join as a session, on the rule in AMB-33004.
  - 7. A user who starts a session after the meeting hears it work, on the rule in AMB-33003.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: meeting joined.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Microphone free.
  - [ ] No sound in the way.
  - [ ] Line shown.
  - [ ] Nothing held.
  - [ ] Session after works.
- **Test plan:** unit (join path), manual script (join a meeting as a session ends).
- **Sources:** our design.
- **Baseline:** no rule covers a meeting joined from the same device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33004 What a meeting-tied session never changes

- **Parent / sub-features:** child of AMB-33000, children AMB-33004.1 (the limits), AMB-33004.2 (the user), AMB-33004.3 (limits)
- **What it does:** Keeps a meeting a time to stop, and never a change to the user's own calendar, settings or history.
- **Rules and edge cases:**
  - 1. A meeting-tied session never changes the user's own calendar, on the rule in AMB-33004.
  - 2. A meeting-tied session never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A meeting-tied session never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 4. A meeting-tied session never changes the user's own session history, on the rule in AMB-33004.
  - 5. A meeting-tied session never changes another person's own calendar, on the rule in AMB-33004.
  - 6. A meeting-tied session never changes another person's own session, on the rule in AMB-33004.
  - 7. A meeting-tied session never changes what the app stores about the user's own time, on the rule in AMB-33004.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any meeting tie.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Calendar kept.
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] History kept.
  - [ ] Others' calendars kept.
- **Test plan:** unit (no stored change), manual script (tie and untie a session and compare the calendar).
- **Sources:** our design.
- **Baseline:** no rule covers what a meeting-tied session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
