> EVIDENCE: Motion, docs only, first delivery. Terms https://www.usemotion.com/terms (limited-use and IP only). Disregard broad claims about closed source or no public repository. Offline-editing checks are our design, not vendor guarantees.

# Chunk 02 — Motion: auto-scheduling engine, task states, calendar sync

Research lane: learning-hub planning/scheduling (peer-requested, relayed by main).
Product: Motion (usemotion.com).
Retrieval date for every source: **2026-11-29** (Africa/Cairo).
Status: documentation research only. No account, no install, no purchase, no product UI opened, nothing tested.

## License check (done first)

Motion is a proprietary, closed-source commercial SaaS. Observed evidence: `https://www.usemotion.com/terms`, section "1.2 Limited License" (retrieved 2026-11-29) grants only "a non-exclusive, limited, non-transferable, and freely revocable license to use the Service, only for your personal or internal (as applicable), noncommercial use", and the same terms forbid "copying, distributing, or disclosing any part of the Service in any medium". There is no public source repository for the product; the public API (`docs.usemotion.com`) documents endpoints only, and the desktop app ships as a signed binary via Homebrew (`usemotion/desktopapp` releases). **No source was read.** Everything below is from Motion's own help center plus the API docs landing page.

## Coverage by type (13-type matrix, chunk 02)

| Type                      | Covered here? | Where                                                                |
| ------------------------- | ------------- | -------------------------------------------------------------------- |
| 1 admin/billing           | partial       | §13 (API keys, workspaces, integrations admin)                       |
| 2 accessibility           | no            | nothing documented in the pages I read [U]                           |
| 3 offline                 | partial       | §14 (mobile app is an online companion; no offline mode documented)  |
| 4 security/privacy        | thin          | §13 (API key guidance only; no security page read) [U]               |
| 5 integrations            | yes           | §12                                                                  |
| 6 analytics               | partial       | §4, §5 (ETAs and task states are the only reporting surface I found) |
| 7 gamification            | no            | nothing found                                                        |
| 8 social/collaboration    | yes           | §10 (sharing, calendar groups), §11 (booking links)                  |
| 9 content authoring       | partial       | §1 (task fields), §14 (docs with inline tasks)                       |
| 10 moderation             | n/a           | no user-generated public content in scope                            |
| 11 support                | light         | §15                                                                  |
| 12 onboarding             | light         | §15                                                                  |
| 13 product bilingual/i18n | yes           | §16                                                                  |

## Sources (raw per-file line counts, `wc -l` of the fetched page text; 1536 lines total across 18 files)

| File | Page                                                                  | URL                                                                                                                                    | Lines |
| ---- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| a01  | Auto-scheduling How-to Guide                                          | https://www.usemotion.com/help/time-management/auto-scheduling/auto-scheduling-how-to-guide                                            | 141   |
| a02  | Scheduling models (Uni & Bi-directional sync)                         | https://www.usemotion.com/help/time-management/auto-scheduling/reference-auto-scheduling/scheduling-models-uni-and-bi-directional-sync | 88    |
| a03  | Free vs Busy Tasks                                                    | https://www.usemotion.com/help/project-management/task/reference-tasks/free-vs-busy-tasks-in-motion                                    | 158   |
| a04  | Conflicts & Overrides                                                 | https://www.usemotion.com/help/project-management/meeting-events/reference-meeting-events/conflicts-and-overrides                      | 22    |
| a05  | All Things Calendars How-to Guide                                     | https://www.usemotion.com/help/time-management/all-things-calendars/all-things-calendars-how-to-guide                                  | 47    |
| b01  | What Auto-Scheduling considers                                        | https://www.usemotion.com/help/time-management/auto-scheduling/reference-auto-scheduling/what-auto-scheduling-considers                | 24    |
| b02  | How Auto-Scheduling Works: Behind the Scenes                          | https://www.usemotion.com/help/time-management/auto-scheduling/reference-auto-scheduling/how-auto-scheduling-works-behind-the-scenes   | 72    |
| b03  | Task Scheduling FAQ                                                   | https://www.usemotion.com/help/project-management/task/task-scheduling-faq                                                             | 61    |
| b04  | Recurring Task Cadences                                               | https://www.usemotion.com/help/project-management/task/reference-tasks/recurring-task-cadences                                         | 42    |
| c01  | Task States & Task Types                                              | https://www.usemotion.com/help/project-management/task/reference-tasks/task-states-and-task-types                                      | 121   |
| c02  | Task                                                                  | https://www.usemotion.com/help/project-management/task                                                                                 | 251   |
| c03  | Troubleshooting: why tasks aren't scheduling                          | https://www.usemotion.com/help/project-management/task/reference-tasks/troubleshooting-why-tasks-arent-scheduling-as-expected          | 25    |
| c04  | All things Google                                                     | https://www.usemotion.com/help/time-management/all-things-calendars/reference-all-things-calendars/all-things-google                   | 181   |
| c05  | Display Options                                                       | https://www.usemotion.com/help/getting-started/display-options                                                                         | 118   |
| d01  | Motion API Docs (landing page only; the reference is client-rendered) | https://docs.usemotion.com/                                                                                                            | 17    |
| d02  | Concept: Booking Links                                                | https://www.usemotion.com/help/time-management/booking-links/concept-booking-links                                                     | 29    |
| d03  | Integrations How-to Guide                                             | https://www.usemotion.com/help/settings/integrations/integrations-how-to-guide                                                         | 93    |
| d04  | Mobile App                                                            | https://www.usemotion.com/help/getting-started/mobile-app                                                                              | 46    |

