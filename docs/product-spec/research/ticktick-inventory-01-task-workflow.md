> EVIDENCE: TickTick, official docs only. Hijri options and community translation are documented, Arabic UI and RTL unverified. Import that deletes originals is untested and must never be an automatic action. Compare against Todoist before any unique credit. Terms https://ticktick.com/about/tos, restricted-use grant only.

# Family (d) task workflow and recurrence: TickTick

Research chunk for the learning-hub feature-document effort.

- Product: TickTick (Appest Inc.). License basis: https://ticktick.com/about/tos (retrieved 2026-11-29) grants "a personal, worldwide, royalty-free, non-assignable and non-exclusive license to use the software" and states "You may not copy, modify, distribute, sell, or lease any part of our Services or included software, nor may you reverse engineer or attempt to extract the source code." Proprietary product; no source code read. No open-source license text observed on that page.
- Sources: official TickTick Help Center (help.ticktick.com) and the official ticktick.com/language_support page only (primary). Nothing tagged [S] in this file.
- Retrieval date for every section below: 2026-11-29. No version pin available; retrieved 2026-11-29. TickTick help articles show no visible last-updated stamps.
- Testing statement: nothing in this file was tested. Every behavior is as stated in the fetched official page. Inferences are tagged [U].
- Prior-file comparison: this agent holds no prior family files. Every mechanic here is a candidate, unverified against prior chunks; no claim of distinctness or novelty is made.
- Plan gating: some mechanics are Premium-only per the sources (attachment quotas, saving voice recordings with text, shared lists beyond member limits); called out per section.

## 1. Recurring tasks

Source: https://help.ticktick.com/articles/7055782206349770752 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Set via task detail > Date & Repeat > Repeat. Common options: every day/week/month/year, plus Custom Repeat.
- Custom Repeat has three types:
  - By Due Dates: repeats at the set schedule (example: every Friday 13:00 reminds at 13:00 every Friday).
  - By Completion Date: the next occurrence is computed from when the previous occurrence was completed, so the schedule shifts with completion time (source example: exercise every three days; first done Tuesday, next Friday; if actually completed Saturday, next moves to Tuesday).
  - By Specific Dates: freely pick one or multiple arbitrary days.
- End conditions: recurring tasks repeat indefinitely by default; two end modes exist. "Repeat Ends On" ends after a date; "Repeat Ends After xx times" ends after a count. Semantics differ when a completion is late: with Ends On, a monthly task completed on the 3rd still reminds on the 1st next time; with Ends After xx times, the next reminder follows the completion (the 3rd). [U: the source presents this as the behavior difference between the two modes; the underlying rule for Ends After shifting the base is stated only through this example.]
- Single-cycle edit: in calendar view, changing a recurring task's date/time offers "Only this Recurrence".
- Display: calendar view options include "Show All Repeat Cycles" / "Show Future Cycles" (wording differs by platform) to render all occurrences.
- Removal: date field > repeat option > tap the x icon clears repeat.

### Proposed place in our app (design only; not authority to implement)

- Screen: recurrence picker with the three custom modes as named choices; an occurrence preview; per-occurrence edit dialog with "only this / all" choice.
- Data model: recurrence {mode: due|completion|specific_dates, rule, ends_on date|null, ends_after int|null}; occurrence overrides table for single-cycle edits.
- API needs: compute-occurrences endpoint honoring mode and end conditions; PATCH occurrence override.

### Acceptance criteria (grounded in the source; unexecuted, not evidence)

- A completion-mode every-3-days task completed two days late schedules the next occurrence three days after the late completion.
- Ends On keeps the original calendar anchor after a late completion; Ends After xx times follows the completion date.
- Editing one cycle via "Only this Recurrence" leaves the series intact.
- Clearing repeat removes future occurrences.

## 2. Task model and task details

