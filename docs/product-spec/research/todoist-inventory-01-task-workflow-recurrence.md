> EVIDENCE: Todoist, 17 official help sources, nothing tested. Proprietary, no code read. The header license line has no URL and is not cited. Arabic absent from the supported-language list is unknown, not "no Arabic". Plan gates and caps are source-dated. Every mechanic is a candidate and the author compared against no earlier files. We compared against our task module (see 19-study-planning).

# Family (d) task workflow and recurrence: Todoist

Research chunk for the learning-hub feature-document effort.

- Product: Todoist (Doist). Proprietary closed-source app; no source code was read. All findings come from official public help pages on todoist.com/help. License check: proprietary product documentation, not GPL/AGPL; docs-only research applies.
- Sources: official Todoist Help Center only (primary). No secondary sources used; nothing tagged [S] in this file.
- Retrieval date for every section below: 2026-11-29. No version pin available; retrieved 2026-11-29. Help pages carry their own "last updated" stamps, quoted where useful.
- Testing statement: nothing in this file was tested. Every behavior is as stated in the fetched official page. Statements that are my inference rather than source text are tagged [U].
- Prior-file comparison: this agent holds no prior family files. Every mechanic here is a candidate, unverified against prior chunks; no claim of distinctness or novelty is made.
- Plan gating noted because it shapes the data model: some mechanics are Pro/Business only (deadlines, calendar layout, multiple custom reminders, reminder shortcuts, multiple calendar accounts).

## 1. Recurring dates

Source: https://www.todoist.com/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV (retrieved 2026-11-29; page last updated 2026-11-25)

Exact behavior as the source states it:

- A recurring date is set in the task name via natural language; Quick Add recognizes and highlights it (examples `every Monday`, `every weekend`). A scheduler GUI path also exists: task view > Date > Repeat > suggestion list or Custom.
- Two recurrence bases: `every` computes the next date from the task's scheduled date; `every!` computes it from the completion date. Example given: `every 3 months` on Jan 10 recurs Apr 10, Jul 10 even if completed late; `every! 3 months` completed Jan 20 recurs Apr 20. Typing `after 10 days` is converted to `every! 10 days`.
- Every recurring task always has a date; a new one starts today by default, including `every!`. A start date can shift the first occurrence: `every 2 weeks starting 3 January`.
- Future occurrences are hidden by default. To see them: apply the calendar layout to Upcoming, a project, a filter, or a label, then Display > Future occurrences.
- Supported syntax families, with source examples:
  - Basic: `every day`/`daily`, `every weekday`/`every workday`, `every week`/`weekly`, `every month`/`monthly`, `every year`/`yearly`.
  - Start/end bounds: `everyday starting on aug 3`, `everyday ending aug 3` / `until aug 3` (end is inclusive), `every Wednesday, Friday, Saturday ending Saturday`, `everyday for 3 weeks`, `everyday from 10 May until 20 May`.
  - Times: `every hour`, `every 12 hours starting at 9pm`, `every mon, fri at 20:00`, `every last workday at 3pm`, `every fri at noon`. One time per rule: a per-day time cannot be set inside one rule.
  - Comma lists: `every monday, friday`; `every 2, 15, 27` (days of month); `every 14 jan, 14 apr, 15 jun, 15 sep`; `every 15th workday, first workday, last workday`; `every 1st wed jan, 3rd thu jul`.
  - "Every other": `every other day|week|month|year`, `every other fri` (starts with the second Friday from now, not the next Friday).
  - Holidays: `new year day` (Jan 1), `valentine` (Feb 14), `halloween` (Oct 31), `new year eve` (Dec 31).
  - `every quarter`/`quarterly` = every 3 months.
