# 08.187 Ambient focus: the app's notifications turned off

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reminder that arrives while a session runs is AMB-16500 and a reminder the user turns off is AMB-18400. Habits are held in `packages/core/src/habits.ts`.

### AMB-18700 The app's notifications turned off

- **Parent / sub-features:** child of AMB-16500, children AMB-18700.1 (the setting), AMB-18700.2 (the app), AMB-18700.3 (limits)
- **What it does:** Keeps the app working when the device will not show its notifications.
- **Rules and edge cases:**
  - 1. An app whose notifications the device will not show runs sessions and records them as usual, on the rule in AMB-4000.
  - 2. The app never shows a line asking the user to turn notifications on.
  - 3. The app never shows the setting's own state inside a session.
  - 4. The app keeps a habit's own reminder time as the user set it.
  - 5. The app never sends a reminder through another app to get round the setting.
  - 6. The app never treats a missing reminder as a missed session, on the rule in AMB-11900.
  - 7. A user who turns notifications back on finds their reminders arriving at their own times.
- **Data:** none.
- **API and events:** none.
- **UI:** the settings screen; states: notifications off.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-16500, AMB-4000, AMB-11900.
- **Acceptance:**
  - [ ] Sessions run.
  - [ ] No prompt shown.
  - [ ] Reminder times kept.
  - [ ] No other route used.
  - [ ] Reminders return.
- **Test plan:** unit (notification permission off), manual script (turn off notifications and run a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` holds a habit's reminder at commit 37105ab and no rule covers a device that will not show notifications.
- **Arabic and RTL:** Direction independent.

### AMB-18701 A reminder that would have arrived during a session

- **Parent / sub-features:** child of AMB-18700, children AMB-18701.1 (the reminder), AMB-18701.2 (the session), AMB-18701.3 (limits)
- **What it does:** Keeps a reminder missed for a session from being treated as a miss.
- **Rules and edge cases:**
  - 1. A reminder that would have arrived during a session is not shown and the app never treats the habit as missed, on the rule in AMB-16500.
  - 2. The app keeps the habit's day marked by the session that ran, on the rule in AMB-13200.
  - 3. The app never shows the reminder after the session ends.
  - 4. The app never counts the reminder as unanswered.
  - 5. The app keeps the habit's own time for the next day.
  - 6. The app never shows a line about a missed reminder.
  - 7. A user who ran no session that day sees the reminder on the next day on its own time.
- **Data:** the habit's own day.
- **API and events:** none.
- **UI:** the session screen; states: reminder time passing.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18700, AMB-16500, AMB-13200.
- **Acceptance:**
  - [ ] No reminder shown.
  - [ ] Day marked by the session.
  - [ ] No reminder after the end.
  - [ ] Habit time kept.
  - [ ] Next day reminder arrives.
- **Test plan:** unit (reminder during a session), manual script (run a session across a habit's reminder time).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reminder that falls inside a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18702 A reminder the device holds back

- **Parent / sub-features:** child of AMB-18700, children AMB-18702.1 (the hold), AMB-18702.2 (the user), AMB-18702.3 (limits)
- **What it does:** Keeps a device that holds reminders back from marking a habit late.
- **Rules and edge cases:**
  - 1. A reminder the device holds back and shows an hour later leaves the habit's own time as the user set it.
  - 2. The app never marks the habit late or missed for a reminder the device delayed.
  - 3. The app never shows a line about a delay.
  - 4. The app keeps the habit's own day as the user's day, on the rule in AMB-13200.
  - 5. The app never sends a second reminder for the same time.
  - 6. The app never changes the habit's time for a delay.
  - 7. A user who starts a session after a late reminder finds the habit's day marked once.
- **Data:** none.
- **API and events:** none.
- **UI:** the habit screen; states: reminder delayed.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18700, AMB-13200.
- **Acceptance:**
  - [ ] Time unchanged.
  - [ ] Not marked late.
  - [ ] No delay line.
  - [ ] No second reminder.
  - [ ] Day marked once.
- **Test plan:** unit (delayed reminder), manual script (hold notifications and let one arrive late).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reminder the device holds back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18703 A session started from a reminder

- **Parent / sub-features:** child of AMB-18700, children AMB-18703.1 (the press), AMB-18703.2 (the session), AMB-18703.3 (limits)
- **What it does:** Keeps a session started from a reminder tied to the habit that sent it.
- **Rules and edge cases:**
  - 1. A session started from a reminder opens with the habit's own scene and length and the app never starts a session with no habit.
  - 2. The app keeps the habit's own day marked by that session, on the rule in AMB-13200.
  - 3. The app never starts a session when the reminder is dismissed without a press.
  - 4. The app never shows a line about a reminder inside the session.
  - 5. The app keeps the user's own volume for the habit's scene.
  - 6. The app never counts a reminder press as two sessions, on the rule in AMB-18602.
  - 7. A reminder for a habit the user turned off never appears, on the rule in AMB-18400.
- **Data:** the habit's own scene and length.
- **API and events:** none.
- **UI:** the session screen; states: started from a reminder.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18700, AMB-13200, AMB-18400.
- **Acceptance:**
  - [ ] Habit's scene used.
  - [ ] Day marked.
  - [ ] No session on a dismissal.
  - [ ] One session per press.
  - [ ] Turned off habits silent.
- **Test plan:** unit (start from a reminder), manual script (press a reminder and check the habit's day).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session started from a reminder at commit 37105ab.
- **Arabic and RTL:** The reminder keeps the user's own direction.

### AMB-18704 What a turned off notification never does

- **Parent / sub-features:** child of AMB-18700, children AMB-18704.1 (no other route), AMB-18704.2 (no report), AMB-18704.3 (limits)
- **What it does:** Keeps a device setting from being worked around, used to judge a user or reported.
- **Rules and edge cases:**
  - 1. A turned off notification is never worked around by a sound, a badge or another app, on the rule in AMB-18700.
  - 2. The app never changes the device's own notification settings.
  - 3. The app never reports whether a user's device shows its notifications.
  - 4. The app never tells a focus partner that a user's reminders are off, on the rule in AMB-3600.
  - 5. The app never asks for the setting on every launch.
  - 6. The app never counts a missing reminder as a habit the user dropped.
  - 7. The help states in one sentence that sessions do not depend on notifications.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18700, AMB-3600.
- **Acceptance:**
  - [ ] No workaround.
  - [ ] Device settings untouched.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (turn notifications off and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a turned off notification may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