Source: https://help.ticktick.com/articles/7055782408586526720 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Date & duration: tasks carry a date; duration is set with start and end time in the date picker. Durations can be within one day (9:00-12:00) or across multiple days by enabling All Day and selecting start/end dates.
- Priorities: four levels - High, Medium, Low, None.
- Body: rich text via toolbar (headings, bold, highlight colors, italic, underline) or Markdown syntax triggered by typing syntax + space; "/" opens a quick-insert menu (headings, lists, attachments, subtasks); headings are collapsible.
- Tags: existing tags selectable, new ones creatable in place.
- Check items: a task's body toggles between text mode and check-items mode; check items support edit, delete, drag-sort, and per-item reminder times.
- Attachments: images, recordings, files, videos. Limits: Premium 199 attachments/day, 39 per task, 20 MB each; Free 1 attachment/day, 10 MB each.
- Progress: tasks carry a completion percentage (set by long-press on mobile, hover on desktop). If a task has check items, progress is auto-computed (4 items, 1 done = 25%). When all check items complete, the parent task auto-completes. The same page's FAQ clarifies: when both check items and subtasks exist, only check items drive progress [that FAQ line is on the Multilevel Tasks page, cited in section 3].
- Pin: pinned tasks stay on top of the list.
- Won't Do: a terminal-but-kept state distinct from delete; abandoned tasks live in a "Won't Do" sidebar list, can show in a "Completed & Won't Do" section, and can be marked "Restart" to reactivate.
- Comments: available in shared lists; usable as private notes in own lists.
- Copy Link: deep link to a task, pasteable into another task.
- Duplicate, Save as Template (reusable workflow; templates insertable via task editor "..." menu or "/" slash menu).
- Task Activities: full change history of a task from creation to completion, including who changed what in collaboration.
- Convert to Note / Convert to Task.
- Start Focus from the task detail menu (see section 10).
- The task-detail action menu is user-customizable (pin/unpin/reorder actions).

### Proposed place in our app (design only)

- Data model: task {date, start_time, end_time, all_day_span, priority enum(4), progress 0-100, status enum(active|done|wont_do), pinned bool}; check_item {task_id, body, sort, reminder_at}; body stored as Markdown.
- API needs: progress auto-recompute on check-item toggle; auto-complete parent when check items reach 100%; wont-do and restart transitions as first-class states.

### Acceptance criteria (unexecuted)

- Completing the last open check item completes the parent task.
- Progress reads 25% with 1 of 4 check items done.
- Won't Do tasks appear in the Won't Do list and can be Restarted.
- Free account cannot attach a second file the same day.

## 3. Multilevel tasks (subtasks)

Source: https://help.ticktick.com/articles/7055782219767349248 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Up to 5 levels of nested tasks; adding beyond the limit is refused.
- Creation paths: task detail "Add Subtask"; drag-and-drop an existing task onto another; drag the "+" to the lower-right of a task (mobile; not available in Today/Next 7 Days/smart lists, only Inbox and regular lists); nest further from a subtask's own detail page.
- Every subtask at every level has full task capabilities: time and duration, focus, details, trash recovery, tags, priorities, assignment.
- Link Parent Task: set an existing task as a subtask of another; bulk multi-select Link to Parent Task; unlink via the x on the linked parent or by dragging.
- Expand/collapse all subtasks of a task via the arrow icon.
- Sorting never breaks hierarchy: sorts compare only tasks within the same level.
- Subtasks display in calendar view and can be dragged on the timeline.
- Completion rule (FAQ): when both check items and subtasks exist (or only one kind), only check-item completion drives task progress; completing all check items auto-completes the parent.

### Proposed place in our app (design only)

- Data model: parent_id self-reference with depth <= 5 constraint; same-level-only sort comparator.
- API needs: reparent/link endpoint, bulk link, depth validation.

### Acceptance criteria (unexecuted)

- A 6th level cannot be added.
- Sorting a list never reorders across hierarchy levels.
- Subtask completion alone never auto-completes the parent.

## 4. Reminders

