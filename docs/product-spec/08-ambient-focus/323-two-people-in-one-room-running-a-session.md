# 08.323 Ambient focus: two people in one room running a session

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session a user shares with a friend is AMB-25300, a room where two sessions play together is AMB-26001, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-32300 Two people in one room running a session

- **Parent / sub-features:** child of AMB-25300, children AMB-32300.1 (the pair), AMB-32300.2 (the user), AMB-32300.3 (limits)
- **What it does:** Runs one sound in a room for two people on their own timers, and never puts one person's timer in charge of the other's.
- **Rules and edge cases:**
  - 1. Two people in one room run a session with one sound between them, on the rule in AMB-25300.
  - 2. The app never puts one person's timer in charge of the other's, on the rule in AMB-32304.
  - 3. A user who starts it sees both timers in plain words, on the rule in AMB-32300.
  - 4. The app never changes either person's own length, on the rule in AMB-32300.
  - 5. A person who ends early sees the other's timer carry on, on the rule in AMB-32302.
  - 6. The app never counts a room as one person's session, on the rule in AMB-32304.
  - 7. A user who leaves the room sees their own session kept, on the rule in AMB-32301.
- **Data:** each person's own session.
- **API and events:** none.
- **UI:** the session; states: two people.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] One sound, two timers.
  - [ ] Timers separate.
  - [ ] Both shown.
  - [ ] Lengths kept.
  - [ ] Leaving keeps a session.
- **Test plan:** unit (pair path), manual script (run a session with two people in one room).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs one session's own timer at commit 37105ab and no rule covers two people in one room.
- **Arabic and RTL:** Each person's own words read in their direction.

### AMB-32301 A person who joins a room late

- **Parent / sub-features:** child of AMB-32300, children AMB-32301.1 (the late join), AMB-32301.2 (the user), AMB-32301.3 (limits)
- **What it does:** Starts a late joiner's own timer at the moment they join, and never moves their timer to match the room's.
- **Rules and edge cases:**
  - 1. A person who joins late gets a timer that starts when they join, on the rule in AMB-25300.
  - 2. The app never moves a late joiner's timer to match the room's, on the rule in AMB-32304.
  - 3. A late joiner sees how long the room has been going, on the rule in AMB-32301.
  - 4. The app never changes the first person's own timer for a late join, on the rule in AMB-32301.
  - 5. A late joiner who ends sees their own time kept, on the rule in AMB-32300.
  - 6. The app never counts a late join as the room's start, on the rule in AMB-32304.
  - 7. A user who joins two rooms sees each timer kept apart, on the rule in AMB-32301.
- **Data:** each person's own session.
- **API and events:** none.
- **UI:** the session; states: joined late.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-32300.
- **Acceptance:**
  - [ ] Timer starts at join.
  - [ ] Nothing moved.
  - [ ] Room time shown.
  - [ ] First timer kept.
  - [ ] Two rooms kept apart.
- **Test plan:** unit (late join path), manual script (join a room already running).
- **Sources:** our design.
- **Baseline:** no rule covers a person who joins a room late at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32302 A person who leaves the room before the end

- **Parent / sub-features:** child of AMB-32300, children AMB-32302.1 (the leaving), AMB-32302.2 (the user), AMB-32302.3 (limits)
- **What it does:** Ends only the leaving person's session and says nothing to the other about why, and never tells the other person when they left.
- **Rules and edge cases:**
  - 1. A person who leaves ends only their own session, on the rule in AMB-25300.
  - 2. The app never tells the other person when someone left, on the rule in AMB-32304.
  - 3. A user who leaves sees their own time kept, on the rule in AMB-32302.
  - 4. The app never changes the other person's own timer for a leave, on the rule in AMB-32302.
  - 5. A person still in the room sees the sound carry on, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 6. The app never counts a leave as a complaint, on the rule in AMB-32304.
  - 7. A user who comes back sees a fresh timer, on the rule in AMB-32302.
- **Data:** each person's own session.
- **API and events:** none.
- **UI:** the session; states: left.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-32300.
- **Acceptance:**
  - [ ] Only one session ends.
  - [ ] Nothing told to the other.
  - [ ] Time kept.
  - [ ] Sound carries on.
  - [ ] Coming back is fresh.
- **Test plan:** unit (leave path), manual script (leave a room mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a person who leaves a room before the end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32303 A room where one person wants silence

- **Parent / sub-features:** child of AMB-32300, children AMB-32303.1 (the silence), AMB-32303.2 (the user), AMB-32303.3 (limits)
- **What it does:** Lets one person in a room run their own session in silence while the other hears the sound, and never forces either.
- **Rules and edge cases:**
  - 1. One person in a room can run their own session in silence, on the rule in AMB-25300.
  - 2. The app never forces the sound on the person who wants silence, on the rule in AMB-32304.
  - 3. A user who picks silence sees one plain line that the other still hears sound, on the rule in AMB-32303.
  - 4. The app never changes the other person's own sound for that choice, on the rule in AMB-32303.
  - 5. A person in silence sees their own timer run the same, on the rule in AMB-32300.
  - 6. The app never counts silence as leaving the room, on the rule in AMB-32304.
  - 7. A user who turns the sound back on sees it join where it stands, on the rule in AMB-32303.
- **Data:** each person's own session.
- **API and events:** none.
- **UI:** the session; states: silent.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the sound's own choice.
- **Dependencies:** AMB-32300.
- **Acceptance:**
  - [ ] Silence possible.
  - [ ] Nothing forced.
  - [ ] Line shown.
  - [ ] Other's sound kept.
  - [ ] Sound back on works.
- **Test plan:** unit (silence path), manual script (one person in silence in a room).
- **Sources:** our design.
- **Baseline:** no rule covers a room where one person wants silence at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32304 What a shared room never changes

- **Parent / sub-features:** child of AMB-32300, children AMB-32304.1 (the limits), AMB-32304.2 (the user), AMB-32304.3 (limits)
- **What it does:** Keeps a room a shared sound, and never a change to either person's own time, settings or history.
- **Rules and edge cases:**
  - 1. A room never changes either person's own session history, on the rule in AMB-32304.
  - 2. A room never changes either person's own settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A room never changes either person's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. A room never changes the other person's own sound choice, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 5. A room never shows one person the other's own history, on the rule in AMB-32304.
  - 6. A room never changes what the app stores about a person's own time, on the rule in AMB-32304.
  - 7. A room never changes a third person's own session, on the rule in AMB-32304.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any room.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-32300.
- **Acceptance:**
  - [ ] Histories kept apart.
  - [ ] Settings kept.
  - [ ] Volume kept.
  - [ ] Sound choices kept.
  - [ ] No history shown.
- **Test plan:** unit (no stored change), manual script (run a room and compare both people's settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a shared room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