- Only one `every` per rule; `every Monday every 1 hour` is rejected.
- Overdue shift rule: an overdue `every day` task completed today moves to tomorrow, not today. Generalized: Todoist only schedules recurring tasks on future dates; if completion is so late the next computed date has also passed, it moves to a future date rather than another overdue one. Day-specific rules (`every Monday`) move to the next matching day.
- Editing semantics: in the scheduler, editing the date field text changes the whole pattern for all occurrences; selecting a single date below the field reschedules only the next occurrence and the task returns to its pattern after completion; the Time option changes only the next occurrence's time.
- Postpone vs reschedule: Postpone moves to the next future occurrence (overdue goes to tomorrow); both postpone and reschedule change only the next occurrence. After a reschedule, an absolute rule (`every Tues`, `every 15th day`) snaps back to its fixed schedule; a relative rule (`every week`, `every 12 days`) computes the next recurrence from the rescheduled date. Typing a new date into the task name replaces the recurring date entirely.
- Unsupported formats named by the source, with workarounds: `every mon at 8pm, tue at 9pm` (no combined day+time pairs; make separate tasks); every X months on the first Friday (no monthly interval + weekday-of-month combo; enumerate `every 1st Friday of Jan, 1st Friday of Apr, ...`); every Nth except weekends (use `workday`, e.g. `every 7th workday`); `every day except` (name the days instead).
- "Disregard" mechanic: if smart date recognition highlights a word that is part of the task name ("Create monthly report" highlights `monthly`), clicking the word un-highlights it; automatic date recognition can be turned off entirely.
- Discovery: `recurring` works as a search term and as a filter query.
- Best-practice ordering the source recommends: start date last (`every 14 days 7am starting 1 Nov`); time after the first date; explicit weekdays; deadline in curly braces at the end (see section 4).
- Language limit: Czech and Turkish dates are not supported for smart recognition; a language-request form exists.

### Proposed place in our app (design only; not authority to implement)

- Screen: task editor recurrence picker mirroring the two-mode model (schedule-based vs completion-based), plus an occurrence-preview strip showing the next N computed dates so parse results are inspectable before save.
- Data model: `recurrence_rule` stored as the raw natural-language string plus a normalized AST (base: scheduled|completed; interval; unit; weekday set; monthday set; start/end bounds; time). Keep the raw string so the UI can round-trip what the user typed.
- API needs: POST/PUT task accepting the rule; GET occurrences?from&to&limit computing future dates server-side; a parse endpoint returning highlighted spans for the editor.

### Acceptance criteria (grounded in the source; unexecuted, not evidence)

- Completing an overdue `every day` task moves it to tomorrow, not today.
- `every! 3 months` completed Jan 20 yields Apr 20; `every 3 months` yields Apr 10 regardless of completion day.
- Rescheduling one occurrence then completing it leaves an absolute rule on its original schedule and re-bases a relative rule on the rescheduled date.
- `every Monday every 1 hour` is rejected with guidance.
- Future occurrences appear only when the calendar layout has Future occurrences on.

## 2. Completing recurring tasks and sub-task reset

Sources: https://www.todoist.com/help/todoist/features/complete-a-task-with-a-recurring-date-dmI6SVqdP and https://www.todoist.com/help/todoist/features/reset-a-sub-task-in-todoist-V6SRBGPw0 (both retrieved 2026-11-29)

Exact behavior as the source states it:

- Completing a recurring task moves it to its next date; it stays in its project (does not vanish into a completed list). Each completion is logged in Reporting, and each completed occurrence stays visible where it was completed when "Completed tasks" display is on (Today and Upcoming in any layout; projects in calendar layout only). A completed occurrence is a record: it cannot be reopened, rescheduled, or reordered.
- Completion targets the next date after the task's current date. If the task was rescheduled, the new date is used as the base, so completing late or early does not skip an occurrence except: (a) rescheduling past the next occurrence, and (b) completing after the next occurrence already passed. Worked example from source: yearly Dec 10 task moved to Jan 15, 2027 and completed schedules Dec 10, 2027; moved to Dec 20, 2027 and completed skips Dec 10, 2027 and schedules Dec 10, 2028.
- Monthly nth-weekday rules (`every 4th Saturday`, `every 1st Monday`, `every last Friday`): completion always schedules into the next month, even if the current month still has a matching day left; moving the task to an earlier date can skip an occurrence (source example: `every 4th Saturday` moved Oct 24 to Nov 3 completes to Dec 26, skipping Nov 28). This does not affect date-based rules (`every 28th`), weekly rules (`every Saturday`), or tasks completed late without moving.
- Recurring + deadline: the recurrence keeps shifting even past the deadline; it ends at the specified end date (`ev day until January 31`) or at Complete forever. The deadline chip disappears from task view after its date passes.
- Complete forever: task view > three dots > Complete forever stops the recurrence and completes the task (and, with sub-tasks, all of them) permanently.
- Undo: a bottom-left Undo popup appears for a few seconds after completing; after it disappears the completion cannot be reverted.
- Sub-task reset: a Reset sub-tasks setting (Settings > General > Advanced) controls the default. On: completing a recurring parent re-adds the same sub-tasks to the next occurrence. Off: parent shifts, sub-tasks do not return. A per-task override exists: task view > three dots > Complete & reset sub-tasks.
- Limits on reset: up to 30 sub-tasks reset; sub-sub-tasks are ignored and must be re-added manually; sub-task order is not preserved on reset (nor when a sub-task is completed and manually un-completed).

