# 08.139 Ambient focus: a reminder the user sets for a habit

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Habits and their thresholds live in `packages/core/src/habits.ts` and a habit's mark is AMB-11300. The widget grid is `apps/web/src/components/dashboard/widgets.tsx`.

### AMB-13900 A habit with a time the user picks

- **Parent / sub-features:** child of AMB-11300, children AMB-13900.1 (the time), AMB-13900.2 (the habit), AMB-13900.3 (limits)
- **What it does:** Lets the user name a time of day for a habit so the app can put the habit in front of them then.
- **Rules and edge cases:**
  - 1. A habit with a time the user picks keeps that time on the device's own clock and the app never asks a service for it.
  - 2. The app never gives a habit a time on its own and never sets one from another habit.
  - 3. A habit with no time stays in the app and the app never shows a line asking for one.
  - 4. The app keeps the time across a restart and never drops it when the app closes.
  - 5. The app never moves a habit's time because the user marked it early or late.
  - 6. A time set while the app is offline is kept and the app never needs a connection to hold it.
  - 7. The app never shows a line after a time is set.
- **Data:** habits.reminder_minute (smallint, minutes from midnight, nullable), migration 040.
- **API and events:** PATCH `/api/habits/:id` with `reminder_minute`; emits `habit.updated`.
- **UI:** the habit's own screen; states: time set, no time, saving.
- **Repo placement:** core habits module `packages/core/src/habits.ts`, db repo `packages/db/src/repos/habits.ts`, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-11300.
- **Acceptance:**
  - [ ] Time kept on the device clock.
  - [ ] No time given automatically.
  - [ ] Habit without a time is fine.
  - [ ] Time survives a restart.
  - [ ] No line shown.
