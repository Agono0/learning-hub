# 08.319 Ambient focus: a session on the day the clocks change

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session while the phone's clock changes is AMB-31600, a scene the user keeps for one hour of the day is AMB-27300, and the timer lives in `packages/core/src/focus-timer.ts`.

### AMB-31900 A session on the day the clocks change

- **Parent / sub-features:** child of AMB-31600, children AMB-31900.1 (the day), AMB-31900.2 (the listener), AMB-31900.3 (limits)
- **What it does:** Runs a session on a day with a missing or doubled hour at its own length, and never skips or repeats it.
- **Rules and edge cases:**
  - 1. A session on a day with a missing hour runs its own length, on the rule in AMB-31600.
  - 2. The app never skips a session because an hour is missing, on the rule in AMB-31904.
  - 3. A user who starts at a time that does not exist sees the next real time offered, on the rule in AMB-31900.
  - 4. The app never runs one session twice for a doubled hour, on the rule in AMB-31900.
  - 5. A user who finishes sees the session's own end notice once, on the rule in AMB-31902.
  - 6. The app never counts a doubled hour as two sessions, on the rule in AMB-31904.
  - 7. A user who reads the record sees one entry for the session, on the rule in AMB-31901.
- **Data:** the session's own length.
- **API and events:** none.
- **UI:** the player; states: clocks change.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-31600.
- **Acceptance:**
  - [ ] Own length run.
  - [ ] Nothing skipped.
  - [ ] Next real time offered.
  - [ ] Notice once.
  - [ ] One entry.
- **Test plan:** unit (change-day path), manual script (run a session on a clock change day).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the timer's own length at commit 37105ab and no rule covers a session on the day the clocks change.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-31901 A record on the day the clocks change

- **Parent / sub-features:** child of AMB-31900, children AMB-31901.1 (the record), AMB-31901.2 (the listener), AMB-31901.3 (limits)
- **What it does:** Shows a day with twenty three or twenty five hours as it is, and never makes a session's own length jump.
- **Rules and edge cases:**
  - 1. A day with a missing hour shows its own total in the record, on the rule in AMB-31900.
  - 2. The app never makes a session's own length jump on that day, on the rule in AMB-31904.
  - 3. A user who reads the day sees the same lengths as on any day, on the rule in AMB-31901.
  - 4. The app never hides a session that fell in the missing hour, on the rule in AMB-31901.
  - 5. A user who reads two days sees each day's own total, on the rule in AMB-31900.
  - 6. The app never counts the doubled hour as extra work, on the rule in AMB-31904.
  - 7. A user who shares the record sees the same lengths, on the rule in AMB-26600.
- **Data:** the sessions' own record.
- **API and events:** none.
- **UI:** the record; states: change day.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-31900.
- **Acceptance:**
  - [ ] Day total right.
  - [ ] No jump.
  - [ ] Nothing hidden.
  - [ ] Each day separate.
  - [ ] Same when shared.
- **Test plan:** unit (record path), manual script (open the record on a clock change day).
- **Sources:** our design.
- **Baseline:** no rule covers a record on the day the clocks change at commit 37105ab.
- **Arabic and RTL:** Direction follows the record's own text.

### AMB-31902 A session that crosses the missing hour

- **Parent / sub-features:** child of AMB-31900, children AMB-31902.1 (the crossing), AMB-31902.2 (the listener), AMB-31902.3 (limits)
- **What it does:** Runs a session across a missing hour at its own length, and never ends it an hour early.
- **Rules and edge cases:**
  - 1. A session crossing a missing hour runs its own length, on the rule in AMB-31900.
  - 2. The app never ends a session an hour early for a missing hour, on the rule in AMB-31904.
  - 3. A user who crosses sees the end at the length they set, on the rule in AMB-31902.
  - 4. The app never adds an hour to a crossing session, on the rule in AMB-31902.
  - 5. A user who crosses the doubled hour sees one session, on the rule in AMB-31900.
  - 6. The app never counts a crossing as two sessions, on the rule in AMB-31904.
  - 7. A user who ends early sees the length so far, on the rule in AMB-31902.
- **Data:** the session's own length.
- **API and events:** none.
- **UI:** the player; states: crossing.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-31900.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Nothing early.
  - [ ] Nothing added.
  - [ ] One session.
  - [ ] Early end length right.
- **Test plan:** unit (crossing path), manual script (run a session across the change).
- **Sources:** our design.
- **Baseline:** no rule covers a session that crosses the missing hour at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31903 A scene the user keeps for an hour that does not exist

- **Parent / sub-features:** child of AMB-31900, children AMB-31903.1 (the hour), AMB-31903.2 (the listener), AMB-31903.3 (limits)
- **What it does:** Says plainly when a scene is kept for an hour the day skips, and never moves it to another hour on its own.
- **Rules and edge cases:**
  - 1. A scene kept for an hour the day skips says so in one plain line, on the rule in AMB-27300.
  - 2. The app never moves that scene to another hour, on the rule in AMB-31904.
  - 3. A user who sees the line can pick another hour, on the rule in AMB-31903.
  - 4. The app never plays that scene in the doubled hour instead, on the rule in AMB-31903.
  - 5. A user on a day without a change sees no line, on the rule in AMB-31900.
  - 6. The app never counts a skipped hour as a lost scene, on the rule in AMB-31904.
  - 7. A user who keeps the hour sees it work again the next day, on the rule in AMB-31903.
- **Data:** the scene's own hour.
- **API and events:** none.
- **UI:** the scene list; states: skipped hour.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Hour not moved.
  - [ ] Another hour offered.
  - [ ] No substitution.
  - [ ] Works next day.
- **Test plan:** unit (skipped-hour path), manual script (keep a scene for the skipped hour).
- **Sources:** our design.
- **Baseline:** no rule covers a scene kept for an hour that does not exist at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31904 What a clock change day never changes

- **Parent / sub-features:** child of AMB-31900, children AMB-31904.1 (the limits), AMB-31904.2 (the listener), AMB-31904.3 (limits)
- **What it does:** Keeps a clock change day a day like any other for the app, and never a change to the scene, the settings or the record's own rules.
- **Rules and edge cases:**
  - 1. A change day never changes the scene's own layers, on the rule in AMB-31904.
  - 2. A change day never changes the user's own break length, on the rule in AMB-8800.
  - 3. A change day never changes the volume the user set, on the rule in AMB-30300.
  - 4. A change day never changes another session's own record, on the rule in AMB-31904.
  - 5. A change day never changes a record shared with a family member, on the rule in AMB-26600.
  - 6. A change day never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A change day never changes what the app stores about the user, on the rule in AMB-31904.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any day.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-31900.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Break length kept.
  - [ ] Volume kept.
  - [ ] Other sessions kept.
  - [ ] Shared record kept.
- **Test plan:** unit (no stored change), manual script (compare a change day with a normal day).
- **Sources:** our design.
- **Baseline:** no rule covers what a clock change day never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
