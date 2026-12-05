# 08.161 Ambient focus: a habit deleted after a month of marked days

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A habit day left unmarked is AMB-11900 and the week's total is AMB-13700. Habits are read through `packages/db/src/repos/habits.ts`.

### AMB-16100 A habit deleted after a month of marked days

- **Parent / sub-features:** child of AMB-11900, children AMB-16100.1 (the habit), AMB-16100.2 (the record), AMB-16100.3 (limits)
- **What it does:** Removes a habit and keeps the sessions its days were marked from.
- **Rules and edge cases:**
  - 1. Deleting a habit removes it from the list and the app never removes the sessions that marked its days.
  - 2. The app keeps those sessions' minutes in the week's total and the app never drops them, on the rule in AMB-13700.
  - 3. The app never shows the habit's streak after the delete.
  - 4. The app never marks a new day for a deleted habit.
  - 5. The app never asks the user whether to keep the habit's days.
  - 6. The app never shows a line about a deleted habit.
  - 7. The app never counts the habit's days as a break in another habit's streak.
- **Data:** habits row removed; sessions keep their own rows.
- **API and events:** DELETE `/api/habits/:id`.
- **UI:** the habit list and the record; states: habit gone, sessions kept.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`, core habits `packages/core/src/habits.ts`.
- **Dependencies:** AMB-11900, AMB-13700, AMB-13200.
- **Acceptance:**
  - [ ] Habit removed.
  - [ ] Sessions kept.
  - [ ] Minutes still counted.
  - [ ] No new days marked.
  - [ ] No line shown.
- **Test plan:** unit (delete a habit), manual script (delete a habit and read the week's total).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` holds the habit shape at commit 37105ab and no rule covers deleting one.
- **Arabic and RTL:** Direction independent.

### AMB-16101 A habit deleted on a day it was already marked

- **Parent / sub-features:** child of AMB-16100, children AMB-16101.1 (the day), AMB-16101.2 (the total), AMB-16101.3 (limits)
- **What it does:** Keeps a marked day in the record when its habit is deleted the same day.
- **Rules and edge cases:**
  - 1. A habit deleted on a day it was marked keeps that day's session and the app never removes it.
  - 2. The app keeps the day counted in the week's total and the app never subtracts it, on the rule in AMB-13700.
  - 3. The app never marks the day again for the deleted habit.
  - 4. The app never shows the day as unmarked for another habit, on the rule in AMB-12900.
  - 5. The app never moves the day's minutes to another habit.
  - 6. The app never shows a line about a habit deleted on a marked day.
  - 7. The app keeps the session's own length and its scene through the delete.
- **Data:** sessions keep their own rows.
- **API and events:** none.
- **UI:** the record; states: day marked, habit gone.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16100, AMB-13700, AMB-12900.
- **Acceptance:**
  - [ ] Day's session kept.
  - [ ] Still counted.
  - [ ] Not marked again.
  - [ ] Minutes not moved.
  - [ ] No line shown.
- **Test plan:** unit (delete on a marked day), manual script (mark a day, delete the habit, open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a delete on a marked day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16102 A habit deleted and made again with the same name

- **Parent / sub-features:** child of AMB-16100, children AMB-16102.1 (the new habit), AMB-16102.2 (the streak), AMB-16102.3 (limits)
- **What it does:** Keeps a new habit with an old name from inheriting the old habit's streak.
- **Rules and edge cases:**
  - 1. A habit made again with a deleted habit's name starts with no streak and the app never carries the old one over.
  - 2. The app keeps the old habit's sessions in the record and the app never links them to the new habit.
  - 3. The app never marks the new habit's days from the old habit's history.
  - 4. The app shows the two habits as different in the record and the app never merges their minutes.
  - 5. The app never shows a line about a name that was used before.
  - 6. The app never restores the deleted habit instead of making a new one.
  - 7. The app keeps the new habit's own reminder and never copies the old one's, on the rule in AMB-13900.
- **Data:** habits rows kept apart by id.
- **API and events:** POST `/api/habits` makes a new row.
- **UI:** the habit list; states: new habit, no streak.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16100, AMB-13900.
- **Acceptance:**
  - [ ] No streak carried.
  - [ ] Old sessions unlinked.
  - [ ] No days marked from history.
  - [ ] Minutes kept apart.
  - [ ] Reminder not copied.
- **Test plan:** unit (new habit with an old name), manual script (delete a habit and make it again).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a habit made again with an old name at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16103 A habit deleted on another device

- **Parent / sub-features:** child of AMB-16100, children AMB-16103.1 (the delete), AMB-16103.2 (this device), AMB-16103.3 (limits)
- **What it does:** Keeps this device's list and record right when a habit is deleted elsewhere.
- **Rules and edge cases:**
  - 1. A habit deleted on another device leaves this device's list on the next load and the app never keeps it.
  - 2. The app keeps this device's sessions and their minutes and the app never drops them, on the rule in AMB-5800.
  - 3. The app never asks this device's user to confirm the delete.
  - 4. The app never marks a day for the habit on this device after the delete.
  - 5. The app never shows a line about another device.
  - 6. A delete made on this device while offline is sent when it is back online and the app never keeps the habit until then in the record's totals, on the rule in AMB-13700.
  - 7. The app never restores a habit because a device still had it open.
- **Data:** habits read at the list's load.
- **API and events:** the delete reaches the other device.
- **UI:** the habit list; states: habit gone here.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16100, AMB-5800, AMB-13700.
- **Acceptance:**
  - [ ] Habit gone here.
  - [ ] Sessions kept.
  - [ ] No confirmation asked.
  - [ ] No line shown.
  - [ ] Not restored by an open device.
- **Test plan:** unit (remote delete), manual script (delete a habit on a second device).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a delete on another device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16104 What deleting a habit never does

- **Parent / sub-features:** child of AMB-16100, children AMB-16104.1 (no session loss), AMB-16104.2 (no report), AMB-16104.3 (limits)
- **What it does:** Keeps a delete from taking sessions, minutes or a message with it.
- **Rules and edge cases:**
  - 1. Deleting a habit never deletes a session and never lowers the week's total, on the rule in AMB-13700.
  - 2. The app never deletes the scenes a habit was linked to, on the rule in AMB-3300.
  - 3. The app never reports a delete and never counts deleted habits.
  - 4. The app never tells another person that a habit was deleted.
  - 5. The app never shows a line telling the user their streak is lost.
  - 6. The app never keeps a deleted habit's reminder, on the rule in AMB-13900.
  - 7. The help states in one sentence that deleting a habit keeps its sessions in the record.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16100, AMB-13700, AMB-3300.
- **Acceptance:**
  - [ ] No session deleted.
  - [ ] Scenes kept.
  - [ ] Nothing reported.
  - [ ] Nobody told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (delete a habit and open the record and the scene list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a habit delete may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