---

## 1. Task fields (the input surface for scheduling) — T9

From the task modal walkthrough, in the order the docs list them: title, priority, duration, schedule (one-time or recurring), chunk (min chunk size), start date, due date, **hard deadline toggle**, status, label, workspace, project, stage, folder, custom fields, attachments, activity.

Three "essential criteria" for something to be a task: actionable, has a duration estimate, has a deadline. Their own test for task vs event: _"Can Motion move this around in my schedule?"_ If it has to happen at one fixed time, it is an event.

Priority levels named: **ASAP, High, Medium, Low** (ASAP highest).

## 2. What auto-scheduling considers — T6 (as a surface) / core

The docs give this as the complete parameter table:

| Parameter          | Stated behavior                                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Start date         | Earliest date the task may begin; never scheduled before it "even if time is available". For recurring tasks it defines the first occurrence. |
| Duration           | Total estimated time; **can be chunked**, and each chunk becomes its own scheduled session.                                                   |
| Deadline           | Latest time it must be done; sooner deadlines are prioritized. Tasks without deadlines "may be delayed".                                      |
| Priority           | Higher priority is placed earlier or in better slots.                                                                                         |
| Chunking           | Long tasks split to fit gaps "while still respecting total duration and effort"; a **minimum chunk** size applies.                            |
| Schedules & breaks | Working hours per schedule; breaks between tasks.                                                                                             |
| Calendar events    | Busy events are unavailable and are bypassed.                                                                                                 |
| Recurring          | Recurring tasks can be pushed inside their recurrence window but must follow repeat rules.                                                    |

## 3. Algorithm behavior and edge cases — core

Stated flow: inputs (duration, start date, deadline, priority, effort + schedules + events) → "optimization engine scans for open time blocks and places tasks in the most efficient order": deadlines and high priority first, split long tasks, respect breaks/schedules/events → output: blocks on the calendar **with ETAs**.

Hard rules the docs state:

- **No duration → cannot be scheduled.**
- **No deadline or no priority → "won't be scheduled"** (this is stated twice, in the edge-case table and the troubleshooting table).
- **Start date in the future → not scheduled until that date**, even if earlier time is free.
- **Chunking respects a minimum block size** ("won't split into blocks too small to be useful"). The numeric minimum is not stated [U].
- **Conflicting constraints → state "Could not fit"** ("unschedulable").
- **Could-not-fit window: 31 days** (92 days for Motion teams) — the scheduler looks that far ahead before giving up.
- **Past due → rescheduled into the next available slot**, with an overdue indicator.
- **Tasks keep moving** when higher-priority work or new events appear; this is called out as expected behavior.
- **Events always override task blocks.**
- **Cross-project:** scheduling weighs tasks across all projects in the workspace; sooner-deadline/higher-priority tasks across projects win.
- **Cross-workspace: not supported.** All scheduling logic applies within the workspace the task was created in.
- **ETA per task** = predicted completion time, used as the early-warning signal ("beacons") for deadline risk.

## 4. Task states (6) — T6

| State            | Meaning as stated                                                                                                        | Visual                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| On Time          | Scheduled and progressing ahead of deadline                                                                              | grey, solid border, status ring                           |
| Actively Working | Started or has activity ("in progress")                                                                                  | overlaps the black now-line; status ring color            |
| Past Due         | Either the deadline passed, or the task is scheduled to finish after its deadline **even if that slot is in the future** | red ❗                                                    |
| Can't Fit        | No feasible slot found within the 31-day (92 for teams) window                                                           | pinned at top of calendar, red ❗ (plus 🔄 for recurring) |
| Ghost            | Placeholder in an inactive project stage, not yet schedulable                                                            | 🕓, dotted border, lighter                                |
| Locked           | Manually placed or time-blocked by hand                                                                                  | 🔒                                                        |

