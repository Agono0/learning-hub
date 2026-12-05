# 04.03 Tasks, reminders and planner links

**Status:** reachable - `apps/web/src/lib/task-trash.ts` exists and the import graph reaches it; `apps/web/tests/task-trash-view.test.ts` imports it; not driven in a browser.

Research: `../research/wonderspace-inventory-04-tasks.md` is thin and mostly proposed design, so the entries here are Learning HUB design decisions informed by how Notion databases and Obsidian task lists behave, and are written to be tested. The existing planner, Today and review code is the ground truth for what exists. `../research/todoist-inventory-04-admin-billing-security.md` is vendor claims, not an audit.

## What exists

Today page and planner (`packages/core/src/planner`, `apps/web/app/today`), a habits page, a study plan matrix (`StudyPlannerMatrix.tsx`), task trash (`apps/web/src/lib/task-trash.ts`), and exam countdown ideas in the planner. The spaced repetition task views live in migrations 031 and 032 (`sp_tasks`, `sp_views`) with a task FTS table in migration 035. Checklist blocks and block level tasks do not exist because notes are a Markdown textarea.

### TSK-001 [ ] One task model for blocks and rows

- **Parent / sub-features:** parent area 04. Children TSK-001.1 to TSK-001.4.
- **What it does:** A task is any checklist block or any database row marked as a task. A derived index normalizes both into one shape without copying, so Today can show both and neither source loses ownership.
- **Rules and edge cases:**
  1. Completing a task from Today writes to the source block or row, and the index row updates from the change event rather than a second write.
  2. A task whose source is deleted leaves the index in the same transaction, so no ghost task survives.
  3. Two tasks with identical text on different pages are distinct, because the index is keyed by ref and not by text.
  4. The index is rebuilt from sources on demand and never edited directly; a direct write is refused by the repository.
  5. A task with a due date in a time zone different from the device keeps its original zone and shows the local equivalent.
  6. A checklist block with nested items yields one task per item, and the parent item's progress is derived from its children (TSK-005).
  7. A row task without a title falls back to the first text property, and a row with no text at all is skipped from the index with a warning.
- **Data:** `task_index(ref, source_kind, title, due_at, start_at, estimate_min, priority, done_at, page_id, updated_at)`, rebuilt from sources.
- **API and events:** `GET /api/tasks` reads the index; writes go to the source handlers. Emits `task.indexed` and `task.completed`.
- **UI:** Today, Upcoming and the planner read the index; the source page shows its own checkbox and due chips.
- **Repo placement:** index builder `packages/core/src/tasks/index-builder.ts` (new), repo `packages/db/src/repos/tasks.ts` (extend), tests `packages/core/tests/task-index.test.ts` (new).
- **Dependencies:** BLK-048, DBS-001.
- **Acceptance:**
  - [ ] Completing from Today writes once, to the source.
  - [ ] Deleting a source removes its index row in the same transaction.
  - [ ] Identical text on two pages yields two tasks.
  - [ ] A direct write to the index is refused.
- **Test plan:** unit test for the index builder over a mixed fixture; transaction test for source deletion; time zone test with two zones.
- **Sources:** `../research/notion-inventory-01-databases.md` (tasks as rows, verified at the claim level), `../research/obsidian-inventory-11-editing-syntax.md` (checkbox tasks, verified).
- **Baseline:** [~] `sp_tasks` and `sp_views` exist for spaced repetition views with a task FTS table; there is no unified index over blocks and rows.
- **Arabic and RTL:** Titles render in their own direction, and relative due labels ("due tomorrow") are localized with Arabic plural rules.

### TSK-002 [ ] Recurring tasks

