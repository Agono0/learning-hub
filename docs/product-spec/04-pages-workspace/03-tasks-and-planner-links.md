# 04.03 Tasks, reminders and planner links

Research: `../research/wonderspace-inventory-04-tasks.md` is thin and mostly proposed design, so the entries here are Learning HUB design decisions informed by how Notion databases and Obsidian task lists behave, and are written to be tested. The existing planner, Today and review code is the ground truth for what exists.

## What exists

Today page and planner (`packages/core/src/planner`, `apps/web/app/today`), a habits page, study-plan matrix (`StudyPlannerMatrix.tsx`), and exam countdown ideas in the planner. Checklist blocks and block-level tasks do not exist because notes are a Markdown textarea.

### TSK-001 [ ] One task model for blocks and rows

Source: Notion (tasks as database rows), Obsidian (checkbox tasks in notes), Learning HUB (planner items)
Priority: P0 for the planning story Effort: M Depends on: BLK-048 (checklist), DBS-001
Summary: A task is any checklist block or any database row marked as a task. A derived `tasks` view normalizes them to one shape without copying: `{ref, title, due, estimate_min, status, page_id, source_kind}`. The source remains the block or row.
Data model: `task_index(ref, source_kind, title, due_at, start_at, estimate_min, priority, done_at, page_id, updated_at)`, rebuilt from sources and never edited directly.
Acceptance:

- Completing a task from Today writes to the source block or row; the index row updates from the change event, not by a second write.
- A task whose source is deleted disappears from the index in the same transaction.
- Two tasks with identical text on different pages are distinct (keyed by ref).
  Sub-features:
- [ ] TSK-001.1 Index builder and change feed.
- [ ] TSK-001.2 Inline due-date and estimate parsing from checklist text (`@fri`, `~30m`), reversible and shown as chips.
- [ ] TSK-001.3 Row tasks via a "task" flag on a database.
- [ ] TSK-001.4 Backfill of today's existing planner items as database rows through a reviewed migration.

### TSK-002 [ ] Recurring tasks

Source: Notion (repeating templates, unknown parts kept), Learning HUB (habits)
Priority: P1 Effort: M Depends on: TSK-001
Summary: A recurrence rule stored on the task source: daily, weekly on chosen days, monthly on a date or the Nth weekday, and "every N days after completion". Completing an instance generates the next one.
Acceptance:

- Generation is idempotent: the next instance has a deterministic id derived from the series id and occurrence date, so a double completion or a retried sync cannot create two.
- Skipping an occurrence moves to the next without creating a backlog of missed instances.
- Week-start and weekend rules follow the workspace setting (Saturday week start supported).
- Daylight-saving shifts and Cairo's timezone rules use IANA data, never fixed offsets.
  Sub-features:
- [ ] TSK-002.1 Rule editor with a plain-language preview ("every Sat and Tue").
- [ ] TSK-002.2 Occurrence ids and idempotent generation.
- [ ] TSK-002.3 Skip, snooze and end-by date.
- [ ] TSK-002.4 Series edit scope: this, this and following, all.

### TSK-003 [ ] Reminders and notifications

Source: Notion (reminders), Learning HUB (notification center, native push)
Priority: P1 Effort: M Depends on: TSK-001, COL-021
Summary: Per-task reminders at absolute or relative times ("1 day before due"). Delivered as local notifications on native, in-app otherwise, with quiet hours honored.
Acceptance:

- Reminders are scheduled locally on device so they fire offline; the schedule rebuilds after an app update or restart.
- Quiet hours defer rather than drop a reminder, and an expired reminder shows once on next open.
- Editing a due date reschedules its reminders and cancels the old ones.
  Sub-features:
- [ ] TSK-003.1 Reminder model and relative offsets.
- [ ] TSK-003.2 Native local scheduling and rebuild.
- [ ] TSK-003.3 Quiet hours and deferral.

### TSK-004 [ ] Planner integration with time blocks

Source: Learning HUB (planner), Notion (calendar view)
Priority: P1 Effort: L Depends on: TSK-001, DBS-034 (calendar view)
Existing code: `packages/core/src/planner`
Summary: Drag a task onto a day or a time block. The planner fits estimates into the learner's available time, warns about overload, and reserves time for due card reviews computed from the FSRS forecast.
Acceptance:

- The planner never schedules more than the daily capacity setting without an explicit override.
- Review time is estimated from the forecast of due cards times the learner's median seconds per card, shown as a labeled estimate.
- A rescheduled task changes only its planned date, never its due date.
  Sub-features:
- [ ] TSK-004.1 Capacity model and overload warning.
- [ ] TSK-004.2 Review-time reservation from the forecast.
- [ ] TSK-004.3 Drag to schedule on calendar and Today.
- [ ] TSK-004.4 Replan after a missed day with a preview of moves.

### TSK-005 [ ] Subtasks and dependencies

Source: Notion (sub-items, dependency-style relations), Obsidian (nested checklists)
Priority: P2 Effort: M Depends on: TSK-001, DBS-018 (relations)
Summary: Nested checklist items are subtasks; completion of all children offers completing the parent but never forces it. A "blocked by" relation shows a task as blocked until its blockers are done.
Acceptance:

- Cycles in blocked-by are rejected at save time with the chain shown.
- Completing the last subtask suggests completing the parent once, and respects a dismissal.
- The progress bar counts only direct children by default, with a recursive toggle.
  Sub-features:
- [ ] TSK-005.1 Nested checklist rollup.
- [ ] TSK-005.2 Blocked-by relation with cycle detection.
- [ ] TSK-005.3 Progress display and parent suggestion.

### TSK-006 [ ] Task views and quick capture

Source: Notion (views), Learning HUB (Today)
Priority: P1 Effort: S Depends on: TSK-001, DBS-030
Summary: Saved views over the task index: Today, Upcoming, Overdue, By course (tag), By estimate. A global quick-capture shortcut adds a task to a chosen inbox page without opening the app window.
Acceptance:

- Quick capture works offline and syncs later; the inbox page is configurable and defaults to a page named "Inbox" created on first use.
- Overdue excludes tasks completed and tasks with a future start date.
  Sub-features:
- [ ] TSK-006.1 Built-in views.
- [ ] TSK-006.2 Quick capture shortcut and share-sheet target.
- [ ] TSK-006.3 Inbox page and triage flow.