### Proposed place in our app (design only)

- Screen: completion affordance on the task row with a transient Undo toast; a "completed occurrences" ledger inside the task detail; per-parent toggle "reset checklist on completion" for habit-style templates.
- Data model: `occurrence` table (task_id, scheduled_date, completed_at, base_used) separate from the task row so history survives the shift; parent flag `reset_subtasks_default` at user level plus per-task override.
- API needs: POST /tasks/:id/complete {mode: next|forever, resetSubtasks?: bool}; GET /tasks/:id/occurrences.

### Acceptance criteria (unexecuted)

- Completing a rescheduled yearly task does not skip an occurrence unless moved past the next occurrence date.
- `every 4th Saturday` completed after a mid-month move schedules in the next month.
- Undo restores the prior recurrence state while the popup is visible; after expiry it cannot be reverted.
- Reset caps at 30 sub-tasks and excludes nested sub-sub-tasks.

## 3. Natural-language one-time dates and scheduling

Source: https://www.todoist.com/help/todoist/features/schedule-a-date-and-time-for-your-todoist-tasks-q7VobO (retrieved 2026-11-29; page last updated 2026-11-23)

Exact behavior as the source states it:

- Dates up to 150 characters long are parsed from the task name; the date is highlighted and attached on save.
- One-time vocabulary (selected from the source table): today/tomorrow (tod/tom); next week = next Monday by default (configurable); next month = same date one month later; `jan 27`, `27 jan`, `27/1`, ISO and slash variants of 01/27/2023; `27th`; `mid January` = Jan 15; `end of month` = last day; `today at 10`; `tomorrow at 16:00`; `Fri 7pm`; bare `6pm` = today at 6 PM, or tomorrow if passed; `in 5 days`/`+5 days`; `in 3 weeks`; `in 2 hours`; `in the morning` = 9 AM, `afternoon` = noon, `evening` = 7 PM; `someday` = two months later; `no date`/`no due date` clears; `later this week`; `Friday` = next Friday, `next Friday` = the one after; `this weekend` = upcoming Saturday, `next weekend` = second-next Saturday; `next year` = Jan 1; `3rd friday jan`; `tom morning/afternoon/evening/night` (9 AM/noon/7 PM/10 PM); arithmetic anchors `50 days before new year's eve`, `6 weeks before 21 Jul`, `28 days after 21 July`.
- "Next [weekday]" interpretation is position-dependent: if the weekday has not happened yet this week, "next" means the following week's; if it has passed, it means the next upcoming occurrence (worked example: Monday Oct 20 + "next Tuesday" yields Oct 28).
- User settings reinterpret `Next week` and `Weekend` (Settings > General > Date & time).
- Military time without a colon (`1300`) is not recognized in the scheduler Time field; `13:00` works.
- Date colors are fixed (not customizable): red overdue; green today; brown tomorrow; purple next 2-7 days; none 8+ days.
- The scheduler shows a colored workload bar above the calendar representing how many tasks are scheduled that day and their projects.
- Reschedule affordances: hover scheduler icon; an Overdue > Reschedule button (appears in filter/label views only when tasks are grouped by date); `no date` typed in the Date field clears.
- Language: smart date recognition follows the single app language; typing dates in another language is not recognized (see section 13).

### Proposed place in our app (design only)

- Screen: inline parse highlighting in the add-task field with a click-to-disregard toggle per highlighted span; a configurable "next week starts" setting.
- Data model: store parsed date + original text span offsets so the name can be displayed without the date fragment.
- API needs: POST /parse-date {text, locale, settings} returning spans and resolved datetimes.

### Acceptance criteria (unexecuted)

- `6pm` resolves to today 18:00 before 18:00 local, tomorrow 18:00 after.
- On Monday Oct 20, "next Tuesday" resolves to Oct 28.
- `next week` respects the user's configured start day.
- Date strings longer than 150 characters are not parsed [U: source states the 150-char limit but not the failure mode].

