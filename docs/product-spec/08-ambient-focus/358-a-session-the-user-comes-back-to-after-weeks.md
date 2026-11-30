# 08.358 Ambient focus: a session the user comes back to after weeks

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session paused overnight is AMB-34400, a session the app picks up after a forced close is AMB-32400, and stored session extras are in `packages/db/src/repos/focus-extras.ts`.

### AMB-35800 A session the user comes back to after weeks

- **Parent / sub-features:** child of AMB-34400, children AMB-35800.1 (the return), AMB-35800.2 (the user), AMB-35800.3 (limits)
- **What it does:** Says plainly what is left of a session left alone for weeks, and never starts it as if no time passed.
- **Rules and edge cases:**
  - 1. A session left for weeks says what is left in plain words, on the rule in AMB-34400.
  - 2. The app never starts it as if no time passed, on the rule in AMB-35804.
  - 3. A user who comes back sees the day they last sat, on the rule in AMB-35800.
  - 4. The app never changes the session's own remaining time for the wait, on the rule in AMB-35800.
  - 5. A user who starts it again hears the scene where it stopped, on the rule in AMB-35802.
  - 6. The app never counts the weeks as session time, on the rule in AMB-35804.
  - 7. A user who starts a fresh one sees the old session kept, on the rule in AMB-35801.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: back after weeks.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-34400.
- **Acceptance:**
  - [ ] Time left stated.
  - [ ] Nothing pretends.
  - [ ] Last day shown.
  - [ ] Time kept.
  - [ ] Old session kept.
- **Test plan:** unit (return path), manual script (leave a paused session for a month).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` stores session extras at commit 37105ab and no rule covers a session left alone for weeks.
- **Arabic and RTL:** The day reads in the user's own direction.

### AMB-35801 A scene the app no longer has

- **Parent / sub-features:** child of AMB-35800, children AMB-35801.1 (the missing scene), AMB-35801.2 (the user), AMB-35801.3 (limits)
- **What it does:** Says plainly when a session's own scene is no longer on the phone, and never plays a different one in its place.
- **Rules and edge cases:**
  - 1. A session whose scene is gone says so in plain words, on the rule in AMB-34400.
  - 2. The app never plays a different scene in its place, on the rule in AMB-35804.
  - 3. A user who sees it can pick another scene, on the rule in AMB-35801.
  - 4. The app never changes the session's own remaining time for the missing scene, on the rule in AMB-35801.
  - 5. A user who picks one hears it from where the session stopped, on the rule in AMB-35800.
  - 6. The app never counts the missing scene as a lost session, on the rule in AMB-35804.
  - 7. A user who gets the scene back sees it ready again, on the rule in AMB-35801.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: scene gone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-35800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No substitute.
  - [ ] Another scene offered.
  - [ ] Time kept.
  - [ ] Scene back works.
- **Test plan:** unit (missing path), manual script (remove a scene with a paused session on it).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the app no longer has at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35802 A user who comes back on a new phone

- **Parent / sub-features:** child of AMB-35800, children AMB-35802.1 (the new phone), AMB-35802.2 (the user), AMB-35802.3 (limits)
- **What it does:** Brings a paused session over to a new phone with its own time kept, and never leaves it behind on the old one.
- **Rules and edge cases:**
  - 1. A paused session comes over to a new phone, on the rule in AMB-34400.
  - 2. The app never leaves it behind on the old phone, on the rule in AMB-35804.
  - 3. A user who signs in sees the session waiting, on the rule in AMB-35802.
  - 4. The app never changes the session's own remaining time on the way, on the rule in AMB-35802.
  - 5. A user who starts it hears the scene where it stopped, on the rule in AMB-35800.
  - 6. The app never counts the move as a second session, on the rule in AMB-35804.
  - 7. A user who looks on the old phone sees it no longer running, on the rule in AMB-35802.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: on a new phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-35800.
- **Acceptance:**
  - [ ] Session waiting.
  - [ ] Nothing left behind.
  - [ ] Time kept.
  - [ ] Scene resumes.
  - [ ] Old phone clean.
- **Test plan:** unit (new phone path), manual script (sign in on a second phone with a paused session).
- **Sources:** our design.
- **Baseline:** no rule covers coming back on a new phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35803 A record the user reads after weeks away

- **Parent / sub-features:** child of AMB-35800, children AMB-35803.1 (the record), AMB-35803.2 (the user), AMB-35803.3 (limits)
- **What it does:** Shows a user's own record as it stood before the gap, and never fills the quiet weeks with guessed time.
- **Rules and edge cases:**
  - 1. A record after a gap shows the days the user sat, on the rule in AMB-34400.
  - 2. The app never fills quiet weeks with guessed time, on the rule in AMB-35804.
  - 3. A user who looks sees the last day they sat, on the rule in AMB-35803.
  - 4. The app never changes the earlier days' own times, on the rule in AMB-35803.
  - 5. A user who sits again sees the new day added, on the rule in AMB-35800.
  - 6. The app never counts the gap as a break the user took, on the rule in AMB-35804.
  - 7. A user who looks at the month sees the gap as empty days, on the rule in AMB-35803.
- **Data:** the user's own record.
- **API and events:** none.
- **UI:** the record; states: after a gap.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-35800.
- **Acceptance:**
  - [ ] Days shown as sat.
  - [ ] Nothing guessed.
  - [ ] Last day shown.
  - [ ] Earlier times kept.
  - [ ] Gap left empty.
- **Test plan:** unit (record path), manual script (open the record after a month away).
- **Sources:** our design.
- **Baseline:** no rule covers a record read after weeks away at commit 37105ab.
- **Arabic and RTL:** The days read in the user's own direction.

### AMB-35804 What a return after weeks never changes

- **Parent / sub-features:** child of AMB-35800, children AMB-35804.1 (the limits), AMB-35804.2 (the user), AMB-35804.3 (limits)
- **What it does:** Keeps a return a look at an old session, and never a change to the scene, the user's own record or the timer.
- **Rules and edge cases:**
  - 1. A return never changes the scene's own sounds, on the rule in AMB-35804.
  - 2. A return never changes the session's own length, on the rule in AMB-32700.
  - 3. A return never changes the user's own record of time sat, on the rule in AMB-35804.
  - 4. A return never changes the user's own volume, on the rule in AMB-35804.
  - 5. A return never changes another session's own state, on the rule in AMB-35804.
  - 6. A return never changes the user's own device settings, on the rule in AMB-35804.
  - 7. A return never changes a scene the user shared with someone else, on the rule in AMB-35804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any return.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-35800.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Length kept.
  - [ ] Record kept.
  - [ ] Volume kept.
  - [ ] Shared scenes kept.
- **Test plan:** unit (no stored change), manual script (come back to a session and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a return after weeks never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