Source: https://help.ticktick.com/articles/7055782395743567872 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Multiple reminders per task; custom reminder times; a configurable "Default Reminder" applied to new tasks (Settings > General > Task Default), alongside default date, priority, list.
- Reminder pop-up actions: Dismiss, Start Focus, Done, Snooze. Pop-ups also fire outside the app and on the lock screen.
- Email notifications: enable on web (Settings > Reminders & Notifications).
- Location reminders: arrive-at-place triggers; iOS and Android only.
- End Time Reminder: with a duration set, checking "At the end" reminds at the task's end time.
- Ringtones: selectable per app; "Priority Reminder Ringtone" gives different ringtones per priority level.
- Android reliability: some phones need "Alert Mode" (Settings > Sounds & Notifications > Advanced Settings) for on-time reminders.

### Proposed place in our app (design only)

- Data model: reminder {task_id, fire_at|offset|location geofence|end_of_task bool, channel}; per-user default reminder setting; per-priority sound mapping.
- API needs: reminder CRUD; geofence registration; end-time reminder computed from duration.

### Acceptance criteria (unexecuted)

- A duration task with "At the end" fires at end time, not start.
- Multiple reminders on one task each fire.
- Location reminder is absent on web/desktop.

## 5. Calendar views and options

Sources: https://help.ticktick.com/articles/7055782085826445312, https://help.ticktick.com/articles/7055782149730861056, https://help.ticktick.com/articles/7063851189372190720 (all retrieved 2026-11-29)

Exact behavior as the source states it:

- Views: Week (mobile offers timeline layout with all-day bar + vertical timeline, and grid layout with an 8-block design), Day, 3-Day, Month, List; desktop adds Multi-Day and Multi-Week (2 or 3 weeks) views.
- View options: Color by List, Tag, or Priority (list/tag colors customizable per list/tag; priority colors fixed); habits and countdowns colored fixed or individually; Filter View Range to include only chosen lists; Style Modern/Classic; Show Item Icons toggle (Alt/Option reveals icons temporarily on desktop).
- Additional Time Zone: up to five time zones total (current + four), each with icon and label, reorderable.
- Toggles: Show Details, Show Completed, Show Check Items, Show All Repeat Cycles/Future Cycles, Show Habit, Show Focus Records.
- Batch operations on Windows and Web: Ctrl/Cmd-click or drag-select multiple tasks, drag to reschedule or right-click for options; macOS lacks drag-and-drop. Postpone: multi-select then one-click postpone in list or calendar.
- Task creation in calendar: click date grid; long-press timeline for a one-hour default block; long-press and drag for arbitrary duration; drag block edges to adjust; all-day/multi-day via All Day toggle with start and end dates; grid layout long-press across date boxes creates multi-day tasks.
- Arrange Tasks: undated tasks live in a side panel and drag onto the calendar.
- Alternate calendars: Korean Lunar, Hebrew, Hijri, Indian, Persian, Chinese Lunar (Settings > Date & Time). Week start day configurable. Mini Calendar on Web/Windows.
- Timeline interactions: two-finger zoom or Ctrl+wheel changes scale; time ranges can be hidden and re-expanded; completed tasks render lighter in Week View.
- Subtasks and recurring tasks visibility are controlled by view-option toggles (their absence means the toggle is off).

### Proposed place in our app (design only)

- Screen: view switcher (day/3-day/week/multi-day/month/list) with a View Options sheet; undated-task side panel with drag-in scheduling.
- Data model: view preferences per user per view (color rule, filters, toggles, extra time zones max 5).
- API needs: none beyond task date queries; alternate-calendar rendering is a presentation concern.

### Acceptance criteria (unexecuted)

- A fifth additional time zone can be added; a sixth is refused.
- Hidden time ranges collapse and expand without data loss.
- Postpone shifts all selected tasks in one action on Web/Windows.

## 6. Timeline view (Gantt-lite)

Sources: https://help.ticktick.com/articles/7055780375439605760, https://help.ticktick.com/articles/7055782331050622976 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Horizontal continuous timeline of dated tasks in a regular list, folder, or filter; smart lists (Today, Tomorrow, Next 7 Days) do not support it.
- Click blank area to create a task pre-dated to that spot; undated tasks sit in an "Arrange Tasks" side section and drag in.
- Task block position = start/end; block length = duration; drag to move, drag edges to resize.
- Display ratio switchable day/week/month; pinch zoom on mobile; landscape supported; mobile requires app version V6.4+.
- Limitation stated: the Timeline view cannot display all recurring cycles of a task.
- Colors by list, tag, or priority via View Options.