## 4. Deadlines (distinct from dates)

Sources: https://www.todoist.com/help/todoist/features/introduction-to-deadlines-in-todoist-uMqbSLM6U and the recurring-dates page in section 1 (retrieved 2026-11-29)

Exact behavior as the source states it:

- A deadline is a separate field from the scheduled date: the date is when you plan to work; the deadline is the hard cutoff. Available on Pro and Business plans.
- Added in the task name with curly braces: `{next Friday}`; also via scheduler (Deadline field).
- Deadlines are one-time fixed dates by design; recurring needs are served by recurring dates, not recurring deadlines.
- Filter queries: `deadline: December 31`, `deadline before:`, `deadline after:`, `no deadline`, `! no deadline`, `deadline before: today` (overdue deadlines).
- The `due` query merges both fields: if a task has both a date and a deadline, `due` uses the date; with no date it falls back to the deadline; without deadlines `due` and `date` return the same results.
- In the calendar layout a deadline renders as its own chip on that day; tasks can be sorted/grouped by deadline.
- Interaction with recurrence: the recurrence continues past the deadline; the deadline chip disappears after its date passes; the recurrence ends only via end date or Complete forever (see section 2).

### Proposed place in our app (design only)

- Screen: two chips on the task (plan date, deadline) with distinct colors; deadline chip in calendar cells.
- Data model: nullable `deadline` column on task, independent of `scheduled_at`; never recurring.
- API needs: deadline filter operators in the query endpoint.

### Acceptance criteria (unexecuted)

- `{Feb 28}` in the name sets a deadline without touching the scheduled date.
- A task with both fields answers `due` from its scheduled date; removing the date makes `due` answer from the deadline.
- Deadline is not offered as a recurring field.

## 5. Task duration and time blocking

Source: https://www.todoist.com/help/todoist/features/set-a-task-duration-L1kYkZv8d (retrieved 2026-11-29; page last updated 2026-11-23)

Exact behavior as the source states it:

- Natural language: `for` + duration with h/m units, e.g. `Write paper for 1h`, `Today 21:00 for 2h`, `Every Monday at 16:00 for 1h15m`. A time range also sets duration: `from 21:00 to 22:00` or `9:30-10:00`. Works in every language Todoist supports.
- Maximum duration: 24 hours. Multi-day durations are not supported; the source's workaround is a recurring task (`every day starting Aug 25 for 5 days`).
- Duration can exist with no date (estimate-only), then be placed later.
- Scheduler path: Time > Duration field; calendar layout path (Pro/Business): drag the bottom edge of a task block; dragging an all-day task to a time slot sets a default 30-minute duration; clicking an empty slot opens Quick Add prefilled with 30 minutes.
- Removing a task's date does not remove its duration; duration is removed explicitly (X / toggle off).
- Calendar integration: duration syncs from Google Calendar when the event is updated; Google events longer than 24 hours sync but the task gets no duration.
- CSV format carries DURATION (number) and DURATION_UNIT (`minute` or `None`) columns.

### Proposed place in our app (design only)

- Screen: duration pill on the task; drag-to-resize in a day grid; 30-minute default when placing all-day items.
- Data model: `duration_minutes` integer, max 1440, independent of `scheduled_at`.
- API needs: duration included in calendar-feed event computation.

### Acceptance criteria (unexecuted)

- `for 1h15m` parses to 75 minutes; `9:30-10:00` sets both time and duration.
- Durations over 24 hours are rejected with the multi-day workaround messaging.
- Clearing the date leaves the duration intact.

## 6. Sub-tasks and structure

Source: https://www.todoist.com/help/todoist/features/use-sub-tasks-in-todoist-kMamDo (retrieved 2026-11-29; page last updated 2026-11-25)

Exact behavior as the source states it:

- Four indent levels are supported (sub-task at level 1 down to level 4).
- Re-parenting by drag requires: both tasks in the same project, project in list layout, no sorting or grouping applied; dragging does not work from Today, Upcoming, filters, or labels.
- If parent and sub-task are scheduled the same day, both appear in Today at the same indent level.
- Duplicating a sub-task does not carry comments, attachments, or custom reminders; multi-select duplicate exists.
- Sub-task links are copyable (Copy link to task).
- Reset semantics and limits are in section 2 (30-task cap, sub-sub-tasks excluded, order not preserved).
- Filters expose `subtask` and `! subtask`.