**Locked rule worth copying exactly:** Motion reschedules a locked task only "if they aren't completed within 60 minutes of their scheduled time slot for completion."

## 5. Task types (5) — T9

1. **Created from Siri/email (AI-generated)** — ✨.
2. **Recurring** — 🔄. Stated: "two instances of the same task cannot be scheduled on the same day."
3. **Chunked** — ½ symbol. The time tracker splits automatically: a 2-hour task where the user says they are spending 1 hour becomes two chunks labelled 1/2 and 2/2.
4. **Regular/one-off**.
5. **Reminder** — "tasks with a duration of 4 minutes or less"; pinned at the top of the calendar and **not scheduled on it**.

## 6. Chunking — core

- Set total duration, then **Min chunk**; Motion splits into blocks of at least that size and spreads them across the calendar.
- Their stated use case is literally study and heavy cognitive work ("reports, design work, research, or studying").
- The FAQ confirms: a 10-hour task with a min chunk avoids one giant block.
- Chunk size is edited by changing duration or splitting the task manually.

## 7. Schedules (working hours) — core

- Settings > Schedules > + New schedule: name, days, time blocks (drag to select). Multiple schedules are the intended pattern (Work, Personal, Weekend, "Crunch Time").
- A task carries a **Schedule** field; the task is then only placed inside those blocks.
- **Hard deadline overrides the schedule**: "Motion could auto schedule the tasks outside of the assigned schedule so that you avoid missing the task's deadline." The FAQ repeats this and gives the fix (disable hard deadline) for users who do not want it.
- **Recurring task custom schedule:** the Schedule field can be set to Custom with its own days and time range, plus an optional **ideal start time** inside that window.
- **No restore:** deleting a schedule is permanent ("you will need to recreate that schedule").
- Changing a schedule applies "immediately to future auto-scheduled tasks"; existing tasks must be reassigned or the schedule set as default.
- Per-day copy: one day's hours can be copied to the next.

## 8. Recurring tasks: master vs child, cadences, missed instances — core

**Cadences (as enumerated):** Daily (every day, weekdays, or specific days); Once a Week (specific days, any weekday, any day); Once Every 2 Weeks (day/weekday/any-day within week 1 or week 2); Once a Month (1st–4th occurrence of a weekday, any day of month, any day in a given week); Once Every 3 Months (first or last occurrence of a weekday, any day in week 1/2/last, any day in month 1/2/3).

**Master vs child (the cleanest ownership rule I found in either product):**

- Master = the original defining the pattern. Editing it (title, assignee, project, labels, recurrence) applies to all **future** child instances.
- Child = one occurrence. **Only status, duration and deadline are editable per instance.** Nothing else, and changes do not propagate.

**Missed instances — the docs contradict each other, and this matters for a study planner:**

- Recurring Task Cadences: "If you miss a recurring task instance, our system intelligently re-schedules the instance for another time instead of creating a duplicate task." Also: "Daily recurring tasks are unable to be rolled into the next day, as that is when the new occurrence of the task will be created. If there is no available time... it will result in a 'could not fit' state."
- Task Scheduling FAQ #9: "Motion will not automatically reschedule that specific instance later in the same week. Instead, the task is considered overdue, and the next recurrence will still appear on the originally defined schedule."
- Task States & Task Types: missed instances "may either go past due if the task has a more spread-out cadence, or may not be scheduled at all if it is a daily recurring task".

Reading that reconciles all three: a missed instance is **not** moved within its own window; it goes Past Due and the series continues on the original cadence; for a daily task there is nowhere to put a second instance the same day, so it ends up Could Not Fit. The "re-schedules the instance" line is marketing-level and is contradicted by the other two pages. **Treat the FAQ and the state page as the behavior, the cadences page as unreliable [U].**

## 9. Calendar sync model — T5

- **Events: bi-directional.** Created in Motion → appears in the external main calendar; created externally → appears in Motion; edits mirror both ways (allow 1–2 minutes); deletes propagate both ways.
- **Tasks: uni-directional, outward only.** Tasks appear in the external **main** calendar only (not secondary or shared calendars; iCloud is not supported for task sync). External edits to a task block do **not** flow back; dragging a task block in Outlook leaves Motion unchanged. Deleting the block externally removes only the block there; the Motion task stays scheduled.
- Stated reason for the asymmetry: external calendars lack deadline, duration, priority and effort, so inbound task data would break the scheduler.

