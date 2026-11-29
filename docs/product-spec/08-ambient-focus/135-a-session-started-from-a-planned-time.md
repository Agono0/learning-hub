# 08.135 Ambient focus: a session started from a planned time

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session's record is AMB-9100 and its timer runs through `apps/web/src/lib/use-global-timer.tsx`. The widget that starts a session is AMB-12800.

### AMB-13500 A session the user plans for later today

- **Parent / sub-features:** child of AMB-9100, children AMB-13500.1 (the plan), AMB-13500.2 (the app), AMB-13500.3 (limits)
- **What it does:** Lets the user name a time for a session so the app is ready to start it without the user opening a menu.
- **Rules and edge cases:**
  - 1. A session the user plans keeps its time on the device's own clock and the app never asks a service for it.
  - 2. The app never starts a planned session on its own and only makes the start one press away.
  - 3. A planned session keeps the scene and the length the user chose with it.
  - 4. The app keeps a plan across an app restart and never drops it when the app is closed.
  - 5. The app never plans two sessions for the same minute and keeps the later plan only.
  - 6. A plan made while the app is offline is kept and the app never needs a connection to hold it.
  - 7. The app never shows a line about a plan being made.
- **Data:** sessions.planned_at (timestamp, nullable), sessions.scene_id, sessions.planned_minutes; migration 040.
- **API and events:** none; the plan stays on the device.
- **UI:** the session screen; states: planned, plan passed, plan dropped.
- **Repo placement:** core focus module (new), web lib `apps/web/src/lib/use-global-timer.tsx`, db repo for sessions (path unknown at 37105ab).
- **Dependencies:** AMB-9100, AMB-12800.
- **Acceptance:**
  - [ ] Plan kept on the device clock.
  - [ ] No automatic start.
  - [ ] Scene and length kept.
  - [ ] Plan survives a restart.
  - [ ] One plan per minute.
- **Test plan:** unit (plan stored and read), manual script (plan a session, close and reopen the app).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs a session's clock at commit 37105ab and carries no planned start.
- **Arabic and RTL:** The planned time shows Arabic numerals under the numbers research file and uses the app's own day boundary, not a fixed offset.

### AMB-13501 A planned time that passes without a start

- **Parent / sub-features:** child of AMB-13500, children AMB-13501.1 (the plan), AMB-13501.2 (the words), AMB-13501.3 (limits)
- **What it does:** Lets a planned session go quietly when the user does not start it, with no second chance and no nagging.
- **Rules and edge cases:**
  - 1. A planned time that passes without a start drops the plan and the app never keeps it for later.
  - 2. The app never shows a reminder after a plan passes.
  - 3. The app never counts a plan that passed as a session.
  - 4. The app never moves the plan to the next day on its own.
  - 5. The user plans the session again from the session screen and the app never asks why the last one did not run.
  - 6. A plan that passes while the app is closed is dropped the next time the app opens and the app never starts a session then.
  - 7. The app never shows a line about a missed plan.
- **Data:** sessions.planned_at cleared when the time passes by more than the app's own grace of fifteen minutes, proposal.
- **API and events:** none.
- **UI:** the session screen; states: plan dropped, plan still ahead.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-13500.
- **Acceptance:**
  - [ ] Plan dropped after the grace.
  - [ ] No reminder.
  - [ ] Not counted as a session.
  - [ ] No move to the next day.
  - [ ] No line shown.
- **Test plan:** unit (plan past its time), manual script (plan a session, do not start it, reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no planned start exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13502 A session started from the widget at a planned time

- **Parent / sub-features:** child of AMB-13500, children AMB-13502.1 (the start), AMB-13502.2 (the screen), AMB-13502.3 (limits)
- **What it does:** Starts a planned session from the widget with one press and takes the user straight into the session screen.
- **Rules and edge cases:**
  - 1. A planned session starts from the widget with one press and the app never opens a menu first, on the rule in AMB-12800.
  - 2. The app opens the session screen with the planned scene and length already set.
  - 3. The app never starts the session twice when the user presses twice.
  - 4. A start from the widget at a time other than the plan uses the plan's scene and length and the app never drops the plan.
  - 5. The app never starts a planned session while another session is running and offers the running one instead.
  - 6. The app never shows a line about the plan when the session starts.
  - 7. A start from the widget while the app is locked waits for the user to unlock and never starts in the background.
- **Data:** sessions.started_at, sessions.scene_id, sessions.planned_minutes.
- **API and events:** none.
- **UI:** the widget and the session screen; states: planned, started, another session running.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-13500, AMB-12800.
- **Acceptance:**
  - [ ] One press starts it.
  - [ ] Scene and length pre-set.
  - [ ] No double start.
  - [ ] Running session wins.
  - [ ] No start while locked.
- **Test plan:** unit (double press), UI (widget press), manual script (start from the widget with a session running).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws the session widget at commit 37105ab and carries no planned start.
- **Arabic and RTL:** The widget's numbers use Arabic numerals under the numbers research file and the control sits on the same side in both directions.

### AMB-13503 A plan the user changes

- **Parent / sub-features:** child of AMB-13500, children AMB-13503.1 (the change), AMB-13503.2 (the old plan), AMB-13503.3 (limits)
- **What it does:** Lets the user move a planned session to another time without leaving two plans behind.
- **Rules and edge cases:**
  - 1. A plan the user changes replaces the old time and the app never keeps both.
  - 2. The app keeps the scene and the length across a change unless the user changes them too.
  - 3. The app never moves a plan to a time that has already passed.
  - 4. A change made while the app is offline is kept and the app never loses the plan.
  - 5. The app never shows a line after a change.
  - 6. The user clears a plan with one control and the app never asks why.
  - 7. A cleared plan never starts a session and the app never keeps it hidden.
- **Data:** sessions.planned_at overwritten on a change; no history.
- **API and events:** none.
- **UI:** the session screen; states: changed, cleared, time passed.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-13500, AMB-13501.
- **Acceptance:**
  - [ ] Old time replaced.
  - [ ] Scene and length kept.
  - [ ] No plan in the past.
  - [ ] Clear needs one control.
  - [ ] Cleared plan never starts.
- **Test plan:** unit (plan overwritten), manual script (change a plan twice, clear it).
- **Sources:** our design.
- **Baseline:** `[ ]` no planned start exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13504 What a planned session never does

- **Parent / sub-features:** child of AMB-13500, children AMB-13504.1 (no start), AMB-13504.2 (no reminder), AMB-13504.3 (limits)
- **What it does:** Keeps a plan from turning into an alarm, a notification or a record of the user's day.
- **Rules and edge cases:**
  - 1. The app never starts a session from a plan without a press, on the rule in AMB-13500.
  - 2. The app never shows a notification, an alarm or a sound for a plan.
  - 3. The app never sends a plan to a calendar and never reads one from it.
  - 4. The app never reports a plan and never counts plans in anything the user sees.
  - 5. The app never tells another person that the user planned a session.
  - 6. The app never keeps a plan after the user clears it or after it passes.
  - 7. The help states in one sentence that a plan only puts the start one press away.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-13500.
- **Acceptance:**
  - [ ] No start without a press.
  - [ ] No notification or sound.
  - [ ] No calendar link.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notification path reads a plan, manual script (plan a session with the phone silent).
- **Sources:** our design.
- **Baseline:** `[ ]` no planned start exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