### Proposed place in our app (design only)

- Screen: horizontal timeline component reusing the calendar's drag/resize interactions.
- API needs: range query of dated tasks with duration for the window; no occurrence expansion for recurring tasks (documented limitation to mirror or consciously fix).

### Acceptance criteria (unexecuted)

- Only dated tasks render; undated tasks appear in the side panel.
- Timeline view is unavailable on smart lists.
- Recurring tasks show no expanded future cycles in this view.

## 7. Kanban, grouping and sorting

Source: https://help.ticktick.com/articles/7056594711640801280 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Hierarchy model: Folder > List > Section > Task > Subtask (five levels).
- Grouping options: custom Sections (regular lists only; smart lists cannot have custom groups), plus smart groups: by List, by Time (Today/Tomorrow/Next 7 days/Later/Overdue), by Priority (High/Medium/Low/None), by Tag, by Assignee (shared lists), by Created Time.
- Sorting options: Date, Priority, Created Time, Modified Time; restore-default-date-order button.
- Kanban view supports the same Group & Sort, e.g. grouping by Time renders Today/Tomorrow/Next 7 Days as columns.

### Proposed place in our app (design only)

- Data model: section {list_id, name, sort}; group/sort preference per list; five-level container hierarchy.

### Acceptance criteria (unexecuted)

- Smart lists reject custom section creation.
- Group by Time buckets match the five named buckets.

## 8. Eisenhower Matrix

Source: https://help.ticktick.com/articles/7055782055577124864 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Four quadrants (Urgent & Important; Not Urgent & Important; Urgent & Unimportant; Not Urgent & Unimportant); tasks auto-place by priority and rules; the matrix is a view - tasks stay in their original lists, no duplication or moving.
- Creating a task in a quadrant auto-sets attributes per that quadrant's rules (example: Urgent & Important sets date = today and priority = High). Dragging a task between quadrants rewrites its attributes to the target quadrant's rules. Attribute edits re-place the task automatically.
- Quadrant filtering rules are customizable per quadrant; a task matching multiple quadrants' rules appears in each of them.
- Enable via Settings > Tab Bar (mobile) or Settings > Feature (desktop); quadrant order draggable; completed-task visibility toggle; per-quadrant options (Edit Matrix, Show Details, Show Completed, Show Check Items, Group & Sort); desktop supports only Sort; widgets exist on Android/iOS/Windows/macOS.

### Proposed place in our app (design only)

- Screen: 2x2 matrix view with per-quadrant rule editor.
- Data model: quadrant {rule: predicate over priority/date}; no storage of placement - derived.
- API needs: rule evaluation reused from the filter engine.

### Acceptance criteria (unexecuted)

- A task created in Urgent & Important gets today's date and High priority.
- A task matching two quadrant rules renders in both.
- No task row is moved between lists by matrix operations.

## 9. Filters

Source: https://help.ticktick.com/articles/7055782240994721792 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Filters are user-created smart views enabled via Settings > Smart Lists.
- Normal filtering: by list, tags, date, and other attributes, plus keyword content filtering.
- Advanced filtering: multi-statement queries with AND/OR logical operators over lists, dates, priorities, tags; a Preview button shows results before saving.

### Proposed place in our app (design only)

- Screen: filter builder with normal (form) and advanced (logic) modes and live preview.
- API needs: predicate evaluation endpoint shared with smart lists and the matrix.

### Acceptance criteria (unexecuted)

- Advanced filter with OR across two tags returns the union; preview matches saved results.

## 10. Focus / Pomodoro