**Which calendars count for conflicts:** "Calendar Grouping" in Settings > Calendars; groups like "My Calendars" and "Frequently met with". **Only calendars in the group Motion checks create conflicts**; a meeting on an ungrouped calendar will be double-booked with a task. This is the most common real failure mode and it is stated in three separate pages.

## 10. Free vs busy, and how task blocks look to other people — T8

Events: user sets free/busy explicitly.

- Busy event: no tasks scheduled inside; time shows unavailable; other events cannot be placed there either.
- Free event: tasks can be scheduled on top of it.

Tasks: **the user does not set free/busy per task**; one of three account settings decides:

1. **Only show tasks in Motion calendar** — external calendar stays empty; external people can book over everything.
2. **Show all tasks as free** — visible externally as free; others can book over them; Motion reschedules the task when that happens.
3. **Show at-risk tasks as busy** — tasks start free and flip to busy in two cases: a task is close enough to its deadline that one more reschedule would make it late, or it is already past due. At-risk tasks also get a red exclamation mark.

Conflict resolution rules: events always win over tasks; two overlapping events stay double-booked (Motion mirrors the external calendar); free events do not block; **all-day events block the whole day only if marked Busy**; **tentative events are treated as Busy** unless declined or removed externally; declined events do not block and disappear from the active view.

## 11. Booking links — T8

A shareable link that lets others book into the user's real-time availability. The concept page states the mental model only: "you set the rules (availability, duration, buffers, limits); Motion handles the logistics". Event setup, buffers and limits are on separate pages I did not read [U]. Timezone note: the default timezone "will apply to your booking links and task manager".

## 12. Integrations — T5

Named in the pages I read: Google Calendar, Outlook, iCloud, Siri Shortcuts, Zapier (one-way: creates tasks in Motion only), email-to-task (`tasks@usemotion.com` / `task@usemotion.com`; subject becomes title, body becomes description, task assigned to sender), AI Notetaker (proposes action items after a meeting, each approved or dismissed), AI Chat and AI Agenda task creation, Motion Docs (`/task` inline), and the integrations list in Settings (Gmail, Salesforce, HubSpot, Microsoft Teams, GitHub, Mailgun named). Public API with per-key permissions (edit permissions, disable, delete).

## 13. Admin, API keys, workspaces — T1 / T4

- Workspaces are the scheduling boundary: **tasks cannot be scheduled across workspaces**.
- API keys live under Settings > API; named, permission-editable, disable-able, deletable.
- Team plan extends the could-not-fit horizon from 31 to 92 days (the only plan difference the docs state).
- Security: nothing beyond "treat your API key like a password" [U]. No security or data-handling page read.

## 14. Mobile, offline, docs — T3 / T9

- Mobile app is explicitly a **companion**: "may not provide the same robust experience as the Desktop App"; keeps the user current on schedule changes; supports task/event description edits, attachments, notifications (mentions, new assignments, status changes).
- **No offline mode is documented** [U]. The FAQ and help pages assume a live connection; nothing describes local caching or conflict resolution.
- Motion Docs support inline task creation (`/task`, or highlight text > Create Task).

## 15. Support and onboarding — T11 / T12

- Support: help center, `support@usemotion.com` implied by the API docs ("contact support"); no SLA or channel list read [U].
- Onboarding: first-run content is a "What is Motion?" page and per-feature how-to guides; no guided setup flow is documented in the pages I read [U].

## 16. Product bilingual / i18n mechanics — T13

- UI is **English only** as far as any page I read shows. No language setting appears in Display Options (theme, week start, timezone only) or in Settings > General.
- **No localization workflow, string catalog, community translation program, translation memory or glossary is documented** [U]. Closed source, so nothing is observable.
- **Locale fallback:** none to observe. Regional settings exposed are **Start week on (Sunday or Monday)** and **timezone** (default plus secondary display column). Motion states the week-start setting "is purely cosmetic and for display purposes and does not influence task scheduling or deadlines".
- **RTL:** no RTL layout or bidi handling documented [U]. Arabic text inside titles and notes is plausible but untested.
- **Arabic search / Hijri:** not documented [U]. No search-language setting and no Hijri calendar option appears.
- **Timezone behavior that does exist (and is unusual):** the timezone does **not** update automatically when the user travels; Motion detects the device zone change and **prompts to confirm** the switch. Booking links and the task manager use the default zone.