### Proposed place in our app (design only)

- Screen: nested tree in project list with drag handles; sub-task panel in task detail.
- Data model: `parent_id` self-reference plus `depth` check constraint <= 4.
- API needs: move/reparent endpoint enforcing the depth cap.

### Acceptance criteria (unexecuted)

- A fifth-level nest is refused.
- Duplicate copies exclude comments, attachments, and reminders.
- Filter `! subtask` hides all nested tasks.

## 7. Priorities

Source: https://www.todoist.com/help/todoist/features/set-a-priority-in-todoist-Wy82Jp (retrieved 2026-11-29)

Exact behavior as the source states it:

- Four levels: p1 red (urgent), p2 orange, p3 blue, p4 white = default / "no priority". Names and colors are not customizable.
- Inline shortcut: typing `p1`, `p2`, `p3` in the task name sets priority on save.
- In Today and Upcoming, higher-priority tasks sort near the top, below time-stamped tasks.
- Built-in per-priority filters exist; sorting a project by priority is a Display option (keyboard shortcut P).
- In filter queries, `p4` and `No priority` are equivalent; `No priority` works in filters but not in Quick Add.

### Proposed place in our app (design only)

- Data model: smallint priority 1-4 default 4; index for priority sorts.
- API needs: priority as a query operator and sort key.

### Acceptance criteria (unexecuted)

- `p1` typed in the name is consumed as priority, not kept as text.
- Default new task is p4 and matches the `No priority` filter.

## 8. Filters (query language)

Source: https://www.todoist.com/help/todoist/features/introduction-to-filters-V98wIH (retrieved 2026-11-29; page last updated 2026-11-27)

Exact behavior as the source states it:

- Filters are saved searches over open tasks; Today/Upcoming/Priority are built-in views that cannot be edited with queries. Completed tasks never appear in filter results.
- Symbols: `|` OR, `&` AND, `!` NOT, `%` label (`@` still accepted), `()` grouping, `,` renders multiple queries as separate lists in one filter, `\` escapes special characters in names.
- Query families with source examples: keyword `search: Meeting` (multi-word matches all words, any order; `search: http` finds tasks with links); sub-tasks `subtask` / `! subtask`; dates `date: Jan 3`, `date before:`, `date after:`, relative forms (`date before: + 4 hours`, `in 1 minute`; seconds unsupported), `no date`, `! no date`, `no time`, `overdue`/`od`, `recurring`/`! recurring`; deadlines (section 4); `due` merge semantics (section 4); priority `p1`-`p4`; labels `%email`, `no labels`; projects `#Work`, `##Work` (include sub-projects), sections `/Meetings`, `!/*`; workspaces `workspace: My projects`, folders `## Design team`; creation date `created:`, `created before: - 365 days`; assignment `assigned to: others|me|<name|email>`, `assigned by:`, `assigned`, `shared`, `added by:`; misc `view all`, `uncompletable`.
- Wildcard `*`: `%home*`, `assigned to: m* smith`, `#*Work`, `/*Work*`; can stand in for emoji in project names.
- Multi-list filters: `p1 & overdue, p4 & today` renders two lists in one view.
- Filter Assist: describe the filter in English or Spanish and a query is generated.
- Queries are evaluated in the app language; saved filters break if the app language changes and must be rewritten.
- Filter results are computed on open; relative-date filters do not live-update (pull to refresh on mobile, reopen on web).
- Explicitly unsupported per the source: `assigned to: nobody` (use `!assigned`), `this week`, any comment-based query, showing completed tasks, expanding sub-tasks inside filters on mobile, duration-based queries.
- Renaming a project breaks filters that reference the old name; they must be updated manually.
- Filter views can render as list, board, or calendar (calendar layout is Pro/Business).

### Proposed place in our app (design only)

- Screen: saved-filter sidebar with a query editor and preview; multi-query filters render stacked lists.
- Data model: filter {name, color, query_text, favorite, description}; store the raw query, parse at evaluation.
- API needs: a query parser/evaluator endpoint shared with search; AST with the symbol grammar above.

### Acceptance criteria (unexecuted)

- `(today | overdue) & #Work` returns only matching open tasks.
- `p1 & overdue, p4 & today` renders two separately labeled lists.
- Completed tasks are excluded from every filter result.
- Changing app language invalidates saved queries and the UI warns [U: warning behavior; source states only that filters stop working].