- **Parent / sub-features:** parent TSK-001. Children TSK-002.1 to TSK-002.4.
- **What it does:** A recurrence rule on the task source: daily, weekly on chosen days, monthly on a date or the Nth weekday, and every N days after completion. Completing an instance generates the next one.
- **Rules and edge cases:**
  1. Generation is idempotent: the next instance id derives from the series id and the occurrence date, so a double completion or a retried sync cannot create two.
  2. Skipping an occurrence moves to the next without creating a backlog of missed instances.
  3. Week start and weekend rules follow the workspace setting, including a Saturday week start.
  4. Daylight saving shifts and Cairo's time zone rules use IANA data, never fixed offsets.
  5. A series whose end date has passed stops generating and the last instance stays as a normal task.
  6. Editing "this and following" splits the series at the edited instance and keeps history on the earlier ones.
  7. A task completed early (before its due date) generates the next occurrence from the due date, not from the completion date, unless the rule is the every N days after completion kind.
- **Data:** `task_series(id, source_ref, rule JSON, start_date, end_date, created_at)`; migration 059.
- **API and events:** `POST /api/tasks/[ref]/recurrence`, `DELETE /api/tasks/[ref]/recurrence`; emits `task.recurrence.generated`.
- **UI:** a rule editor with a plain language preview ("every Sat and Tue"), a skip action, snooze, and an end by date.
- **Repo placement:** recurrence engine `packages/core/src/tasks/recurrence.ts` (new), tests `packages/core/tests/recurrence.test.ts` (new).
- **Dependencies:** TSK-001.
- **Acceptance:**
  - [ ] A double completion creates one next instance.
  - [ ] Skipping does not create a backlog.
  - [ ] Cairo daylight saving transitions produce the correct local time.
  - [ ] "This and following" splits without rewriting earlier instances.
- **Test plan:** unit tests across 12 months of Cairo dates including both DST transitions; idempotency test with a retried completion; split test.
- **Sources:** `../research/notion-inventory-03-templates.md` (repeating templates, unknown parts kept), `../research/ticktick-inventory-01-task-workflow.md` (recurrence rules, verified at the claim level).
- **Baseline:** [~] habits have their own recurrence; tasks have none.
- **Arabic and RTL:** The plain language preview is localized, week day names follow the interface language, and the calendar used for monthly rules follows the workspace calendar setting.

### TSK-003 [ ] Reminders and notifications

- **Parent / sub-features:** parent TSK-001. Children TSK-003.1 to TSK-003.3.
- **What it does:** Per task reminders at absolute or relative times ("1 day before due"), delivered as local notifications on native and in app otherwise, with quiet hours honored.
- **Rules and edge cases:**
  1. Reminders are scheduled locally on the device so they fire offline, and the schedule rebuilds after an app update or restart.
  2. Quiet hours defer a reminder rather than dropping it, and an expired reminder shows once on next open.
  3. Editing a due date reschedules its reminders and cancels the old ones, and the cancellation is verified so no duplicate fires.
  4. A reminder more than 30 days in the future is scheduled in two stages (a wake at 30 days and a local schedule then), because platforms limit pending local notifications.
  5. A device with notifications denied shows the reminder in app only, and the setting page states the denial.
  6. A reminder for a task deleted while the device was off is dropped silently on next launch.
  7. Reminder times display in the user's calendar and time zone, and the stored value is always UTC plus the original zone.
- **Data:** `task_reminders(id, task_ref, offset_minutes, absolute_at, zone, channels)`; migration 066.
- **API and events:** `POST /api/tasks/[ref]/reminders`; native scheduling through `apps/native/src-tauri/src/notifications.rs` (extend).
- **UI:** a reminder editor with relative and absolute modes, a quiet hours setting, and a per device channel choice.
- **Repo placement:** model `packages/core/src/reminders/model.ts` (extend), scheduling `apps/native/src-tauri/src/notifications.rs` (extend), tests `packages/core/tests/reminders.test.ts` (new).
- **Dependencies:** TSK-001, COL-021, TSK-002.
- **Acceptance:**
  - [ ] Reminders fire offline on native.
  - [ ] The schedule rebuilds after an update with no duplicates.
  - [ ] Quiet hours defer and the deferred reminder shows once.
  - [ ] Editing a due date cancels the old reminder.