- **Test plan:** unit (reminder stored and read), handler test (PATCH the time), manual script (set a time, reopen the app).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` counts habit days at commit 37105ab and carries no reminder time.
- **Arabic and RTL:** The time shows Arabic numerals under the numbers research file and uses the device's own twelve or twenty four hour form.

### AMB-13901 A habit brought forward at its time

- **Parent / sub-features:** child of AMB-13900, children AMB-13901.1 (the bring forward), AMB-13901.2 (the screen), AMB-13901.3 (limits)
- **What it does:** Puts a habit in front of the user at its time, once, without a sound or a badge that nags.
- **Rules and edge cases:**
  - 1. A habit brought forward at its time shows once and the app never shows it again that day.
  - 2. The app shows the habit's name and its own control to mark it and the app never opens the habit's screen on its own.
  - 3. The app never plays a sound for a habit's time.
  - 4. The app never shows the habit when the app is closed and shows it the next time the app opens instead.
  - 5. A habit already marked that day is not brought forward and the app never shows it again, on the rule in AMB-11300.
  - 6. The app never brings a habit forward at a time the user has passed by more than the app's own hour, proposal.
  - 7. The app never shows a line about a habit's time arriving.
- **Data:** habits.last_shown_on (date), migration 040.
- **API and events:** none.
- **UI:** the today screen; states: shown, marked already, time passed.
- **Repo placement:** core habits module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-13900, AMB-11300.
- **Acceptance:**
  - [ ] Shown once a day.
  - [ ] Mark control on the card.
  - [ ] No sound.
  - [ ] Marked habit not shown.
  - [ ] Old time not shown.
- **Test plan:** unit (show once a day), UI (today screen), manual script (set a time a minute ahead and wait).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws habit widgets at commit 37105ab and carries no bring forward rule.
- **Arabic and RTL:** The card's name and time follow the page's direction and the time uses the device's own numeral form.

### AMB-13902 A habit brought forward on a day it was already marked

- **Parent / sub-features:** child of AMB-13900, children AMB-13902.1 (the mark), AMB-13902.2 (the words), AMB-13902.3 (limits)
- **What it does:** Keeps a habit out of the user's way once it is marked, even when its time comes later in the day.
- **Rules and edge cases:**
  - 1. A habit marked before its time is not brought forward and the app never shows the card again that day.
  - 2. The app keeps the mark and the app never unmarks a habit because its time passed.
  - 3. A habit marked twice in a day counts once, on the rule in AMB-11900.
  - 4. The app never shows a line saying the habit is done for the day.
  - 5. A habit marked after its time stays marked and the app never brings it forward the next day from that mark.
  - 6. The app never moves the mark to the next day and never carries it over.
  - 7. A habit marked while the app is offline keeps the mark and the app sends it when the app is back online.
- **Data:** habits marks table, one row per habit and day.
- **API and events:** PATCH `/api/habits/:id/mark`; emits `habit.marked`.
- **UI:** the today screen; states: marked, marked early, marked offline.
- **Repo placement:** core habits module `packages/core/src/habits.ts`, db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-13901, AMB-11300, AMB-11900.
- **Acceptance:**
  - [ ] Marked habit not shown.
  - [ ] Mark kept.
  - [ ] One mark a day.
  - [ ] No line shown.
  - [ ] Offline mark kept.
- **Test plan:** unit (mark before the time), manual script (mark a habit, wait for its time).
- **Sources:** our design.
- **Baseline:** `[ ]` no reminder and no bring forward rule exist at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13903 A habit's time the user moves

- **Parent / sub-features:** child of AMB-13900, children AMB-13903.1 (the move), AMB-13903.2 (today), AMB-13903.3 (limits)
- **What it does:** Lets the user move a habit's time and takes the new time into account the same day.
- **Rules and edge cases:**
  - 1. A habit's time the user moves applies from that moment and the app never waits for the next day.
  - 2. A new time later than now brings the habit forward at that time and the app never shows it twice.
  - 3. A new time already passed does not bring the habit forward that day and the app never shows it late.
  - 4. The app never keeps the old time beside the new one and never shows two cards.
  - 5. A time cleared by the user stops the habit being brought forward and the app never asks for a new one.
  - 6. The app never shows a line after a time is moved.
  - 7. A moved time survives a restart and the app never falls back to the old one.
- **Data:** habits.reminder_minute overwritten; no history.
- **API and events:** PATCH `/api/habits/:id`.
- **UI:** the habit's own screen; states: moved, cleared, time passed.
- **Repo placement:** core habits module, db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-13900, AMB-13901.
- **Acceptance:**
  - [ ] New time applies today.
  - [ ] No double card.
  - [ ] Passed time not shown late.
  - [ ] Cleared time stops the card.
  - [ ] Moved time survives a restart.
- **Test plan:** unit (time overwritten), manual script (move a habit's time twice in one day).
- **Sources:** our design.
- **Baseline:** `[ ]` no reminder time exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13904 What a habit's time never does

- **Parent / sub-features:** child of AMB-13900, children AMB-13904.1 (no push), AMB-13904.2 (no report), AMB-13904.3 (limits)
- **What it does:** Keeps a habit's time from becoming a push, an alarm or a measure of the user's day.
- **Rules and edge cases:**
  - 1. The app never sends a push notification for a habit's time and never rings an alarm.
  - 2. The app never repeats a habit's time and never brings a habit forward more than once a day.
  - 3. The app never reports a habit's time or its marks to a service, including the model features.
  - 4. The app never tells another person that the user marked a habit.
  - 5. The app never shows a streak, a badge or a score for a habit's marks, on the rule in AMB-11300.
  - 6. The app never moves a habit's time on its own to a time the user marked more often.
  - 7. The help states in one sentence that a habit's time puts the habit on the today screen once.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-13900, AMB-11300.
- **Acceptance:**
  - [ ] No push.
  - [ ] Once a day only.
  - [ ] Nothing reported.
  - [ ] No streak or score.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notification path reads a habit time, manual script (mark a habit and check nothing is sent).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` carries no reminder at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