## 9. Reminders

Source: https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU (retrieved 2026-11-29; page last updated 2026-11-21)

Exact behavior as the source states it:

- Four types: automatic (default reminder whenever a task has date+time; lead time and channel configured in Settings > Reminders; channels: desktop push, mobile push, email); custom (specific date+time, or "before task" relative; multiple custom reminders on Pro/Business; mobile apps only support Date & time customs); recurring (recurring date in the reminder itself, e.g. `ev Tuesday 7:00`); location (notify on arrival; separate article, not fetched).
- Key edge case: a custom Date & time reminder on a recurring task fires once for that occurrence only; per-occurrence notification requires a recurring reminder or a "before task" custom reminder.
- Reminders can be assigned to a collaborator in a shared project (Notify person picker).
- Quick Add `!` shortcuts (Pro/Business): `!30m`, `!2h30m`, `!0mb` (at time of task), `!later` (about 4 hours later, rounded down to the hour), `!1h before`, multiple reminders in one task (`!11am !1hb !3hb`), `!6pm`, `!30mb`, `!tmr 3pm`, `!Mon 9am`, `!every 5pm`, `!every 2 hours`. On Android, a recurring reminder between two exclamation marks (`!every day 9am!`) makes it urgent.
- Urgent reminders: full-screen alarm that cuts through silent and Do Not Disturb; available on iOS 26+ and Android, not web/desktop; Urgent toggle on save.
- Snooze: mobile only; configurable repeat interval (When snoozed...). No snooze on web/desktop.
- Shortcut limitation: `!` shortcuts do not work with Microsoft SwiftKey.
- Migration: no direct Apple Reminders import; workarounds are screenshot extraction (Quick Add > Extract tasks pulls dates/times but not custom reminders) and paste-a-list.

### Proposed place in our app (design only)

- Screen: reminder list inside task detail; per-reminder channel and assignee; urgent flag on mobile.
- Data model: reminder {task_id, kind: absolute|relative|recurring|location, fire_at|offset|rule, assignee_id, urgent, channel_set}.
- API needs: reminder CRUD; a scheduler worker that re-arms recurring reminders per occurrence; push/email dispatch.

### Acceptance criteria (unexecuted)

- A custom date reminder on a recurring task fires exactly once; a recurring reminder fires per occurrence.
- `!1hb` on a timed task fires one hour before; on an undated task it fires one hour from creation (per source note).
- Urgent flag is hidden on web/desktop.
- Snooze re-notifies at the configured interval on mobile.

## 10. Sharing and assignment

Source: https://www.todoist.com/help/todoist/features/collaborate-with-friends-or-family-in-todoist-tzkGUy (retrieved 2026-11-29)

Exact behavior as the source states it:

- Sharing paths: web/desktop Share button with name-or-email invite (non-users get an invite email to sign up free); mobile offers Share Link (copyable join link) or invite via name/email, with Contacts-app picking.
- Everyone in a shared personal project has full access and equal rights, including adding/removing other people.
- Sharing a parent project does not share its sub-projects; each sub-project needs its own invitation.
- Assignment: exactly one assignee per task, a stated "Directly Responsible Individual" design decision; multi-person delegation is done by splitting into sub-tasks or duplicating the task. Assign in Quick Add by typing `+` to open the assignee menu. Assignees get email or push notifications.
- Unassign (single or multi-select bulk), remove collaborator (per-project), leave project.
- Filter support for assignment queries is in section 8.

### Proposed place in our app (design only)

- Data model: task.assignee_id nullable FK to project members; project_membership table; invite {email, token, project_id}.
- API needs: invite create/accept; membership remove; single-assignee constraint enforced server-side.

### Acceptance criteria (unexecuted)

- Setting a second assignee replaces, never adds.
- Sub-projects of a shared parent remain invisible until separately invited.
- Any member can remove any member in a personal shared project.

## 11. Calendar: layout, feeds, and two-way integration

Sources: https://www.todoist.com/help/todoist/features/use-the-calendar-layout-in-todoist-lPHRQTu0o, https://www.todoist.com/help/todoist/integrations/add-a-todoist-calendar-feed-pAk3tk, https://www.todoist.com/help/todoist/integrations/use-the-calendar-integration-rCqwLCt3G (all retrieved 2026-11-29)