- **Test plan:** native manual script with the clock advanced; duplicate check after two rebuilds; quiet hours boundary test.
- **Sources:** `../research/gap6-notifications-reminders-calendar.md` (reminders, verified at the claim level), repo `packages/core/src/reminders` (verified).
- **Baseline:** [~] `packages/core/src/notification-center` and `reminders` exist for other features; tasks have no reminder model.
- **Arabic and RTL:** Notification text is localized with the task title in its own direction, and times follow the calendar and numeral settings.

### TSK-004 [ ] Planner integration with time blocks

- **Parent / sub-features:** parent TSK-001. Children TSK-004.1 to TSK-004.4.
- **What it does:** Drag a task onto a day or a time block. The planner fits estimates into available time, warns about overload, and reserves time for due card reviews computed from the FSRS forecast.
- **Rules and edge cases:**
  1. The planner never schedules more than the daily capacity setting without an explicit override, and the override is per day and recorded.
  2. Review time is the forecast of due cards times the learner's median seconds per card, shown as a labeled estimate and never as a promise.
  3. A rescheduled task changes only its planned date, never its due date.
  4. Dropping a task onto a full block offers three choices: overflow the block, move to the next free block, or keep the due date and skip planning.
  5. A missed day offers a replan preview that lists the moves before applying them, and cancelling changes nothing.
  6. A task with no estimate gets a default estimate per course, and the default is visible in the block so a wrong assumption is easy to spot.
  7. The planner never moves a task the user pinned to a day, and it states that it left pinned tasks alone.
- **Data:** `plan_blocks(id, date, start_min, end_min, capacity_min)` and `plan_items(id, task_ref, block_id, planned_min, pinned)`; migration 067.
- **API and events:** `POST /api/planner/plan`, `POST /api/planner/replan`; emits `plan.updated`.
- **UI:** a day column with blocks, a capacity bar, an overload warning, and a replan preview dialog.
- **Repo placement:** `packages/core/src/planner` (exists, extend), tests `packages/core/tests/planner-capacity.test.ts` (new).
- **Dependencies:** TSK-001, DBS-034, LRN FSRS forecast.
- **Acceptance:**
  - [ ] Capacity is respected without an override, and an override is recorded per day.
  - [ ] Review time is labeled as an estimate and derived from the forecast.
  - [ ] A reschedule never changes a due date.
  - [ ] Replan preview applies nothing until confirmed.
- **Test plan:** capacity test with a 10 task day; forecast estimate test with a fixed forecast; pinning test.
- **Sources:** repo `packages/core/src/planner` (verified), `../research/notion-inventory-01-databases.md` (calendar view, verified at the claim level).
- **Baseline:** [~] the planner and Today exist with no capacity model, no review reservation and no replan preview.
- **Arabic and RTL:** The day column runs in the interface direction with times on the reading start, and Hijri dates show alongside Gregorian when the calendar setting asks for it.

### TSK-005 [ ] Subtasks and dependencies

- **Parent / sub-features:** parent TSK-001. Children TSK-005.1 to TSK-005.3.
- **What it does:** Nested checklist items are subtasks. Completing all children offers completing the parent but never forces it. A blocked by relation shows a task as blocked until its blockers are done.
- **Rules and edge cases:**
  1. Cycles in blocked by are rejected at save time with the chain shown, so a user sees exactly which two links conflict.
  2. Completing the last subtask suggests completing the parent once per task, and a dismissal is remembered for that task.
  3. The progress bar counts direct children by default, with a recursive toggle that states the deeper count.
  4. A blocked task cannot be completed from Today without an explicit "complete anyway", which records the override.
  5. Unblocking a task does not change its planned date, and the planner is told on the next plan run.
  6. A subtask moved to another parent removes it from the old parent's progress in the same transaction.
  7. Blocked by relations are stored per task pair and are not transitive for display; the chain view shows transitivity on demand.