Sources: https://help.ticktick.com/articles/7055782010496745472, https://help.ticktick.com/articles/7055781980423585792, https://help.ticktick.com/articles/7055781994591944704 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Modes: Pomodoro (default 25 minutes focus + 5 minute break; the concept page notes a longer break after 4 pomodoros) and Stopwatch (count-up).
- Start paths: Focus tab; task swipe action (configurable in Settings > General > Swipe Actions); long-press task context menu (iOS); right-click (desktop); task detail "..." menu; reminder pop-up "Focus" button.
- Timers: saved focus presets bindable to a task or habit; per-timer weekly/monthly/yearly stats; retroactive "+ Add Record".
- Session controls: +/- time adjustment mid-session; Focus Note capture; after completion, Extra Time appends to the record, or Edit Focus Duration corrects it manually.
- Focus Statistics: distribution pie chart by task.
- Sync Across Devices toggle: start/pause/finish on one device mirrors to others.
- White noise options (not on Web); full-screen clock styles (Simple Digital, Page Flip, Pixel); Screen Always On (mobile); Floating Window (mobile); Flip Start (mobile; timer runs only while the phone faces down); Strict Mode with app Allowlist (Pomodoro only, iOS 16+); iOS 16.1+ Live Activity with customizable color/style; macOS pomo-end notifications depend on system "Play sound for notifications".

### Proposed place in our app (design only)

- Screen: focus tab with mode toggle, task/habit binding, stats page.
- Data model: focus_session {task_id|habit_id|null, mode, planned_seconds, actual_seconds, started_at, ended_at, note}; preset timers table.
- API needs: session CRUD; cross-device session state sync; stats aggregation by task.

### Acceptance criteria (unexecuted)

- Strict Mode is unavailable in Stopwatch mode.
- Editing focus duration after the fact updates the record and stats.
- A session started on one device appears live on another when sync is on.

## 11. Habit tracker

Sources: https://help.ticktick.com/articles/7055781878401335296, https://help.ticktick.com/articles/7055781805944733696, https://help.ticktick.com/articles/7055781785312952320, https://help.ticktick.com/articles/7055781896457814016 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Module must be enabled (Settings > Tab Bar / Functions). A Habit Gallery offers 60+ predefined habits in four categories (life, health, exercise, mentality); custom habits have name, icon, and an encouragement line.
- Frequency: configurable per habit, e.g. three times a week rather than daily.
- Goals: quantity goals ("Reach a certain amount", e.g. 5 words/day); three check-in recording methods - Automatic Recording (fixed amount per swipe, e.g. one cup of water), Manual Recording (enter the amount each time), Complete All (single swipe completes the day).
- Reminders: multiple times per day per habit (example 9:00, 12:00, 18:00, 21:00); a habit with a time reminder appears on the calendar timeline.
- Review: Check-in Overview, Monthly Check-in Table, yearly heat map; missed check-ins can be backfilled by tapping a date; daily mood and log capture (Habit Logs, can be turned off); checked-in style switch (checkmark vs habit icon, desktop only).
- Organization: habits grouped into morning/afternoon/evening/other sections by long-press drag; habits can show in Today/Next 7 Days smart lists; Habit Heat Map widget; calendar Show Habit toggle.
- Archive vs Delete: archive hides and is restorable ("Pick up habit"); delete permanently removes the habit and all check-in records, unrecoverable.

### Proposed place in our app (design only)

- Screen: habit tab with gallery, check-in sheet, stats (month table, heat map), archive.
- Data model: habit {frequency_rule, goal: none|quantity, recording: auto|manual|complete_all, unit, archived}; checkin {habit_id, date, amount, mood, log}; reminder times array per habit.
- API needs: check-in upsert (backfill supported), streak/stats aggregation, archive/restore.

### Acceptance criteria (unexecuted)

- A 3x/week habit counts the week complete at three check-ins [U: source states frequency is settable, not the completion rule].
- Backfilling a past date updates the month table and heat map.
- Delete warns that records are unrecoverable; archive does not.

## 12. Sharing and collaboration