## 17. Gaps

1. The numeric **minimum chunk size** is never stated [U].
2. The optimization ordering between priority and deadline (which wins) is described loosely ("prioritizes deadlines and high-priority tasks first") with no tie-break rules [U].
3. No API field names: `docs.usemotion.com` is a client-rendered app and returned only its landing shell to every fetch, including `/openapi.json` and `/api-reference/tasks` [U].
4. "Effort" appears as an input in two pages but is never defined as a field in the task modal [U].
5. DST and cross-timezone recurring behavior is not documented; the only stated rule is the manual timezone plus a confirmation prompt [U].
6. Whether "Show at-risk tasks as busy" applies per task or per account is implied account-level but not stated [U].
7. Booking link setup (buffers, limits, durations) not read [U].

---

## Proposed place in our app (design only, nothing built)

Same caveat as chunk 01: I have not inspected our schema, so every table and field is a proposal.

**Screens**

1. `Plan > Today` gets a **state chip per block**, borrowed from Motion's six states: on time, in progress, past due, can't fit, ghost (not yet schedulable), locked (manually placed). Ghost maps cleanly to our "scheduled but not yet due" cards and locked maps to a pinned study block.
2. `Plan > Unscheduled` rail: anything that cannot fit, with the reason ("no duration", "no deadline", "no room in 31 days"). Motion's "Could not fit" is the single most useful UI idea in this product: it tells the user _why_ nothing happened instead of silently doing nothing.
3. `Plan > Review` keeps our chunk-01 action log; Motion adds the notion of a **predicted finish time per block** ("ETA"), which is cheap and makes overload visible before it happens.

**Data model (proposed additions)**

- `task_plan.planned_min` already proposed in chunk 01; add `min_chunk_min` and `chunk_mode` (`none` / `auto`).
- `plan_block` gains `state` (`on_time`, `in_progress`, `past_due`, `cant_fit`, `ghost`, `locked`) and `locked_at`, plus `predicted_finish_ts`.
- `plan_schedule(id, name, is_default)` + `plan_schedule_hours(schedule_id, weekday, start_min, end_min)` so a user can keep separate "weekday study" and "weekend catch-up" windows. Our local-first app has no workspace, so one default plus per-course overrides is enough.
- `recur_series(id, cadence, interval, byweekday, bymonthday, bysetpos)` + `recur_instance(series_id, due_date, state)` to model master vs child, with per-instance edits limited to status, duration and due date (Motion's rule, and a good one: it prevents a single edited occurrence from silently rewriting the series).

**API**

- `GET /plan/unscheduled?reason=` returns blocks that could not be placed with a machine-readable reason code.
- `POST /plan/block/:id/lock` and `DELETE /plan/block/:id/lock`.
- `PATCH /plan/recur/:series_id` (master edit) vs `PATCH /plan/instance/:id` (allowed fields only, 422 otherwise).
- MCP: `get_unscheduled`, `lock_block`, `predict_finish`.

**Acceptance criteria (unexecuted)**

- [ ] A task with no duration is refused at creation with a clear message, or created in the unscheduled rail with reason `no_duration`; it is never silently dropped.
- [ ] A task with no due date is still schedulable (we deliberately diverge from Motion here; see below).
- [ ] A block cannot start before `start_date`.
- [ ] A 10-hour task with `min_chunk_min = 120` produces blocks of at least 120 minutes, spread across at least 2 days, never a single 10-hour block.
- [ ] A manually moved block becomes `locked` and survives the next replan; it is released automatically only if the user did not complete it within 60 minutes of its scheduled finish (Motion's rule, adopted as-is).
- [ ] With no room in the horizon, the block appears in the unscheduled rail with reason `no_room` and the horizon length in days, and nothing is silently dropped.
- [ ] A missed daily recurring instance does not create a second instance the same day and does not vanish: it shows `past_due` until done or dismissed.
- [ ] A master edit changes future instances only; a per-instance edit to any field other than status/duration/due date is rejected.
- [ ] Week start Sunday/Monday changes display only, never stored dates or scheduling output.
- [ ] Timezone change prompts for confirmation and never rewrites stored timestamps.
- [ ] Every screen renders with Arabic titles and `dir="rtl"`.

**Where I would deliberately diverge:** Motion refuses to schedule a task that has no deadline or no priority. For study, most review work has no external deadline, only an FSRS due date, so a hard refusal would hide the user's real workload. Our version should treat the FSRS due date as the deadline and the review urgency as the priority, and only refuse when duration is unknown.
