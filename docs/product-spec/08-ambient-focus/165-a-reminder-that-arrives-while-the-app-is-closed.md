# 08.165 Ambient focus: a reminder that arrives while the app is closed

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reminder the user sets for a habit is AMB-13900 and notifications are AMB-3400. Reminders are stored through `packages/db/src/repos/habits.ts`.

### AMB-16500 A reminder that arrives while the app is closed

- **Parent / sub-features:** child of AMB-13900, children AMB-16500.1 (the reminder), AMB-16500.2 (the tap), AMB-16500.3 (limits)
- **What it does:** Delivers a habit's reminder when the app is closed and opens the right place when the user taps it.
- **Rules and edge cases:**
  - 1. A reminder arrives at its time while the app is closed and the app never waits for the user to open it.
  - 2. A tap on the reminder opens the habit it belongs to and the app never opens the app's first screen.
  - 3. The app never sends two reminders for one habit on one day, on the rule in AMB-13900.
  - 4. The app never sends a reminder for a habit the user deleted, on the rule in AMB-16100.
  - 5. The app never sends a reminder while a session runs and shows it after the session ends, on the rule in AMB-3400.
  - 6. The app never shows the reminder's text in another language than the app's own.
  - 7. The app never counts a reminder as a session or as a marked day, on the rule in AMB-13200.
- **Data:** habits.reminderAt per habit.
- **API and events:** the system's own notification for the habit.
- **UI:** the notification and the habit screen; states: delivered, tapped.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`, app shell (path unknown at 37105ab).
- **Dependencies:** AMB-13900, AMB-3400, AMB-16100.
- **Acceptance:**
  - [ ] Reminder arrives with the app closed.
  - [ ] Tap opens the habit.
  - [ ] One reminder a day.
  - [ ] None for a deleted habit.
  - [ ] Not counted as a session.
- **Test plan:** unit (reminder scheduling), manual script (close the app and wait for a reminder).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/habits.ts` holds habits at commit 37105ab and no rule covers a reminder with the app closed.
- **Arabic and RTL:** The reminder's text follows the app's direction and its time keeps the app's own digits.

### AMB-16501 A reminder the device held while it was off

- **Parent / sub-features:** child of AMB-16500, children AMB-16501.1 (the wait), AMB-16501.2 (the words), AMB-16501.3 (limits)
- **What it does:** Keeps a reminder that could not arrive on time from arriving at the wrong hour.
- **Rules and edge cases:**
  - 1. A reminder the device held while it was off arrives when the device is back on if its day is not over and the app never sends it at a later hour silently.
  - 2. The app never sends a reminder for a time that has passed by more than a few hours.
  - 3. The app never sends a stack of reminders at once for several missed days.
  - 4. The app never changes the reminder's own time for a late delivery.
  - 5. The app never shows a line about a late reminder in the app.
  - 6. The app keeps the habit's own day unmarked until the user marks it, on the rule in AMB-11900.
  - 7. The app never counts a late reminder as a missed day.
- **Data:** none beyond the habit's reminder.
- **API and events:** the system's own notification.
- **UI:** the notification; states: on time, late, dropped.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16500, AMB-11900.
- **Acceptance:**
  - [ ] Late reminder sent the same day.
  - [ ] Old ones dropped.
  - [ ] No stack of reminders.
  - [ ] Time unchanged.
  - [ ] Day not marked.
- **Test plan:** unit (late reminder), manual script (turn the phone off over a reminder's time).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reminder held by the device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16502 A reminder the user turns off

- **Parent / sub-features:** child of AMB-16500, children AMB-16502.1 (the off), AMB-16502.2 (the habit), AMB-16502.3 (limits)
- **What it does:** Stops a habit's reminders at once when the user turns them off.
- **Rules and edge cases:**
  - 1. A reminder the user turns off is not sent again and the app never sends one that was already scheduled.
  - 2. The app keeps the habit and its days and the app never deletes the habit for a reminder being off, on the rule in AMB-13900.
  - 3. The app never turns the reminder back on for a new day on its own.
  - 4. The app never asks the user why they turned it off.
  - 5. The app never shows a line after the reminder is turned off.
  - 6. The app keeps the habit's own time and only stops sending it.
  - 7. The app never counts a turned off reminder as a missed one.
- **Data:** habits.reminderAt cleared.
- **API and events:** PATCH `/api/habits/:id` with `reminderAt`.
- **UI:** the habit screen; states: reminder on, off.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-16500, AMB-13900.
- **Acceptance:**
  - [ ] No further reminders.
  - [ ] Habit kept.
  - [ ] Not turned on again.
  - [ ] No question asked.
  - [ ] No line shown.
- **Test plan:** unit (turn a reminder off), manual script (turn a reminder off before its time).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers turning a reminder off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16503 A reminder on a device with notifications blocked

- **Parent / sub-features:** child of AMB-16500, children AMB-16503.1 (the block), AMB-16503.2 (the app), AMB-16503.3 (limits)
- **What it does:** Keeps a habit usable when the device blocks the app's notifications.
- **Rules and edge cases:**
  - 1. A habit whose reminders the device blocks still works and the app never refuses to start a session for it.
  - 2. The app shows the habit's own time in the app and the app never claims a reminder was sent.
  - 3. The app never shows a line telling the user their device blocked notifications.
  - 4. The app never asks for notification permission again after a refusal.
  - 5. The app keeps the habit's day unmarked until the user marks it, on the rule in AMB-11900.
  - 6. The app never counts a blocked reminder as a missed day.
  - 7. The app keeps the user's reminder time so it works if they allow notifications later.
- **Data:** habits.reminderAt kept.
- **API and events:** none.
- **UI:** the habit screen; states: notifications allowed, blocked.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`, app shell (path unknown).
- **Dependencies:** AMB-16500, AMB-11900, AMB-3400.
- **Acceptance:**
  - [ ] Habit still works.
  - [ ] Time shown in the app.
  - [ ] No claim of sending.
  - [ ] No repeat request.
  - [ ] Time kept.
- **Test plan:** unit (blocked notifications), manual script (block notifications and open the habit).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers blocked notifications at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16504 What a reminder never does

- **Parent / sub-features:** child of AMB-16500, children AMB-16504.1 (no pressure), AMB-16504.2 (no report), AMB-16504.3 (limits)
- **What it does:** Keeps a reminder from starting a session, marking a day or reporting the user.
- **Rules and edge cases:**
  - 1. A reminder never starts a session and the app never plays a scene from a notification.
  - 2. The app never marks a habit's day because a reminder was sent, on the rule in AMB-13200.
  - 3. The app never shows a reminder for more than one habit at a time.
  - 4. The app never reports how many reminders a user gets and never counts their taps.
  - 5. The app never tells another person that a user's reminder was sent.
  - 6. The app never shows a reminder in a study room or to a focus partner, on the rule in AMB-3600.
  - 7. The help states in one sentence that a reminder opens the habit it belongs to.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16500, AMB-13200, AMB-3600.
- **Acceptance:**
  - [ ] No session started.
  - [ ] No day marked.
  - [ ] One habit per reminder.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (tap a reminder and check the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a reminder may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
