# 19.5 Planner views, reminders and nudges

**Status:** reachable - `apps/web/app/planner/page.tsx` exists and the import graph reaches it; `apps/web/tests/sp-schedule-page-integration.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..137. The reminder and notification modules exist (`packages/core/src/tasks/reminders.ts`, `packages/core/src/reminders`, `packages/core/src/notification-center`), and the pages `apps/web/app/planner/page.tsx`, `apps/web/app/schedule/page.tsx` and `apps/web/app/workload/page.tsx` exist. Nothing in this file claims a notification behaviour that was not read in those modules.

### PLN-140 Planner views: day, week, agenda

- **Parent / sub-features:** area 19 planning. Children PLN-141 (reminders), PLN-145 (nudges).
- **What it does:** The same blocks and tasks appear in three views: a day column, a week grid and a plain agenda list. Each view states its range, and switching views keeps the selected date.
- **Rules and edge cases:**
  - 1. The day view shows one local day from the day boundary in CAL-004, with blocks placed by their start and end.
  - 2. The week view uses the user's week start (CAL-001) and shows seven columns, with the rest day marked.
  - 3. The agenda lists the next 14 days as rows, with an empty day shown as a row saying nothing is planned.
  - 4. Switching view keeps the date under the cursor or the selected date, whichever the user last touched.
  - 5. All three views read the same query and the same time zone, so a block cannot appear in one and not another.
  - 6. A block that overlaps another is drawn with an overlap mark in the day and week views and listed twice in the agenda, because a list cannot show overlap.
  - 7. A view with no blocks shows one action, build a plan, instead of an empty grid.
  - 8. The chosen view is remembered per device and does not sync, because a phone and a desktop want different defaults.
- **Data:** none new; reads blocks and tasks.
- **API and events:** `GET /api/planner/view?range=day|week|agenda&date=`. Events: none.
- **UI:** three views on `apps/web/app/planner/page.tsx` (exists) with a view switch that keeps the date.
- **Repo placement:** `packages/core/src/planner/views.ts` (`new`), pages `apps/web/app/planner` and `apps/web/app/schedule` (exist).
- **Dependencies:** CAL-001, CAL-004, PLN-110.
- **Acceptance:**
  - [ ] A block appears in all three views for the same date.
  - [ ] The week starts on the user's first day.
  - [ ] Switching view keeps the selected date.
  - [ ] An empty day is a row in the agenda and an empty state in the grid.
- **Test plan:** unit tests over a fixture with one block and one overlap; UI tests for the three views; a test that the same query backs all three.
- **Sources:** our design; the calendar and agenda ideas are compared with `../research/ticktick-inventory-01-task-workflow.md` section 5 (official docs, not tested, Arabic UI unverified).
- **Baseline:** `[~]` a planner page and a schedule page exist; the three named views and the shared query are `[ ]`.
- **Arabic and RTL:** The week grid mirrors and the day columns read right to left; times use locale digits; the agenda keeps the date on the leading side.

### PLN-141 Reminders that fire once and never twice

- **Parent / sub-features:** PLN-140. Children PLN-142 (quiet hours).
- **What it does:** A task or a block can carry a reminder at a time before it starts. The reminder fires once on the device, is cancelled when the item moves, and a duplicate is never delivered.
- **Rules and edge cases:**
  - 1. A reminder is an offset before the start: 5, 10, 15, 30, 60 minutes or one day (`proposal`), plus an absolute time.
  - 2. Moving the item reschedules its reminder, and the old scheduled notification is cancelled first, so a moved item never reminds at the old time.
  - 3. Completing the item cancels its reminder.
  - 4. A reminder that fires while the app is closed is delivered by the platform scheduler, and the app reconciles on open so the same reminder is not shown again.
  - 5. A reminder never fires for a block in the past, and a reminder whose time has already passed when it is set is refused with the reason.
  - 6. The delivery record is kept locally for 7 days (`proposal`) so a duplicate can be detected.
  - 7. Reminders survive a device restart where the platform allows it, and the settings screen says when the platform does not.
  - 8. A reminder is not a calendar event and does not appear in an exported calendar file.
- **Data:** reminder rows already exist in the tasks module (`packages/core/src/tasks/reminders.ts`); the delivery record is local.
- **API and events:** existing reminder handlers under `apps/web/src/server/handlers/tasks-reminders` (exists). Events: reminder.scheduled, reminder.fired, reminder.cancelled.
- **UI:** a reminder picker on the task row and a list in the task detail.
- **Repo placement:** `packages/core/src/tasks/reminders.ts` (exists), `packages/core/src/reminders` (exists), handler folder `apps/web/src/server/handlers/tasks-reminders` (exists).
- **Dependencies:** PLN-110, CAL-004, area 13 notifications.
- **Acceptance:**
  - [ ] Moving an item cancels the old notification and schedules the new one.
  - [ ] Completing an item cancels its reminder.
  - [ ] A reminder set for a past time is refused.
  - [ ] No reminder appears twice after the app reopens.
- **Test plan:** unit tests for reschedule and cancel; a device test with the app closed; a test that a duplicate is suppressed by the delivery record.
- **Sources:** our design; the reminders module is verified to exist. Vendor reminder behaviour is compared with `../research/ticktick-inventory-01-task-workflow.md` section 4 (official docs, not tested).
- **Baseline:** `[~]` reminder storage and handlers exist; the reschedule-on-move rule and the delivery record are `[ ]`.
- **Arabic and RTL:** The picker shows relative offsets as translated phrases; absolute times use the user's format.

### PLN-142 Quiet hours and what they suppress

- **Parent / sub-features:** PLN-141.
- **What it does:** The user sets quiet hours. During them, reminders are held and delivered after the window, and social notifications are muted. A safety-relevant notification is never held.
- **Rules and edge cases:**
  - 1. Quiet hours are a start and end time per weekday, with an option for every day.
  - 2. A held reminder is delivered at the end of the window with a note that it was held, not silently dropped.
  - 3. A held reminder whose item already started is not delivered at all, because a late reminder for a past block is noise.
  - 4. Social notifications (SOC range) are muted for the window and appear as one summary afterwards.
  - 5. Account security notices, a failed sync that needs a decision, and a data-loss warning are never held.
  - 6. Quiet hours follow the user's time zone, including a change of zone, and a travel notice is shown once when the window moves.
  - 7. The setting is per account and syncs, unlike the view choice in PLN-140.
  - 8. A user with no quiet hours set receives nothing held, and the app never applies a default window silently.
- **Data:** `quiet_hours` per weekday in settings (`proposal`).
- **API and events:** `PUT /api/settings/quiet-hours`. Events: reminder.held, reminder.released.
- **UI:** a settings panel with a week strip and an explicit empty state.
- **Repo placement:** `packages/core/src/reminders/quiet.ts` (`new`), `packages/core/src/notification-center` (exists).
- **Dependencies:** PLN-141, CAL-004, area 13.
- **Acceptance:**
  - [ ] A reminder inside the window is delivered at the end with a held note.
  - [ ] A reminder for an item that already started is dropped.
  - [ ] A security notice is delivered during quiet hours.
  - [ ] No default window applies when the user set none.
- **Test plan:** unit tests with a fixed instant inside and outside the window; a test for each never-held kind; UI test for the empty state.
- **Sources:** our design.
- **Baseline:** `[ ]` no quiet hours.
- **Arabic and RTL:** The week strip mirrors; times use locale digits; the held note is a translated sentence.

### PLN-143 The today list and its ordering rules

- **Parent / sub-features:** PLN-140.
- **What it does:** Today shows what to do next in a stated order: overdue items first, then blocks in progress, then scheduled tasks by time, then reviews, then unscheduled tasks with a deadline. The order is written on the screen.
- **Rules and edge cases:**
  - 1. Overdue tasks come first, oldest deadline first.
  - 2. A block in progress comes before anything not started.
  - 3. Scheduled tasks follow by start time, then reviews, then unscheduled tasks with a deadline.
  - 4. A task with no date and no deadline is in a separate later group, not mixed in.
  - 5. Completed items collapse to a count and are not reordered when one is undone.
  - 6. The order never changes because of a score, a streak or a league position.
  - 7. A task pinned by the user stays at the top of its group and shows a pin mark.
  - 8. The ordering is one pure function, so the today list and any digest use the same order.
- **Data:** none new.
- **API and events:** existing today handler (`packages/core/src/tasks/today.ts` exists).
- **UI:** the today list with the order stated in one line at the top.
- **Repo placement:** `packages/core/src/tasks/today.ts` (exists), extended with a single ordering function.
- **Dependencies:** PLN-103, PLN-110.
- **Acceptance:**
  - [ ] An overdue task outranks a scheduled one.
  - [ ] A pinned task stays at the top of its group.
  - [ ] Undoing a completion does not reorder the rest.
  - [ ] The order line on screen matches the function.
- **Test plan:** unit table tests per rule; UI test for the pinned mark and the order line.
- **Sources:** our design; `packages/core/src/tasks/today.ts` exists and already selects tasks for the day.
- **Baseline:** `[~]` `today.ts` exists; the stated order and the pin are `[ ]`.
- **Arabic and RTL:** The order line is a translated sentence; the pin sits on the leading side.

### PLN-144 Week view: capacity, load and the rest day

- **Parent / sub-features:** PLN-140, PLN-126.
- **What it does:** The week view shows planned minutes against capacity per day, marks the rest day, and warns when a day is over capacity without blocking anything.
- **Rules and edge cases:**
  - 1. Each column shows planned minutes and capacity minutes as two numbers, and a bar only when both exist.
  - 2. The rest day is marked with a word and keeps any block the user placed on it deliberately.
  - 3. A day over capacity shows the overflow in minutes, and the warning does not prevent adding more.
  - 4. Capacity comes from PLN-126, so a change there changes the week view.
  - 5. Dragging a block to another day updates the plan and re-checks capacity for both days.
  - 6. A week with no plan shows one action to build a plan from the course list.
  - 7. The totals row at the bottom sums planned and capacity for the week and uses the same numbers as the day view.
  - 8. Nothing in the week view creates a review. It shows the review forecast as a separate row.
- **Data:** none new.
- **API and events:** `GET /api/planner/week`. Events: block.moved.
- **UI:** week grid with per-column numbers and the totals row.
- **Repo placement:** `packages/core/src/planner/week.ts` (`new`), page `apps/web/app/planner/page.tsx` (exists).
- **Dependencies:** PLN-126, PLN-140, PLN-110.
- **Acceptance:**
  - [ ] Planned and capacity appear as two numbers per day.
  - [ ] A rest day keeps a deliberately placed block.
  - [ ] Overflow is shown in minutes and does not block adding.
  - [ ] The totals row matches the day view numbers.
- **Test plan:** unit tests over a fixture week with one over-capacity day; UI test for the totals row; a drag test.
- **Sources:** our design.
- **Baseline:** `[ ]` no week capacity view.
- **Arabic and RTL:** Columns mirror so the first day sits on the right; numbers use locale digits; the totals row keeps the same order as the columns.

### PLN-145 Nudges that respect the plan

- **Parent / sub-features:** PLN-140, PLN-142.
- **What it does:** The app can send one nudge a day when a planned block is about to start and the app is not open. It never sends more than one, never repeats after a dismissal, and never mentions a streak.
- **Rules and edge cases:**
  - 1. At most one plan nudge per local day (`proposal`), and the setting can turn it off entirely.
  - 2. The nudge is tied to a block that starts within 10 minutes and has not started.
  - 3. A dismissed nudge is not repeated for the same block.
  - 4. The nudge never mentions a streak, a rank or a comparison with other people.
  - 5. Quiet hours hold it like any reminder (PLN-142).
  - 6. A day with no blocks produces no nudge.
  - 7. The nudge text names the course and the block length, and nothing about the person.
  - 8. Nudge delivery is counted locally so the one-a-day rule is testable, and the count is never uploaded.
- **Data:** local delivery record; no table.
- **API and events:** local scheduling only. Events: nudge.scheduled, nudge.dismissed.
- **UI:** a settings toggle with one example sentence.
- **Repo placement:** `packages/core/src/planner/nudges.ts` (`new`), `packages/core/src/notification-center` (exists).
- **Dependencies:** PLN-141, PLN-142, PLN-110.
- **Acceptance:**
  - [ ] Two blocks on one day produce at most one nudge.
  - [ ] A dismissed nudge is not repeated for that block.
  - [ ] No nudge text contains a streak or a rank.
  - [ ] A day with no blocks produces none.
- **Test plan:** unit tests with a fake clock over a two-block day; a copy review; UI test for the toggle.
- **Sources:** our design. The absence of streak pressure is deliberate and matches the tone rule in the writing guide, not a vendor decision.
- **Baseline:** `[ ]` no nudge.
- **Arabic and RTL:** The example sentence is a full translated string with the course name inline; the time uses the user's format.

### PLN-146 What the planner shows a second device

- **Parent / sub-features:** PLN-140, area 12.
- **What it does:** Two devices show the same plan. A block edited on one appears on the other after sync, and a conflicting edit is shown rather than silently resolved.
- **Rules and edge cases:**
  - 1. Blocks and tasks sync through the existing sync model in `packages/db/src/sync.ts`, with natural keys and tombstones.
  - 2. A block edited on both devices produces a conflict entry naming both values, and the user picks one.
  - 3. The selected view and the scroll position are per device and never sync.
  - 4. A reminder is scheduled on the device that owns it, and a reminder created on a device that is offline is scheduled when it syncs.
  - 5. A deletion on one device removes the block on the other, and the tombstone prevents it reappearing.
  - 6. A day boundary change on one device (a zone change) does not move blocks on the other until the other reads the new zone.
  - 7. The plan header shows the last sync time when the device has been offline for more than an hour.
  - 8. An offline device can still add blocks, and they merge on reconnect by the same conflict rule.
- **Data:** existing sync tables; no new table.
- **API and events:** existing sync routes (`packages/db/src/sync.ts`). Events: block.conflict.
- **Acceptance:**
  - [ ] A block added on one device appears on the other after sync.
  - [ ] A conflicting edit shows both values and waits for a choice.
  - [ ] A deleted block does not reappear after a resync.
  - [ ] The view choice and scroll position do not sync.
- **UI:** a conflict sheet with the two values and a last sync line.
- **Repo placement:** `packages/db/src/sync.ts` (exists), `packages/core/src/planner/conflicts.ts` (`new`).
- **Dependencies:** PLN-110, area 12, CAL-004.
- **Acceptance:**
  - [ ] A block added on one device appears on the other after sync.
  - [ ] A conflicting edit shows both values and waits for a choice.
  - [ ] A deleted block does not reappear.
  - [ ] The view choice does not sync.
- **Test plan:** a two-device manual script; unit tests for the conflict rule; a test that a tombstone survives a resync.
- **Sources:** our design; the sync model is named in `LANES.md` and exists in `packages/db/src/sync.ts`.
- **Baseline:** `[~]` sync exists; planner-specific conflict handling is `[ ]`.
- **Arabic and RTL:** The conflict sheet shows both values with `dir=auto`; the sync line is a translated sentence.
