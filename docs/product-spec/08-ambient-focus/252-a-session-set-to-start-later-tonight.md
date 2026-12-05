# 08.252 Ambient focus: a session the user sets to start later tonight

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user leaves running overnight is AMB-23500, the timer is `packages/core/src/focus-timer.ts`, and a session on a plane is AMB-24700.

### AMB-25200 A session the user sets to start later tonight

- **Parent / sub-features:** child of AMB-23500, children AMB-25200.1 (the start), AMB-25200.2 (the user), AMB-25200.3 (limits)
- **What it does:** Starts a session at a time the user picks for later, and never starts it without the phone being able to play.
- **Rules and edge cases:**
  - 1. A session set for later starts at the time the user picked, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. The app never starts a later session before its own time, on the rule in AMB-25204.
  - 3. A user who sets a later start sees the time on their own session screen, on the rule in AMB-25200.
  - 4. The app never starts a later session when the phone's own sound is off, on the rule in AMB-25103.
  - 5. A later session uses the scene the user picked at the time they set it, on the rule in AMB-200.
  - 6. The app never keeps a later session waiting after its own time passed by a whole night, on the rule in AMB-25201.
  - 7. A user who sets two later sessions has the earlier one start first, on the rule in AMB-25200.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session; states: set for later.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-23500.
- **Acceptance:**
  - [ ] Starts on time.
  - [ ] Never early.
  - [ ] Time shown.
  - [ ] Scene kept.
  - [ ] Earlier one first.
- **Test plan:** unit (start time), manual script (set a session for two minutes later).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a session's own start at commit 37105ab and no rule covers a later start.
- **Arabic and RTL:** Direction independent.

### AMB-25201 A later start the phone missed

- **Parent / sub-features:** child of AMB-25200, children AMB-25201.1 (the miss), AMB-25201.2 (the user), AMB-25201.3 (limits)
- **What it does:** Tells a user plainly that a later session did not start, and never starts it late without their own word.
- **Rules and edge cases:**
  - 1. A later session the phone missed shows as not started, on the rule in AMB-25200.
  - 2. The app never starts a missed session when the phone comes back, on the rule in AMB-25204.
  - 3. A user who comes back to a missed start sees the time it should have started, on the rule in AMB-25200.
  - 4. The app never counts a missed start as a session the user ran, on the rule in AMB-15603.
  - 5. A user who takes up a missed start gets a session from the moment they ask, on the rule in AMB-25200.
  - 6. The app never tells the user why the phone missed the start.
  - 7. A missed start leaves the user's own next later session working, on the rule in AMB-25203.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session; states: missed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-25200.
- **Acceptance:**
  - [ ] Not started shown.
  - [ ] Nothing started late.
  - [ ] Time shown.
  - [ ] Not counted.
  - [ ] Next start works.
- **Test plan:** unit (missed start), manual script (set a later start and power the phone off).
- **Sources:** our design.
- **Baseline:** no rule covers a later start the phone missed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25202 A later start and the user's own bedtime

- **Parent / sub-features:** child of AMB-25200, children AMB-25202.1 (the hour), AMB-25202.2 (the user), AMB-25202.3 (limits)
- **What it does:** Lets a user set a later start at any hour and never shortens it because it falls near their own bedtime.
- **Rules and edge cases:**
  - 1. A user sets a later start at any hour they pick, on the rule in AMB-25200.
  - 2. The app never shortens a later session because of the hour, on the rule in AMB-25204.
  - 3. A user whose later start falls after their own usual bedtime still gets the length they picked, on the rule in AMB-23500.
  - 4. The app never warns a user about the hour of their own later start.
  - 5. A later session that runs into the morning ends at its own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never changes the user's own bedtime setting, on the rule in AMB-25202.
  - 7. A user who sets a later start for a nap length gets that length, on the rule in AMB-23300.
- **Data:** the session's own start time and length.
- **API and events:** none.
- **UI:** the session; states: any hour.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-25200.
- **Acceptance:**
  - [ ] Any hour allowed.
  - [ ] Length kept.
  - [ ] No warning.
  - [ ] Ends on time.
  - [ ] Bedtime untouched.
- **Test plan:** unit (hour path), manual script (set a later start at 2am).
- **Sources:** our design.
- **Baseline:** no rule covers a later start near the user's own bedtime at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25203 A later start the user cancels

- **Parent / sub-features:** child of AMB-25200, children AMB-25203.1 (the cancel), AMB-25203.2 (the user), AMB-25203.3 (limits)
- **What it does:** Stops a later session the user cancels and never lets it start afterwards.
- **Rules and edge cases:**
  - 1. A cancelled later session never starts, on the rule in AMB-25200.
  - 2. The app never keeps a cancelled session waiting in the background, on the rule in AMB-25204.
  - 3. A user who cancels sees their own session screen as it was before they set it, on the rule in AMB-25200.
  - 4. The app never counts a cancelled session in the user's own record, on the rule in AMB-15603.
  - 5. A user who cancels and sets a new later start gets only the new one, on the rule in AMB-25200.
  - 6. The app never tells the user a cancelled session was skipped.
  - 7. A cancelled session leaves the scene the user picked as it was, on the rule in AMB-200.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session; states: cancelled.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-25200.
- **Acceptance:**
  - [ ] Never starts.
  - [ ] Nothing waiting.
  - [ ] Screen as before.
  - [ ] Not counted.
  - [ ] New start only.
- **Test plan:** unit (cancel path), manual script (set a later start and cancel it).
- **Sources:** our design.
- **Baseline:** no rule covers a later start the user cancels at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25204 What a later start never changes

- **Parent / sub-features:** child of AMB-25200, children AMB-25204.1 (the limits), AMB-25204.2 (the user), AMB-25204.3 (limits)
- **What it does:** Keeps a later start a time a session begins, and never a change to the scene, the user's own settings, or the phone's own alarms.
- **Rules and edge cases:**
  - 1. A later start never changes the scene or its own levels, on the rule in AMB-200.
  - 2. A later start never changes the user's own default length, on the rule in AMB-25100.
  - 3. A later start never changes the phone's own alarms or its own clock, on the rule in AMB-25200.
  - 4. A later start never changes the user's own record before it begins, on the rule in AMB-15603.
  - 5. A later start never changes a session the user has running now, on the rule in AMB-25201.
  - 6. A later start never changes another device's own session, on the rule in AMB-25203.
  - 7. A later start never changes the app's own sound settings, on the rule in AMB-9600.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session; states: any later start.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own start.
- **Dependencies:** AMB-25200.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Default untouched.
  - [ ] Phone untouched.
  - [ ] Record clean before start.
  - [ ] Running session untouched.
- **Test plan:** unit (no stored change before the start), manual script (set a later start and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a later start never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