Exact behavior as the source states it:

- Calendar layout (Pro/Business): Week, 3 days, or Month on web/desktop; Agenda or Week on mobile (3-day in portrait). Applicable to projects, Upcoming, filters, labels. Manual sorting is unavailable in calendar layout. Task coloring by Priority, Label, or Project (priority/label only in Inbox and project views); syncs across platforms. Multi-select drag reschedules tasks keeping each task's own time; tasks can be dragged to a sidebar project or to the No date sidebar. Deadline chips and past occurrences are not selectable. Week start day is configurable.
- Future occurrences and completed recurring occurrences in the calendar: see sections 1-2.
- iCal feeds: account-level feed (all dated tasks; subscription URL in Settings > Integrations) and per-project feeds. Date-only tasks render as all-day events; date+time tasks as one-hour events; tasks with duration as events of that duration; completed tasks are removed from the feed. Recurring tasks expose only the first seven occurrences in the feed. Refresh rate is the calendar app's choice (5 minutes to once a day; only Apple Calendar can manually refresh). All feeds are revoked by issuing a new API token, which logs out all devices.
- Two-way Google/Outlook Calendar integration (all plans; Beginner and legacy Pro get 1 connected account, Pro/Business up to 3): events appear read-only in Today and Upcoming only (not Inbox), grouped in an event stack in list/board layouts or as time blocks in calendar layout; events are private to the connecting user. Todoist stores no events, only a calendar reference.
- Task-to-calendar sync: time-blocked tasks assigned to you sync into a separate auto-created "Todoist" calendar; optional Sync all-day tasks; syncs to one account at a time. Two-way field mapping is specified by the source in detail: task name/date/time/duration edits map to the event; completing a non-recurring task adds a checkmark to the event name and keeps it; completing one recurring occurrence leaves the event unchanged; Complete forever checks the event and removes remaining recurring events; single-instance reschedules of recurring tasks do not sync to the recurring event; deleting the task removes the event; archiving a project removes all its events including completed ones. From calendar to Todoist: event rename/date/time updates sync back; recurrence updates apply to all succeeding events except "this event only" edits and complex customs; changing to all-day removes the task's time/duration; canceling the event deletes the task, while deleting the event leaves the task; new events added to the Todoist calendar never create tasks.
- Recurrence patterns the source lists as not syncing: for Google Calendar: every-other, every 7th day, every X days, every X working days, any every! rule, multiple monthdays. For Outlook Calendar: every X months, multiple days+months, hourly recurrence, any every! rule, multiple monthdays, multiple weekdays-in-month. Unsupported recurrences fall back to a regular event for the current occurrence, recreated when the next comes up.
- The synced Todoist calendar does not affect free/busy on the primary calendar (people can book over your time blocks).
- Turning off Sync tasks to calendar or moving sync to another account deletes all events in the Todoist calendar, including manually added ones.
- No event-to-task creation, no Google Tasks sync, no per-project sync selection, no hiding completed tasks from the calendar (all per the source FAQ).

### Proposed place in our app (design only)

- Screen: calendar view with event stack and task blocks; settings page for connected calendar accounts and feed URLs.
- Data model: calendar_account {provider, oauth_ref, calendars[]}; sync mapping table task_id <-> event_id; feed tokens per scope (account, project).
- API needs: iCal feed endpoint honoring the 7-occurrence cap; webhook-driven two-way sync with the field mapping table above; conflict rules mirroring the documented asymmetries.

### Acceptance criteria (unexecuted)

- Feed shows exactly the first seven occurrences of a recurring task.
- Completing a recurring occurrence leaves its calendar event untouched; Complete forever checks it and removes future events.
- A "this event only" recurrence edit in the calendar does not change the task's rule.
- New events in the synced calendar never create tasks.

## 12. Import / export (CSV and templates)

Source: https://www.todoist.com/help/account-and-billing/security/import-or-export-a-project-as-a-csv-file-in-todoist-YC8YvN (retrieved 2026-11-29; page last updated 2026-11-20)

Exact behavior as the source states it:

- CSV columns: TYPE (`task`|`section`|`note`, case-sensitive lowercase), CONTENT (labels can be embedded as `@labelname`), DESCRIPTION, PRIORITY (1-4, empty defaults to p1), INDENT (1-4, empty = parent), AUTHOR (`username (ID)`), RESPONSIBLE (`username (ID)`, empty = unassigned), DATE (supports recurring), DATE_LANG (official language codes list), TIMEZONE (auto-detected if empty), DURATION + DURATION_UNIT (`minute`|`None`), meta (`view_style=board`), DEADLINE + DEADLINE_LANG, IS_COLLAPSED (TRUE/FALSE, sections only, optional).
- Limits: 300 task rows per project import; UTF-8 encoding required; no undo for an import (bulk-delete workaround).
- Export: full duplicate including descriptions, dates, comments, attachments; completed tasks are excluded; a recurring date's start date is not preserved (`every year starting January 31` exports as `every year`).
- Google Sheets export extension exists for completed tasks but drops labels, deadlines, comments, attachments, reminders.
- Templates are offered in 13 listed languages; other languages fall back to English.
- Assigning at import requires the assignee's `username (ID)` taken from a prior export of a shared project.

### Proposed place in our app (design only)

- API needs: import endpoint with row-level validation errors and a documented column spec; export endpoint with the same loss profile documented to users.

### Acceptance criteria (unexecuted)

- Import of >300 task rows fails with a size error.
- Round-trip export/import drops recurring start dates and completed tasks, and this is surfaced in the docs.
- Non-UTF-8 files are rejected.

## 13. Habits, pomodoro, start dates: coverage notes

- Habits: the official habit-building pattern per the fetched pages is recurring dates plus Reset sub-tasks (sections 1-2); a dedicated habit-tracker feature was not found in the pages fetched (recurring dates, completing recurring tasks, reset sub-task, filters, reminders, calendar pages).
- Pomodoro: not found in the pages fetched. [U]
- Start dates: explicitly unsupported by design (source: https://www.todoist.com/help/todoist/troubleshooting/does-todoist-support-start-dates-qhqlgZhk, retrieved 2026-11-29). Stated rationale: hiding tasks until a start date would block access to comments and details. Documented workarounds: a dated "start X" task, sub-task starters, recurring dates with start bounds, deadlines, filters, calendar integration, reminders.

## 14. Arabic / RTL observation

- Observed on https://www.todoist.com/help/account-and-billing/account/change-languages-in-todoist-EJZMow (retrieved 2026-11-29): the supported app-language list contains 19 languages and does not include Arabic; Smart Date recognition follows the single selected app language and defaults to English when the language is unavailable; filter keywords must be written in the app language. RTL layout support: not found in the pages fetched (languages page plus all section sources above). Explicitly unknown otherwise.

## Source list (all retrieved 2026-11-29)

1. https://www.todoist.com/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV
2. https://www.todoist.com/help/todoist/features/complete-a-task-with-a-recurring-date-dmI6SVqdP
3. https://www.todoist.com/help/todoist/features/schedule-a-date-and-time-for-your-todoist-tasks-q7VobO
4. https://www.todoist.com/help/todoist/features/introduction-to-deadlines-in-todoist-uMqbSLM6U
5. https://www.todoist.com/help/todoist/features/set-a-task-duration-L1kYkZv8d
6. https://www.todoist.com/help/todoist/features/use-sub-tasks-in-todoist-kMamDo
7. https://www.todoist.com/help/todoist/features/reset-a-sub-task-in-todoist-V6SRBGPw0
8. https://www.todoist.com/help/todoist/features/set-a-priority-in-todoist-Wy82Jp
9. https://www.todoist.com/help/todoist/features/introduction-to-filters-V98wIH
10. https://www.todoist.com/help/todoist/features/introduction-to-reminders-9PezfU
11. https://www.todoist.com/help/todoist/features/collaborate-with-friends-or-family-in-todoist-tzkGUy
12. https://www.todoist.com/help/todoist/features/use-the-calendar-layout-in-todoist-lPHRQTu0o
13. https://www.todoist.com/help/todoist/integrations/add-a-todoist-calendar-feed-pAk3tk
14. https://www.todoist.com/help/todoist/integrations/use-the-calendar-integration-rCqwLCt3G
15. https://www.todoist.com/help/account-and-billing/security/import-or-export-a-project-as-a-csv-file-in-todoist-YC8YvN
16. https://www.todoist.com/help/account-and-billing/account/change-languages-in-todoist-EJZMow
17. https://www.todoist.com/help/todoist/troubleshooting/does-todoist-support-start-dates-qhqlgZhk