- **Data:** `task_links(from_ref, to_ref, kind)` with `kind = blocked_by`; parentage comes from the block tree or the row parent.
- **API and events:** `POST /api/tasks/[ref]/links`; emits `task.blocked` and `task.unblocked`.
- **UI:** subtask list with rollup, a blocked chip with the blocker name, and a chain view dialog.
- **Repo placement:** `packages/core/src/tasks/dependencies.ts` (new), tests `packages/core/tests/task-dependencies.test.ts` (new).
- **Dependencies:** TSK-001, DBS-018.
- **Acceptance:**
  - [ ] A cycle is rejected with the chain shown.
  - [ ] The parent completion suggestion appears once and respects dismissal.
  - [ ] A blocked task needs an explicit override to complete.
  - [ ] Moving a subtask updates both parents' progress.
- **Test plan:** cycle detection test with three node chains; override test; progress rollup test with a moved subtask.
- **Sources:** `../research/notion-inventory-01-databases.md` (sub items and relations, verified at the claim level), `../research/obsidian-inventory-11-editing-syntax.md` (nested checklists, verified).
- **Baseline:** [ ] no subtask rollup and no blocked by relation exist.
- **Arabic and RTL:** Progress percentages use the user's numeral system, and blocker names render in their own direction inside the chip.

### TSK-006 [ ] Task views and quick capture

- **Parent / sub-features:** parent TSK-001. Children TSK-006.1 to TSK-006.3.
- **What it does:** Saved views over the task index (Today, Upcoming, Overdue, By course, By estimate) and a global quick capture shortcut that adds a task to a chosen inbox page without opening the main window.
- **Rules and edge cases:**
  1. Quick capture works offline and syncs later, and the inbox page is configurable with "Inbox" created on first use.
  2. Overdue excludes completed tasks and tasks whose start date is in the future.
  3. A view stores its filters and sort, and a view referencing a deleted course shows a warning chip and still runs.
  4. Quick capture accepts the same inline syntax as checklist text (`@fri`, `~30m`), and an unparseable fragment is kept as plain text.
  5. The capture window closes on save and on Escape, and Escape with text asks before discarding.
  6. A capture made while the app is closed is queued in the native layer and delivered on next launch with its original timestamp.
  7. Every built in view is a saved view the user can duplicate and edit, not a hardcoded screen, so a custom "By tag" view needs no code.
- **Data:** `task_views(id, workspace_id, user_id, name, filters JSON, sort JSON, built_in)`; migration 068.
- **API and events:** `POST /api/task-views`, `POST /api/tasks/capture`; emits `task.captured`.
- **UI:** view tabs above the task list, a quick capture window with a one line input, and an inbox triage flow.
- **Repo placement:** `apps/web/src/components/TaskViews.tsx` (new), capture window `apps/native/src-tauri/src/capture.rs` (new), tests `apps/web/tests/task-views.test.ts` (new).
- **Dependencies:** TSK-001, DBS-030.
- **Acceptance:**
  - [ ] Quick capture works offline and syncs later.
  - [ ] Overdue excludes future start dates and completed tasks.
  - [ ] A view with a deleted course warns and still runs.
  - [ ] A capture made while the app is closed arrives with its original timestamp.
- **Test plan:** offline capture test; view filter tests per built in view; native capture queue test.
- **Sources:** `../research/todoist-inventory-01-task-workflow-recurrence.md` (views and quick add, verified at the claim level), repo `packages/core/src/planner` (verified).
- **Baseline:** [~] Today exists as a page with fixed content; there are no saved views and no quick capture.
- **Arabic and RTL:** View names and capture text follow their own direction, the capture window follows the interface direction, and inline date parsing accepts Arabic day names.

## Research input

`../research/wonderspace-inventory-04-tasks.md` is thin and mostly proposed design; it earns no feature credit and is not cited as support for any rule above. `../research/todoist-inventory-04-admin-billing-security.md` is vendor claims, not an audit, and no vendor plan or limit is adopted. `../research/ticktick-inventory-01-task-workflow.md` informs TSK-002 recurrence at the claim level only.
