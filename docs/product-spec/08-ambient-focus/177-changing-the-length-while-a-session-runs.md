# 08.177 Ambient focus: changing the length while a session runs

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The length a session starts with is AMB-14600 and a session that reaches its length is AMB-13600. The timer lives in `apps/web/src/lib/use-global-timer.tsx`.

### AMB-17700 Changing the length while a session runs

- **Parent / sub-features:** child of AMB-14600, children AMB-17700.1 (the change), AMB-17700.2 (the session), AMB-17700.3 (limits)
- **What it does:** Keeps a running session's time honest when the user changes how long it should last.
- **Rules and edge cases:**
  - 1. A length changed during a session applies from the moment of the change and the app never restarts the session.
  - 2. The app keeps the time already run and the app never sets the clock back to the start.
  - 3. The app shows the new end time in the same place as before.
  - 4. The app never counts a change as a second session, on the rule in AMB-4000.
  - 5. The app never shows a line about a change.
  - 6. The app keeps the session's own scene and volume through the change.
  - 7. A length set shorter than the time already run ends the session at once and the app never runs past it.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: length changed.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-14600, AMB-4000, AMB-13600.
- **Acceptance:**
  - [ ] Applies at once.
  - [ ] Time run kept.
  - [ ] New end shown.
  - [ ] One session.
  - [ ] Shorter length ends it.
- **Test plan:** unit (length change mid session), manual script (start a session and change its length twice).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and no rule covers changing the length mid session.
- **Arabic and RTL:** The time follows the page's direction and the user's own digits.

### AMB-17701 A length changed on a second device

- **Parent / sub-features:** child of AMB-17700, children AMB-17701.1 (the device), AMB-17701.2 (the session), AMB-17701.3 (limits)
- **What it does:** Keeps one session's length when the user changes it from another device.
- **Rules and edge cases:**
  - 1. A length changed from a second device shows on the running session within a few seconds, on the rule in AMB-5600.
  - 2. The app never starts a second session for a change made elsewhere.
  - 3. The app keeps the time already run on the first device.
  - 4. The app never shows two end times.
  - 5. The app keeps the second device's own screen from showing a session it does not run.
  - 6. The app never shows a line about another device.
  - 7. A change made while the first device is offline applies when it comes back, on the rule in AMB-2300.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: change from another device.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-17700, AMB-5600, AMB-2300.
- **Acceptance:**
  - [ ] Change shows on the running session.
  - [ ] No second session.
  - [ ] Time kept.
  - [ ] One end time.
  - [ ] Offline change applies later.
- **Test plan:** unit (remote length change), manual script (change the length from a phone while a desktop runs a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a length changed from a second device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17702 A length changed just before the end

- **Parent / sub-features:** child of AMB-17700, children AMB-17702.1 (the end), AMB-17702.2 (the chime), AMB-17702.3 (limits)
- **What it does:** Keeps the end chime and the record right when the length changes in the last moments.
- **Rules and edge cases:**
  - 1. A length changed in the last moments before the end keeps the session running to the new end and the app never chimes at the old one.
  - 2. The app chimes once at the end it reaches, on the rule in AMB-11100.
  - 3. The app records one session with its real length.
  - 4. The app never chimes twice for one session.
  - 5. The app never shows a line about a missed end.
  - 6. The app keeps the habit day marked once, on the rule in AMB-13200.
  - 7. A change made after the end does not reopen the session.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: end reached.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-17700, AMB-11100, AMB-13200.
- **Acceptance:**
  - [ ] New end reached.
  - [ ] One chime.
  - [ ] One session recorded.
  - [ ] Habit day marked once.
  - [ ] No reopen after the end.
- **Test plan:** unit (change at the last second), manual script (change the length five seconds before the end).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a change in the last moments at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17703 A length the user sets for every session

- **Parent / sub-features:** child of AMB-17700, children AMB-17703.1 (the setting), AMB-17703.2 (the session), AMB-17703.3 (limits)
- **What it does:** Keeps a change to the usual length from altering a session already running.
- **Rules and edge cases:**
  - 1. A usual length changed in the app's settings applies to the next session and the app never changes one that is running, on the rule in AMB-14600.
  - 2. The app keeps the running session's own length.
  - 3. The app never asks the user whether to apply it now.
  - 4. The app keeps the session's own end time on screen.
  - 5. The app never shows a line about a setting.
  - 6. The app keeps a habit's own length apart from the usual length, on the rule in AMB-13200.
  - 7. A session started from a habit uses the habit's own length.
- **Data:** the user's settings.
- **API and events:** none.
- **UI:** the settings screen; states: usual length changed.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-17700, AMB-14600, AMB-13200.
- **Acceptance:**
  - [ ] Next session uses it.
  - [ ] Running session kept.
  - [ ] No question asked.
  - [ ] End time unchanged.
  - [ ] Habit length apart.
- **Test plan:** unit (setting change scope), manual script (change the usual length during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a usual length changed during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17704 What a length change never does

- **Parent / sub-features:** child of AMB-17700, children AMB-17704.1 (no restart), AMB-17704.2 (no report), AMB-17704.3 (limits)
- **What it does:** Keeps a change from splitting a session, moving a habit mark or reaching anyone else.
- **Rules and edge cases:**
  - 1. A length change never splits a session into two records and the app never starts a new one for it.
  - 2. The app never moves a habit mark to another day for a change, on the rule in AMB-11900.
  - 3. The app never reports how often a user changes a length.
  - 4. The app never tells a focus partner that a session got longer or shorter, on the rule in AMB-3600.
  - 5. The app never extends a session on its own past the length the user set.
  - 6. The app never counts a change as a break.
  - 7. The help states in one sentence that a length can be changed while a session runs.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17700, AMB-11900, AMB-3600.
- **Acceptance:**
  - [ ] One session record.
  - [ ] Habit mark not moved.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (change a length and check the record and the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a length change may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
