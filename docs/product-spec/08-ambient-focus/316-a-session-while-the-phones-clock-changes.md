# 08.316 Ambient focus: a session while the phone's clock changes

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user keeps for one hour of the day is AMB-27300, a timer the user sets from a message is AMB-26200, and the timer lives in `packages/core/src/focus-timer.ts`.

### AMB-31600 A session while the phone's clock changes

- **Parent / sub-features:** child of AMB-27300, children AMB-31600.1 (the change), AMB-31600.2 (the listener), AMB-31600.3 (limits)
- **What it does:** Keeps a timer's own remaining time through a clock change, and never cuts or stretches a session.
- **Rules and edge cases:**
  - 1. A session keeps its own remaining time when the phone's clock changes, on the rule in AMB-27300.
  - 2. The app never cuts a session short for a clock change, on the rule in AMB-31604.
  - 3. A user who travels sees the timer count the same length, on the rule in AMB-31600.
  - 4. The app never adds an hour to a session for a clock change, on the rule in AMB-31600.
  - 5. A user who lands sees the session's own end as it was, on the rule in AMB-31602.
  - 6. The app never counts a clock change as a new session, on the rule in AMB-31604.
  - 7. A user who starts a session after the change sees the new local time, on the rule in AMB-31601.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the player; states: clock changed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-27300.
- **Acceptance:**
  - [ ] Remaining time kept.
  - [ ] Nothing cut.
  - [ ] Nothing added.
  - [ ] End as it was.
  - [ ] New local time after.
- **Test plan:** unit (clock path), manual script (change the phone's own time zone mid-session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the timer's own length at commit 37105ab and no rule covers a clock change mid-session.
- **Arabic and RTL:** The local time reads in the user's own direction.

### AMB-31601 A timer the user sets across a time zone

- **Parent / sub-features:** child of AMB-31600, children AMB-31601.1 (the setting), AMB-31601.2 (the listener), AMB-31601.3 (limits)
- **What it does:** Sets a timer's own length in minutes rather than a clock time, so a time zone cannot change it.
- **Rules and edge cases:**
  - 1. A timer's own length is counted in minutes, not clock times, on the rule in AMB-31600.
  - 2. The app never ties a session's own end to a clock time on its own, on the rule in AMB-31604.
  - 3. A user who sets twenty five minutes sees twenty five minutes in any zone, on the rule in AMB-31601.
  - 4. The app never rounds a length to a whole hour, on the rule in AMB-31601.
  - 5. A user who sets a length before a flight sees the same length after landing, on the rule in AMB-31600.
  - 6. The app never counts a zone change as a new length, on the rule in AMB-31604.
  - 7. A user who asks for a clock time sees it offered as a length, on the rule in AMB-31601.
- **Data:** the timer's own length.
- **API and events:** none.
- **UI:** the timer; states: length set.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-31600.
- **Acceptance:**
  - [ ] Length in minutes.
  - [ ] No clock tie.
  - [ ] Same in any zone.
  - [ ] No rounding.
  - [ ] Offered as a length.
- **Test plan:** unit (length path), manual script (set a length, change zone, start the session).
- **Sources:** our design.
- **Baseline:** no rule covers a timer set across a time zone at commit 37105ab.
- **Arabic and RTL:** Direction follows the number's own text.

### AMB-31602 A record whose own times cross a time zone

- **Parent / sub-features:** child of AMB-31600, children AMB-31602.1 (the record), AMB-31602.2 (the listener), AMB-31602.3 (limits)
- **What it does:** Records a session's own length in one measure, and never shows a length that jumps with a zone.
- **Rules and edge cases:**
  - 1. A session's own length in the record stays one measure across a zone, on the rule in AMB-31600.
  - 2. The app never shows a session length that jumps with a zone, on the rule in AMB-31604.
  - 3. A user who reads the record after a flight sees the same length, on the rule in AMB-31602.
  - 4. The app never hides a session that crossed a zone, on the rule in AMB-31602.
  - 5. A user who reads the record in another zone sees the same total, on the rule in AMB-31600.
  - 6. The app never counts a crossed zone as two sessions, on the rule in AMB-31604.
  - 7. A user who shares the record sees the same lengths, on the rule in AMB-26600.
- **Data:** the session's own record.
- **API and events:** none.
- **UI:** the record; states: crossed a zone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-31600.
- **Acceptance:**
  - [ ] One measure.
  - [ ] No jump.
  - [ ] Same after a flight.
  - [ ] Nothing hidden.
  - [ ] Same total when shared.
- **Test plan:** unit (record path), manual script (run a session across a zone change and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers a record whose own times cross a time zone at commit 37105ab.
- **Arabic and RTL:** Direction follows the record's own text.

### AMB-31603 A scene the user keeps for an hour of the day, in another zone

- **Parent / sub-features:** child of AMB-31600, children AMB-31603.1 (the hour), AMB-31603.2 (the listener), AMB-31603.3 (limits)
- **What it does:** Keeps a scene's own hour of the day in the user's own zone, and never moves it because the phone did.
- **Rules and edge cases:**
  - 1. A scene kept for an hour of the day follows the user's own zone, on the rule in AMB-27300.
  - 2. The app never moves that hour because the phone's own zone changed, on the rule in AMB-31604.
  - 3. A user who travels sees the hour stay as set, on the rule in AMB-31603.
  - 4. The app never shows two hours for one scene, on the rule in AMB-31603.
  - 5. A user who changes the hour by hand sees it kept, on the rule in AMB-31600.
  - 6. The app never counts a zone change as a new hour, on the rule in AMB-31604.
  - 7. A user who returns home sees the hour as before, on the rule in AMB-31603.
- **Data:** the scene's own hour.
- **API and events:** none.
- **UI:** the scene list; states: hour set.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31600.
- **Acceptance:**
  - [ ] User's zone used.
  - [ ] Hour kept.
  - [ ] One hour.
  - [ ] Hand change kept.
  - [ ] Same at home.
- **Test plan:** unit (hour path), manual script (set an hour, change zone, open the app).
- **Sources:** our design.
- **Baseline:** no rule covers a scene kept for an hour in another zone at commit 37105ab.
- **Arabic and RTL:** The hour reads in the user's own direction.

### AMB-31604 What a clock change never changes

- **Parent / sub-features:** child of AMB-31600, children AMB-31604.1 (the limits), AMB-31604.2 (the listener), AMB-31604.3 (limits)
- **What it does:** Keeps a clock change the phone's own business, and never a change to the scene, the volume or the user's own scenes.
- **Rules and edge cases:**
  - 1. A clock change never changes the scene's own layers, on the rule in AMB-31604.
  - 2. A clock change never changes the volume the user set, on the rule in AMB-30300.
  - 3. A clock change never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. A clock change never changes the user's own scene list, on the rule in AMB-31604.
  - 5. A clock change never changes a record shared with a family member, on the rule in AMB-26600.
  - 6. A clock change never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A clock change never changes what the app stores about the user, on the rule in AMB-31604.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any clock.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-31600.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Volume kept.
  - [ ] Length kept.
  - [ ] Scene list kept.
  - [ ] Shared record kept.
- **Test plan:** unit (no stored change), manual script (change the zone twice and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a clock change never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