Sources: https://help.ticktick.com/articles/7055781706355179520, https://help.ticktick.com/articles/7055781688281923584 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Only regular self-created lists can be shared; smart lists and Inbox cannot. Invite by email (unregistered emails get an activation link) or by shareable link; invitations are accepted from the Notifications center.
- Member cap: a list can be shared with up to 29 members; only the list owner needs Premium; non-premium members cannot use premium features. Privacy: only the shared list's content is visible to others.
- Per-member permissions: edit, comment, or read-only, set from the Members panel.
- Assignment: any member can assign tasks; assign from task detail, in bulk via multi-select, or at creation with "@" in the input field. Assignees get Notification Center alerts. Comments support @mentions with notifications.
- Per-list notification controls: enable events (Complete a task/Undo, Add a task/note, Delete/Move a task/note); reminder scoping per list (All Tasks, All Tasks except assigned to others, Tasks Assigned to Me, No Reminders); Show in Smart List scoping with the same four options controlling what shared-list tasks appear in All/Today/Tomorrow/Next 7 Days.
- Audit: Task Activities per task; List Activities (who did what across the list) on desktop only.

### Proposed place in our app (design only)

- Data model: list_member {list_id, user_id, role: owner|edit|comment|read}; task.assignee_id; per-member list settings {notify_events, reminder_scope, smart_list_scope}.
- API needs: invite create/accept; role enforcement middleware; activity log per list and per task.

### Acceptance criteria (unexecuted)

- A 30th member invite is refused.
- Read-only members cannot edit or comment.
- A member's smart lists honor the Show in Smart List scoping.

## 13. Capture channels and smart recognition

Source: https://help.ticktick.com/articles/7055782422935240704 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Smart Recognition: dates/times typed in the task content are auto-detected and set as the reminder time (example "Meeting at 9 tomorrow"); a recognized date can be cancelled with Delete or by clicking it; global off switch in Settings > General > Smart Recognition > Smart Date Parsing.
- Task Defaults: pre-filled date, list, priority for new tasks (Settings > General > Task Default).
- Voice add: long-press "+" (time info in speech is parsed into deadline/reminder; iOS has real-time transcription, Android does not); recording mode up to 30 minutes, auto-saves at limit, saving both recording and text requires Pro, iOS 17+, some Android models unsupported.
- Widgets add; global desktop shortcut Shift+Alt+A.
- Email-to-task: two addresses - todo@mail.ticktick.com (must send from the registered account email) and a per-user personalized address (accepts mail from any sender).
- Siri: enable in Import & Integration; "Auto-import from Reminders" imports the Reminders default list on every app open and deletes the originals from Reminders to avoid double reminders.
- Clipboard: with "Recognize information in clipboard" on, opening the app with time-bearing text on the clipboard prompts to add; multi-line clipboard prompts Batch Add Tasks.

### Proposed place in our app (design only)

- API needs: inbound-email webhook keyed per user; clipboard parsing client-side; defaults profile per user.

### Acceptance criteria (unexecuted)

- Mail to the personalized address from an unregistered sender becomes a task; mail to todo@ from an unregistered sender does not [U: source implies rejection by the registered-address rule].
- Disabling Smart Date Parsing leaves typed dates as plain text.

## 14. Backup, import, calendar subscriptions, and Google integration

Sources: https://help.ticktick.com/articles/7055781405648748544, https://help.ticktick.com/articles/7055781614550253568, https://help.ticktick.com/articles/7055781574649839616, https://help.ticktick.com/articles/7055781593733922816 (retrieved 2026-11-29)

Exact behavior as the source states it:

- Backup & Import on web (Settings > Account > Backup & Import): generate backups, import backups, import from other apps. Direct import paths exist for Reminders, Todoist, Microsoft To Do (mobile) and additionally Any.do, Wunderlist, OmniFocus, Toodledo, iCal (web).
- Subscribing to TickTick elsewhere: per-list subscription URL generation (Settings > Integrations & Import > Others > Subscribe to TickTick; enable URL, pick list, paste into the external calendar).
- Subscribing into TickTick: Local Calendar, Google, iCloud, Outlook, Exchange, CalDAV, and URL calendars.
- Google Calendar has two distinct modes. "Subscribe from Google Calendar": Google events display in TickTick (including Today/Next 7 Days smart lists and calendar view) and add/modify/delete of those events syncs bidirectionally. "Integration with Google Calendar" (requires Android/iOS v7200, Windows/Mac/Web v5500): chosen TickTick lists map to chosen Google calendars; tasks with time attributes in the list become Google events; new Google events become tasks in the mapped list; configurable Default Tags and Default List for synced-in events.

