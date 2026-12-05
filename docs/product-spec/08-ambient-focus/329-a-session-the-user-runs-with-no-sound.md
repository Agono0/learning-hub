# 08.329 Ambient focus: a session the user runs with no sound

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A soundscape's own mix is AMB-18500, a session the user hears with the screen off is AMB-32100, and the focus timer lives in `packages/core/src/focus-timer.ts`.

### AMB-32900 A session the user runs with no sound

- **Parent / sub-features:** child of AMB-18500, children AMB-32900.1 (the silence), AMB-32900.2 (the user), AMB-32900.3 (limits)
- **What it does:** Runs a session's own timer with no sound at all, and never plays a sound the user did not ask for.
- **Rules and edge cases:**
  - 1. A user runs a session with no sound, on the rule in AMB-18500.
  - 2. The app never plays a sound the user did not ask for, on the rule in AMB-32904.
  - 3. A user who picks silence sees one plain line that the session has no sound, on the rule in AMB-32900.
  - 4. The app never changes the user's own last sound for a silent session, on the rule in AMB-32900.
  - 5. A user who runs it sees the timer as any other, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a silent session as a stopped one, on the rule in AMB-32904.
  - 7. A user who turns the sound on mid session hears it join, on the rule in AMB-32902.
- **Data:** the session's own silence.
- **API and events:** none.
- **UI:** the session; states: no sound.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-18500.
- **Acceptance:**
  - [ ] Silent session works.
  - [ ] Nothing plays.
  - [ ] Line shown.
  - [ ] Last sound kept.
  - [ ] Sound can join.
- **Test plan:** unit (silence path), manual script (run a session with no sound).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a session's own timer at commit 37105ab and no rule covers a session with no sound.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32901 A silent session that ends

- **Parent / sub-features:** child of AMB-32900, children AMB-32901.1 (the end), AMB-32901.2 (the user), AMB-32901.3 (limits)
- **What it does:** Ends a silent session with a quiet mark the user can see, and never makes a sound to say it ended.
- **Rules and edge cases:**
  - 1. A silent session ends with a mark the user can see, on the rule in AMB-18500.
  - 2. The app never makes a sound to say a silent session ended, on the rule in AMB-32904.
  - 3. A user who looks sees the session ended and its own time, on the rule in AMB-32901.
  - 4. The app never changes the user's own end sound for a silent session, on the rule in AMB-32901.
  - 5. A user who chose an end sound before still hears it, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a quiet end as a missed one, on the rule in AMB-32904.
  - 7. A user who starts another silent session sees a clean start, on the rule in AMB-32901.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: ended silent.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32900.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] No sound to say it ended.
  - [ ] Time shown.
  - [ ] Chosen end sound kept.
  - [ ] Clean new start.
- **Test plan:** unit (end path), manual script (let a silent session end).
- **Sources:** our design.
- **Baseline:** no rule covers a silent session that ends at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32902 A user who turns the sound on mid session

- **Parent / sub-features:** child of AMB-32900, children AMB-32902.1 (the sound on), AMB-32902.2 (the user), AMB-32902.3 (limits)
- **What it does:** Joins the sound to a silent session at the user's own level, and never restarts the session's own time.
- **Rules and edge cases:**
  - 1. A user turns the sound on during a silent session, on the rule in AMB-18500.
  - 2. The app never restarts the session's own time for a sound, on the rule in AMB-32904.
  - 3. A user who turns it on hears the sound at their own level, on the rule in AMB-32902.
  - 4. The app never changes the user's own last sound for a mid session turn, on the rule in AMB-32902.
  - 5. A user who hears it hears the sound where it would have been, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a sound on as a new session, on the rule in AMB-32904.
  - 7. A user who turns it off again sees the session carry on silent, on the rule in AMB-32902.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session; states: sound joined.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32900.
- **Acceptance:**
  - [ ] Sound joins.
  - [ ] Time not restarted.
  - [ ] Own level used.
  - [ ] Last sound kept.
  - [ ] Turning off works.
- **Test plan:** unit (join path), manual script (turn the sound on ten minutes into a session).
- **Sources:** our design.
- **Baseline:** no rule covers turning the sound on mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32903 A silent session the user shares in a room

- **Parent / sub-features:** child of AMB-32900, children AMB-32903.1 (the room), AMB-32903.2 (the user), AMB-32903.3 (limits)
- **What it does:** Runs a silent session beside another person's session with sound, and never turns their sound off.
- **Rules and edge cases:**
  - 1. A silent session runs beside another person's session, on the rule in AMB-18500.
  - 2. The app never turns another person's own sound off, on the rule in AMB-32904.
  - 3. A user who runs it sees one plain line that the other person hears sound, on the rule in AMB-32903.
  - 4. The app never changes the other person's own volume, on the rule in AMB-32903.
  - 5. A user who runs it sees their own timer as any other, on the rule in AMB-32900.
  - 6. The app never counts a silent session as leaving the room, on the rule in AMB-32904.
  - 7. A user who turns the sound on hears the room's own sound, on the rule in AMB-32903.
- **Data:** the session's own silence.
- **API and events:** none.
- **UI:** the session; states: silent beside sound.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32900.
- **Acceptance:**
  - [ ] Runs beside sound.
  - [ ] Other sound kept.
  - [ ] Line shown.
  - [ ] Own timer as any.
  - [ ] Joining the sound works.
- **Test plan:** unit (room path), manual script (run a silent session beside a session with sound).
- **Sources:** our design.
- **Baseline:** no rule covers a silent session shared in a room at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32904 What a silent session never changes

- **Parent / sub-features:** child of AMB-32900, children AMB-32904.1 (the limits), AMB-32904.2 (the user), AMB-32904.3 (limits)
- **What it does:** Keeps silence a choice about a session, and never a change to the user's sounds, their settings or anyone else's session.
- **Rules and edge cases:**
  - 1. A silent session never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 2. A silent session never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 3. A silent session never changes the user's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. A silent session never changes the user's own session history, on the rule in AMB-32904.
  - 5. A silent session never changes another person's own sound, on the rule in AMB-32904.
  - 6. A silent session never changes what the app stores about the user's own time, on the rule in AMB-32904.
  - 7. A silent session never changes the app's own sounds, on the rule in `packages/db/src/repos/audio.ts`.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any silence.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32900.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Settings kept.
  - [ ] Volume kept.
  - [ ] History kept.
  - [ ] App sounds kept.
- **Test plan:** unit (no stored change), manual script (run a silent session and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a silent session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
