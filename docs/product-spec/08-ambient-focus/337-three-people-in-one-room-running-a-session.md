# 08.337 Ambient focus: three people in one room running a session

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two people in one room running a session is AMB-32300, a session a user shares with a friend is AMB-25300, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-33700 Three people in one room running a session

- **Parent / sub-features:** child of AMB-32300, children AMB-33700.1 (the three), AMB-33700.2 (the user), AMB-33700.3 (limits)
- **What it does:** Runs one sound in a room for three people on their own timers, and never puts one person in charge of the others.
- **Rules and edge cases:**
  - 1. Three people in one room run a session with one sound, on the rule in AMB-32300.
  - 2. The app never puts one person in charge of the others' timers, on the rule in AMB-33704.
  - 3. A user who starts it sees all three timers in plain words, on the rule in AMB-33700.
  - 4. The app never changes any person's own length, on the rule in AMB-33700.
  - 5. A person who ends early sees the other two carry on, on the rule in AMB-33702.
  - 6. The app never counts three people as one session, on the rule in AMB-33704.
  - 7. A user who leaves sees the sound carry on for the others, on the rule in AMB-33701.
- **Data:** each person's own session.
- **API and events:** none.
- **UI:** the session; states: three people.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-32300.
- **Acceptance:**
  - [ ] One sound, three timers.
  - [ ] Nobody in charge.
  - [ ] All shown.
  - [ ] Lengths kept.
  - [ ] Leaving keeps the sound.
- **Test plan:** unit (three path), manual script (run a session with three people in one room).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs one session's own timer at commit 37105ab and no rule covers three people in one room.
- **Arabic and RTL:** Each person's own words read in their direction.

### AMB-33701 A fourth person who asks to join

- **Parent / sub-features:** child of AMB-33700, children AMB-33701.1 (the join), AMB-33701.2 (the user), AMB-33701.3 (limits)
- **What it does:** Lets a fourth person join the room's sound on their own timer, and never gives them a say over the others' timers.
- **Rules and edge cases:**
  - 1. A fourth person joins the room's own sound, on the rule in AMB-32300.
  - 2. The app never gives a newcomer a say over others' timers, on the rule in AMB-33704.
  - 3. A person who joins sees the room's own time so far, on the rule in AMB-33701.
  - 4. The app never moves anyone's own timer for a join, on the rule in AMB-33701.
  - 5. A user already there sees one plain line that a fourth joined, on the rule in AMB-33700.
  - 6. The app never counts a join as a new room, on the rule in AMB-33704.
  - 7. A person who leaves sees the other three keep the sound, on the rule in AMB-33701.
- **Data:** each person's own session.
- **API and events:** none.
- **UI:** the session; states: fourth joined.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-33700.
- **Acceptance:**
  - [ ] Join works.
  - [ ] No say over others.
  - [ ] Room time shown.
  - [ ] Timers kept.
  - [ ] Leaving keeps the sound.
- **Test plan:** unit (join path), manual script (join a room of three).
- **Sources:** our design.
- **Baseline:** no rule covers a fourth person joining a room at commit 37105ab.
- **Arabic and RTL:** The line reads in each person's own direction.

### AMB-33702 A room where two people want different sounds

- **Parent / sub-features:** child of AMB-33700, children AMB-33702.1 (the sounds), AMB-33702.2 (the user), AMB-33702.3 (limits)
- **What it does:** Plays one sound for the room while one person hears another in their own headphones, and never forces either choice.
- **Rules and edge cases:**
  - 1. The room plays one sound and one person hears another of their own, on the rule in AMB-32300.
  - 2. The app never forces the room's own sound into their headphones, on the rule in AMB-33704.
  - 3. A person who picks another sound sees one plain line that the room keeps its own, on the rule in AMB-33702.
  - 4. The app never changes the room's own sound for one person, on the rule in AMB-33702.
  - 5. A user in the room hears the room's own sound, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 6. The app never counts two sounds as two rooms, on the rule in AMB-33704.
  - 7. A person who comes back to the room's sound hears it where it stands, on the rule in AMB-33702.
- **Data:** each person's own sound.
- **API and events:** none.
- **UI:** the session; states: two sounds.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the sound's own choice.
- **Dependencies:** AMB-33700.
- **Acceptance:**
  - [ ] Room sound kept.
  - [ ] Nothing forced.
  - [ ] Line shown.
  - [ ] Own sound works.
  - [ ] Coming back works.
- **Test plan:** unit (sound path), manual script (one person picks another sound in a room of three).
- **Sources:** our design.
- **Baseline:** no rule covers a room where two people want different sounds at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33703 A person who leaves the room for a call

- **Parent / sub-features:** child of AMB-33700, children AMB-33703.1 (the call), AMB-33703.2 (the user), AMB-33703.3 (limits)
- **What it does:** Keeps a person's own timer running while they step out for a call, and says nothing about it to the others.
- **Rules and edge cases:**
  - 1. A person steps out for a call and their own timer runs on, on the rule in AMB-32300.
  - 2. The app never tells the others why someone stepped out, on the rule in AMB-33704.
  - 3. A person who steps out sees their own time kept, on the rule in AMB-33703.
  - 4. The app never changes the room's own sound for a step out, on the rule in AMB-33703.
  - 5. A user in the room sees the sound carry on, on the rule in AMB-33700.
  - 6. The app never counts a step out as leaving the room, on the rule in AMB-33704.
  - 7. A person who comes back sees their own timer where it stood, on the rule in AMB-33703.
- **Data:** each person's own session.
- **API and events:** none.
- **UI:** the session; states: stepped out.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-33700.
- **Acceptance:**
  - [ ] Timer runs on.
  - [ ] Nothing told.
  - [ ] Time kept.
  - [ ] Room sound kept.
  - [ ] Timer restored.
- **Test plan:** unit (call path), manual script (step out of a room mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a person who steps out of a room for a call at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33704 What a room of three never changes

- **Parent / sub-features:** child of AMB-33700, children AMB-33704.1 (the limits), AMB-33704.2 (the user), AMB-33704.3 (limits)
- **What it does:** Keeps a room a shared sound, and never a change to any person's own time, settings or history.
- **Rules and edge cases:**
  - 1. A room never changes any person's own session history, on the rule in AMB-33704.
  - 2. A room never changes any person's own settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A room never changes any person's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. A room never changes any person's own sound choice, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 5. A room never shows one person another's own history, on the rule in AMB-33704.
  - 6. A room never changes what the app stores about a person's own time, on the rule in AMB-33704.
  - 7. A room never changes a fourth person's own session elsewhere, on the rule in AMB-33704.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any room.
- **Repo placement:** `packages/core/src/focus-timer.ts` for each session's own timer.
- **Dependencies:** AMB-33700.
- **Acceptance:**
  - [ ] Histories kept apart.
  - [ ] Settings kept.
  - [ ] Volumes kept.
  - [ ] Sound choices kept.
  - [ ] No history shown.
- **Test plan:** unit (no stored change), manual script (run a room of three and compare all three settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a room of three never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
