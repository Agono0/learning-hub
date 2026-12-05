# 08.137 Ambient focus: the week's total

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The session record is AMB-9100 and the month view is AMB-13000. Habits are counted in `packages/core/src/habits.ts` and the widget grid is `apps/web/src/components/dashboard/widgets.tsx`.

### AMB-13700 The minutes a week holds

- **Parent / sub-features:** child of AMB-13000, children AMB-13700.1 (the number), AMB-13700.2 (the week), AMB-13700.3 (limits)
- **What it does:** Shows one number for the minutes the user spent in sessions this week, so a week can be seen at a glance.
- **Rules and edge cases:**
  - 1. A week's total adds the minutes of every session that started in that week and the app never counts a session twice.
  - 2. The week starts on the day the device's own settings say and the app never uses a fixed day.
  - 3. A session that crosses midnight is split by day, on the rule in AMB-13603, and its minutes reach the right weeks.
  - 4. The total is the app's own sum and the app never shows an estimate.
  - 5. A week with no sessions shows a zero and the app never hides the number.
  - 6. The app never counts a break, a pause or a plan in the total.
  - 7. The app never shows a line about how the total is made.
- **Data:** sessions.minutes_by_day read and summed; no new table.
- **API and events:** none; the sum is made on the device from the record it holds.
- **UI:** the record screen; states: total shown, week with nothing, week in progress.
- **Repo placement:** core focus module (new), web component `apps/web/src/components/dashboard/widgets.tsx`, db repo for sessions (path unknown at 37105ab).
- **Dependencies:** AMB-9100, AMB-13000, AMB-13603.
- **Acceptance:**
  - [ ] Every session counted once.
  - [ ] Week start from the device.
  - [ ] Midnight split respected.
  - [ ] Zero shown for an empty week.
  - [ ] Pauses and plans left out.
- **Test plan:** unit (sum over a week with a midnight session), UI (record screen), manual script (compare a hand count with the total).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws session widgets at commit 37105ab and carries no weekly total.
- **Arabic and RTL:** The total uses Arabic numerals under the numbers research file, and hours and minutes are written with the words the page's language uses.

### AMB-13701 A week the user has not finished

- **Parent / sub-features:** child of AMB-13700, children AMB-13701.1 (the running total), AMB-13701.2 (the words), AMB-13701.3 (limits)
- **What it does:** Shows a week in progress as it stands, without pretending the week is over or guessing what is left.
- **Rules and edge cases:**
  - 1. A week in progress shows the minutes so far and the app never fills in a projection for the rest.
  - 2. The app never shows a target the user did not set and never shows a bar against one.
  - 3. The app never compares this week with last week unless the user asks, on the rule in AMB-13703.
  - 4. A total that changes while the user watches updates once a minute and the app never redraws the whole screen.
  - 5. The app never shows a line about the week not being over.
  - 6. A week in progress keeps the same number after the app is closed and opened again.
  - 7. The app never treats the first day of the week as a reset the user must act on.
- **Data:** sessions.minutes_by_day for the current week.
- **API and events:** none.
- **UI:** the record screen; states: in progress, last day of the week.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-13700.
- **Acceptance:**
  - [ ] Minutes so far only.
  - [ ] No projection.
  - [ ] No target.
  - [ ] Steady number across a reopen.
  - [ ] No line shown.
- **Test plan:** unit (running sum), manual script (watch the total during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no weekly total exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13702 A week whose sessions were counted on two devices

- **Parent / sub-features:** child of AMB-13700, children AMB-13702.1 (the merge), AMB-13702.2 (a repeat), AMB-13702.3 (limits)
- **What it does:** Keeps a week's total whole when the user ran sessions on a phone and on a computer.
- **Rules and edge cases:**
  - 1. A week's total adds sessions from every device the user ran them on and the app never counts one device only.
  - 2. A session that reached the record twice counts once and the app never adds a copy.
  - 3. The app merges by the session's own id and never by its length or its start minute.
  - 4. A device that was offline sends its sessions when it is back online and the app never asks the user to do it.
  - 5. The app never shows a line about two devices.
  - 6. A total shown on one device matches the total on the other within the app's own delay of a minute, proposal.
  - 7. The app never drops a session that arrived after the week ended.
- **Data:** sessions carry a device id and a session id; the merge keeps one row per session id, migration 040.
- **API and events:** the app's own sync path writes sessions; emits nothing new.
- **UI:** the record screen; states: merged, waiting for a device.
- **Repo placement:** core focus module, db repo for sessions (path unknown).
- **Dependencies:** AMB-13700, AMB-13702.
- **Acceptance:**
  - [ ] Every device counted.
  - [ ] A repeat counts once.
  - [ ] Merge by session id.
  - [ ] No line about devices.
  - [ ] Totals match across devices.
- **Test plan:** unit (merge two devices), manual script (run a session on two devices in one week).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross device merge rule exists for sessions at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13703 This week against last week

- **Parent / sub-features:** child of AMB-13700, children AMB-13703.1 (the compare), AMB-13703.2 (the words), AMB-13703.3 (limits)
- **What it does:** Shows two weeks side by side only when the user asks, with the numbers as they stand.
- **Rules and edge cases:**
  - 1. A comparison of two weeks appears when the user asks for it and the app never shows it on its own.
  - 2. The app shows both numbers and the difference in minutes and the app never shows a percentage alone.
  - 3. The app never calls a smaller week worse and never calls a larger week better.
  - 4. The app never shows a comparison for a week the user has no record for.
  - 5. The app never keeps the comparison on screen after the user leaves the screen.
  - 6. The app never shows a line about a change in the user's habits.
  - 7. A comparison of two empty weeks shows two zeros and the app never hides the difference.
- **Data:** sessions.minutes_by_day summed for both weeks.
- **API and events:** none.
- **UI:** the record screen; states: comparison shown, one week empty.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-13700, AMB-13701.
- **Acceptance:**
  - [ ] Shown only on an ask.
  - [ ] Both numbers and the difference.
  - [ ] No judgement in the words.
  - [ ] Two zeros still shown.
  - [ ] Nothing kept on screen.
- **Test plan:** unit (difference between two weeks), copy review, manual script (compare an empty week).
- **Sources:** our design.
- **Baseline:** `[ ]` no comparison view exists at commit 37105ab.
- **Arabic and RTL:** The difference shows a sign before the number in both directions, and Arabic numerals follow the numbers research file.

### AMB-13704 What a week's total never does

- **Parent / sub-features:** child of AMB-13700, children AMB-13704.1 (no target), AMB-13704.2 (no report), AMB-13704.3 (limits)
- **What it does:** Keeps the week's number a plain sum, not a goal, a streak or a measure of the user's worth.
- **Rules and edge cases:**
  - 1. The app never sets a weekly target and never shows a target the user did not set.
  - 2. The app never breaks a streak when a week is small.
  - 3. The app never reports a week's total to a service, including the model features.
  - 4. The app never tells another person how long the user worked in a week.
  - 5. The app never sends a message, a notification or a badge about a week's total.
  - 6. The app never counts a week's total into a habit's own count, on the rule in AMB-11300.
  - 7. The help states in one sentence that a week's total is the sum of the minutes the sessions ran.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-13700, AMB-11300.
- **Acceptance:**
  - [ ] No target.
  - [ ] No streak broken.
  - [ ] Nothing reported.
  - [ ] No message about it.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a weekly total, manual script (open the record after a small week).
- **Sources:** our design.
- **Baseline:** `[ ]` no weekly total exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