### Proposed place in our app (design only)

- Data model: calendar_link {list_id, provider, external_calendar_id, direction: subscribe|integrate, default_tag_ids, default_list_id}; per-list feed tokens.
- API needs: iCal feed per list; provider sync workers with bidirectional mapping and default-attribute stamping.

### Acceptance criteria (unexecuted)

- Events from a subscribed Google calendar appear in Today/Next 7 Days.
- A Google event created in the integrated calendar lands in the mapped list with the configured default tags.
- Each list yields a distinct subscription URL.

## 15. Arabic / RTL and i18n observation

- Observed on https://ticktick.com/language_support (retrieved 2026-11-29): TickTick localizes through the online platform Weblate with volunteer translators; users whose language is missing can submit a form to join translation. This is an official localization-workflow contract (community translation with a translation guide).
- Observed on the calendar FAQ (section 5 sources): alternate calendars include Hijri (alongside Korean Lunar, Hebrew, Indian, Persian, Chinese Lunar) under Settings > Date & Time.
- Arabic UI language availability: not found in the pages fetched (language_support page lists no languages). RTL layout support: not found in the pages fetched. Both explicitly unknown.

## Source list (all retrieved 2026-11-29)

1. https://help.ticktick.com/articles/7055782206349770752 (Set Up Recurring Tasks)
2. https://help.ticktick.com/articles/7055782408586526720 (Task Details)
3. https://help.ticktick.com/articles/7055782219767349248 (Multilevel Tasks)
4. https://help.ticktick.com/articles/7055782395743567872 (Effective Reminder Feature)
5. https://help.ticktick.com/articles/7055782085826445312 (Calendar View Options)
6. https://help.ticktick.com/articles/7055782149730861056 (Week View)
7. https://help.ticktick.com/articles/7063851189372190720 (FAQ - Calendar)
8. https://help.ticktick.com/articles/7055780375439605760 (Timeline View)
9. https://help.ticktick.com/articles/7055782331050622976 (Timeline View: project management)
10. https://help.ticktick.com/articles/7056594711640801280 (Group & Sort)
11. https://help.ticktick.com/articles/7055782055577124864 (Eisenhower Matrix)
12. https://help.ticktick.com/articles/7055782240994721792 (Filters)
13. https://help.ticktick.com/articles/7055782010496745472 (How to Start Focus)
14. https://help.ticktick.com/articles/7055781980423585792 (Timer)
15. https://help.ticktick.com/articles/7055781994591944704 (How to Maintain Focus)
16. https://help.ticktick.com/articles/7055781878401335296 (Start a New Habit)
17. https://help.ticktick.com/articles/7055781805944733696 (Better Achieve Habits)
18. https://help.ticktick.com/articles/7055781785312952320 (Habit Review)
19. https://help.ticktick.com/articles/7055781896457814016 (Habit Tracker)
20. https://help.ticktick.com/articles/7055781706355179520 (How to Share a List)
21. https://help.ticktick.com/articles/7055781688281923584 (How Teams Can Collaborate)
22. https://help.ticktick.com/articles/7055782422935240704 (Add Tasks)
23. https://help.ticktick.com/articles/7055781405648748544 (Data Backup and Import)
24. https://help.ticktick.com/articles/7055781614550253568 (Calendar Subscriptions)
25. https://help.ticktick.com/articles/7055781574649839616 (Subscribing to TickTick in Third-Party Calendars)
26. https://help.ticktick.com/articles/7055781593733922816 (Google Calendar)
27. https://ticktick.com/language_support (Translations)
28. https://ticktick.com/about/tos (Terms of Service; license basis)
