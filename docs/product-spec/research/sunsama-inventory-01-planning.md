> EVIDENCE: Sunsama, official help only. Correction copy that replaces all earlier planning copies, no added credit. Broad closed-source and no-repository claims removed, license unknown where not established.

# Chunk 01 — Sunsama: daily planning, timeboxing, auto-scheduling

Research lane: learning-hub planning/scheduling (peer-requested, relayed by main).
Product: Sunsama (sunsama.com, app.sunsama.com).
Retrieval date for every source below: **2026-11-29** (Africa/Cairo).
Status: documentation research only. No account created, nothing installed, nothing purchased, no product UI opened, no behavior tested.

## License check (done first)

- License observed: `https://www.sunsama.com/terms`, "Intellectual Property Rights" (retrieved 2026-11-29): "the Website and its entire contents, features, and functionality ... are owned by the Company, its licensors, or other providers of such material and are protected by United States and international copyright, trademark, patent, trade secret, and other intellectual property or proprietary rights laws", with only "one copy of a reasonable number of pages of the Website for your own personal, non-commercial use" permitted. Source availability: **not verified** (I did not look for a repository). All research here comes from the public help center and app store listing; nothing was read from any source tree.
- A third-party open clone exists (`github.com/kaijiabo/open-sunsama`), published under a **custom non-commercial license** (not GPL/AGPL, but it forbids commercial use without a paid license). Because our app is MIT and commercial-safe, I treated that clone as **ideas only and did not read its source**. Everything below comes from Sunsama's own help center.
- Consequence: no implementation detail is available beyond what the docs state. Where the docs are silent, this chunk says so instead of filling the gap.

## Sources (with raw line counts, per-file `wc -l` of the fetched page text)

| #   | Page                                                            | URL                                                                               | Lines |
| --- | --------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----- |
| 1   | Daily Planning                                                  | https://help.sunsama.com/docs/usage-guides/daily-planning/                        | 136   |
| 2   | Timeboxing                                                      | https://help.sunsama.com/docs/usage-guides/timeboxing/                            | 84    |
| 3   | Daily Planning: the basics                                      | https://help.sunsama.com/docs/getting-started/basics/daily-planning-the-basics/   | 56    |
| 4   | Calendar Integration                                            | https://help.sunsama.com/docs/integrations/calendar/                              | 234   |
| 5   | Planned and Actual Times                                        | https://help.sunsama.com/docs/usage-guides/tasks/planned-and-actual-times/        | 148   |
| 6   | Auto-scheduling and Rescheduling                                | https://help.sunsama.com/docs/usage-guides/timeboxing/timeboxing-auto-scheduling/ | 82    |
| 7   | (auto-rescheduling URL returned the help home page, no content) | https://help.sunsama.com/docs/usage-guides/timeboxing/auto-rescheduling/          | 37    |
| 8   | Shutdown and highlights                                         | https://help.sunsama.com/docs/usage-guides/daily-highlights/                      | 119   |
| 9   | Recurring Tasks                                                 | https://help.sunsama.com/docs/usage-guides/tasks/recurring-tasks/                 | 127   |
| 10  | Account Settings                                                | https://help.sunsama.com/docs/settings/user-settings/                             | 539   |

Total fetched text: 1682 lines across 10 files (one of which was an empty redirect to the help home page).

---

## 1. Daily planning ("Autoplan")

**What it is.** A planning agent drafts the day: it takes a free-text brief from the user, reads connected tools, creates tasks, orders them by the user's daily theme and standing rules, and fits them around events and working hours. The user then reviews, adjusts, or undoes the whole run.

**Availability and scope.** Beta. On by default for new workspaces. In an existing workspace anyone can enable it under Settings > Beta (toggle "Agentic Daily Planning"). The setting applies to the **whole workspace**, not per user.

**Entry points.** `P` key; "Plan" under Daily rituals in the left nav; "Plan" at the top of a day column on the Board.

**First-run setup (only when enabled from Settings > Beta):** pick which tools the agent may read (GitHub, Jira, Linear, Asana, Gmail, Notion, "and others"), a short self-description of the user's work, and a theme per weekday.

**Run mechanics (stated):**

- Planning "usually takes 2–4 minutes". The user can leave the page; the left-nav Plan item shows "Ready" when done. A run can be cancelled with the X beside the button ("Stop planning").
- If the agent needs the day's end time it asks; **if the user does not answer, it carries on**.
- If the day already has a plan, the user can review it or generate a new one. A date picker at the top switches days.

**Late-day behavior (edge case worth copying).** When planning _today_ within 2 hours of the shutdown time, or after it, the agent asks "You're out of time today" and offers:

- extend today's shutdown to a later time, and from 10 PM on the only option is midnight;
- plan the next workday instead ("Plan tomorrow"); on Friday and Saturday that is Monday.
- If the brief is clearly about tomorrow, it plans tomorrow without asking. If clearly about today, it only offers to extend. **No answer within a couple of minutes → it picks one.**
- If the user says the plan is already done ("don't change anything"), it leaves the day untouched and goes straight to review.

**How it treats the calendar (each rule is a scheduling input):**

- Solo events the user made to reserve their own work time ("Focus block", "Deep work") are **opened up** for tasks; meetings and events named for a specific piece of work stay blocked. The briefing names each block it opened.
- "Use my 2pm admin hour for invoices" puts that work into the block **as subtasks**; the block event itself is unchanged.
- Solo all-day events ("WORK", "Remote (WFH)") do **not** block the day unless they take the user away from work.
- Per-day free/protected slots can be stated in the brief; a rule can make it permanent.
- A time given for a piece of work ("draft the memo at 11") pins that task to that time on the calendar.
- Appointments and meals mentioned ("dentist at 3", "dinner with Sam") become **both** a calendar event and a task. If no time is given for lunch/dinner, the agent picks one and says which in the briefing so it can be moved.

**Daily themes.** One theme per weekday (e.g. "Deep work" on Wednesdays). Used when choosing what goes on the day, **including backlog tasks that fit**. Repeats weekly; editing it changes that weekday from then on.

**Rules.** Free-text standing instructions ("Keep my afternoons for lighter work"), optionally scoped to one tool.

- Create: + New rule, write, Save. **Default: never expires**; an end date can be set.
- Edit: click, change, Save. If the edit overlaps another rule, the UI offers **Merge** to combine them.
- Pause: toggle off. Delete: "…" > Delete.
- Rules can be learned: writing "from now on…" in the brief can be saved as a rule marked "Learned from your braindump". Rules are also "refined over time from your actions and behavior" in Sunsama and connected tools [U: the refinement mechanism is not described].

**Review screen (the part that matters for trust):**

- Left list: everything the agent did, grouped by day. `+` marks a created task, an arrow marks an existing task it moved to another day. Hover a row for details.
- The plan sits beside it in the agent's chosen order.
- **Judgement calls**: decisions the agent was unsure about, usually a task it moved because it did not fit. For each: keep it where the agent put it, move it to today and make room / work overtime, or discard a created task. "Keep the agent's plan for all" accepts them all.
- Per-action **Undo** on hover; **Undo all** reverses the whole run after confirmation and returns to the start; **Re-plan** lets the user edit the brief and run again.
- "New rule saved" appears when a standing rule was picked up from the brief.
- A chat panel (Sunny) shows a briefing: chosen order, anything worth double-checking, requests it did not act on **and why**, and tool items it left off because they were not asked for. The user can chat changes: move a task, change an estimate, undo something.
- Finish: Next → Daily plan screen (share to Slack/Teams) → "Get started".

**Legacy flow** (still exists, step by step by hand): import meetings (manual or automatic), add tasks, pull from integrations or weekly objectives, import from backlog → review the "predicted workload timeline" and defer tasks by dragging to other day columns → timebox → order → confirm and set shutdown time → daily plan screen (edit text, "customize" to auto-generate lists, note obstacles, share, Get Started).

---

## 2. Timeboxing and working sessions

**Core model.** Timeboxing a task creates a calendar event for it called a **working session**. A task may have several working sessions, on the same day or different days. With sessions on several days, the task appears on each of those days and is still one task: deleting it on one day deletes the whole task.

**Creating a session:**

- Drag the task (or an integration item) onto the calendar.
- Hover and press `X`, or right-click > Add to calendar (auto-schedule; see §3).
- Hover a dotted projection block and click "Pin to calendar".
- Undo with `Cmd+Z` / `Ctrl+Z`.

**Duration rule.** The session is as long as the task's **remaining planned time**; if the task has no planned time it uses the account **default duration, 30 minutes unless changed** (settings options: 15/30/45/60).

**Constraints stated:**

- Only the user's own tasks can be timeboxed; tasks created from a calendar event cannot.
- On iPhone/Android there is no drag-to-calendar; the user opens a projected block and taps "Pin to calendar", or opens a session and taps "Unpin from calendar".
- Sessions snap to **5 minutes** when moved or resized.
- While a task has sessions, its planned time **is the total length of those sessions** (resizing a session changes planned time, and vice versa).

**Add more sessions.** Click the colored time in the task's top-left corner; a small calendar pops out; click a day to add a session, drag an existing one, arrows move between days.

**When a timeboxed task moves or completes (edge cases, stated):**

- Moved to a **later** day: sessions that have not happened yet are removed (schedule differs each day); sessions that already happened stay.
- Moved to the **backlog**: upcoming sessions removed.
- Moved to an **earlier** day: sessions after that day are removed. Moving a task to a **past** day marks it complete.
- **Completed early** (setting on by default, "Auto-reschedule when a task is completed ahead of schedule"): the session ends when the task is completed (1 PM–2 PM task completed at 1:30 becomes 1 PM–1:30). Completed **before it starts**, the session is removed. This applies to working sessions only, not imported meetings.

**Removing a session (task stays on the list):** trash icon / "Remove from calendar"; open the session > "Unpin from calendar"; right-click task > "Clear from calendar" (all of that day's sessions); `Cmd+X` / `Ctrl+X` on the task.

**Deletion semantics:** delete a timeboxed task → its sessions disappear. Delete a task created from a meeting → the event stays. Delete the meeting on the calendar → the task created from it is deleted too.

---

## 3. Auto-scheduling: how a time is chosen

Stated rules, in the order the docs give them:

1. **Working hours only**, unless told otherwise. Settings > Schedule holds a start and end time per weekday, or "Unavailable". **Default: 9:00 AM to 5:00 PM every day, including weekends.** Per-channel custom schedules can replace the default hours for tasks in that channel (e.g. evenings for side projects). Start/End lines can be dragged for one day only.
2. **Blocking inputs:** events that block time, and the user's other working sessions. **Not counted:** declined events, events marked free/available, all-day events, and events on a "Non-blocking for tasks" calendar.
3. **Same-day only:** it considers events on the day being scheduled ("make sure the day is in view").
4. **Gap setting:** Settings > Account > Timeboxing leaves **None, 5, 10 or 15 minutes** after each meeting and working session. Default none.
5. **Splitting:** tasks of **1 hour or less are split only if they have to be**; longer tasks are split to fill available gaps, **into at most three blocks**. `Shift`+`X` forces a single block.
6. **Never a past time** when scheduling today.
7. **Recurring task with an "At roughly" time:** scheduled at that time when free, otherwise as close as possible without using a passed time (see §6).

**Overcommitted path.** If no free time exists that day, an "Overcommitted?" dialog offers:

- **Schedule anyway** (outside working hours);
- **Schedule another day**: next day with room, **up to a month ahead**;
- **Defer**: move to tomorrow without scheduling;
- Cancel.

**Projections.** When the day is flexible the user can skip timeboxing and let Sunsama project the task list onto the calendar as dotted blocks; a projection is not an event until pinned.

---

## 4. Auto-rescheduling

Moves **only the user's own working sessions**. Meetings and other calendar events are never moved; past days are left alone. Two triggers:

- **Conflict:** the user drags/moves/resizes a session so it overlaps another. Sunsama moves the other tasks to the next free time, splitting them if needed. **A task that cannot fit is taken off the calendar but stays on the task list.**
- **Finished early:** completing a task before its session ends ends the session then, and back-to-back following sessions move forward. **It stops at the first gap of 30 minutes or more**, treating what follows as a separate block.

Feedback and control:

- A message lists which tasks moved, with Undo.
- Does not run when the user used `X` or Pin to calendar (those already picked free time).
- `Shift` while dropping/moving/resizing skips it once.
- `Cmd+Z` undoes; the user's own change stays and only other tasks' changes revert.
- Two independent toggles (both on by default): "Auto-reschedule tasks when they conflict", "Auto-reschedule when a task is completed ahead of schedule".

---

## 5. Planned time, actual time, parallel work, workload

**Planned time** is the estimate per task; the sum across a day's tasks is the day's workload. Set on create (typing `~` then a time), via the clock icon, or `W`. Sunsama **suggests a planned time based on similar tasks** while typing [U: the similarity signal is not documented].

**Focused vs parallel.**

- Every task defaults to **Focused**: its planned time gets its own projected slot.
- **Parallel** tasks adjacent in the list share projected time instead of stacking; a Focused task between them starts a new block. Each parallel task keeps its own planned time, but the workload counter counts a run of parallel tasks **once, as the longest of them**.
- Toggle in the planned-time popover; parallel tasks show a shuffle icon. Recurring tasks can be marked Parallel in repeat settings.

**Actual time.** Recorded via clock icon, `E`, or the task timer (`Spacebar`). If a task is completed with no actual time and the account setting "Count planned time as actual time" is on, planned counts as actual.

**Timer and parallel overlap math (stated example, worth reusing as a test vector):** starting a timer on a Parallel task does not stop a running Parallel timer; while two timers overlap, time is **split evenly**. Start A at 1:00, B at 1:30, stop A at 2:00 and B at 4:00 → A counts 45 min (30 alone + half of the next 30), B counts 2h15. Starting a timer on a Focused task stops every other timer, and so does switching a running task to Focused.

**Editing tracked time.** "Edit entries" opens a window of entries (date, start, end, duration) plus a day calendar. Changing the start moves the whole entry; changing the end changes length; an entry past midnight shows `+1d`; + Add an entry adds 30 minutes after the last entry; X deletes (works across midnight too). **Cannot track time in the future; cannot edit an entry while its timer is running.** Subtask time is grouped per subtask. Only the user's own time is shown/editable.

**Workload counter** at the top of each day column cycles three views (today): Time Remaining (sum of remaining planned on uncompleted tasks), Work Time Remaining (same, excluding personal channels), Actual vs Planned (two numbers). Future days read "Time Planned" / "Work Time Planned". Totals follow the current filter (a channel filter changes the totals).

**Workload threshold.** Set in hours per day, with an optional per-weekday custom threshold. Counter turns **yellow** as planned time approaches the threshold and **red** when it exceeds it. Only tasks in "work" contexts count; personal contexts are excluded.

---

## 6. Recurring tasks

**Repeat menu:** Daily, Weekdays (Mon–Fri), Weekly, Monthly, Yearly.

- Weekly: choose the days. Weekly series can repeat every 1, 2, 3, 4, 6, 7 or 8 weeks.
- Monthly and yearly: every 1, 2, 3, 4 or 6 months/years.
- Monthly can be "day of month" (the 15th) or "weekday of month" (first Monday).
- **Tasks linked to an integration cannot repeat.**

**"At roughly" start time** is optional. It does two things: tells auto-schedule when to place the task if possible, and orders the task list chronologically.

**Rigid scheduling toggle** (appears once a start time exists; default follows the account setting "Rigid recurring task scheduling by default", on unless turned off):

- **On (fixed):** placed as close to the start time as the day allows, holds its chronological spot, and agentic daily planning plans **around** it rather than moving it. Use for gym 6:30, medication 8 PM.
- **Off (rough):** the time is a suggestion; used for ordering and for auto-scheduling when there is room, otherwise free to move.
- Edge case stated: a rigid task can still be pushed out of position by something already at that time, and **a rigid task that rolls over to the next day is no longer rigid on that day**.

**Series editing:** Stop repeating (keeps current and earlier instances, removes later); Change repeat frequency; Change start time; Delete all incomplete instances and stop repeating (completed instances survive); Extend series (on the last instance); **Update all incomplete instances to match this task** (edits every incomplete instance in the series, not only later ones; also the way to show/hide subtasks across the series).

**Rollover difference (important):** a normal task rolls over daily. A recurring task **rolls over until it collides with the next instance**: a missed daily "Check email" does not produce two instances tomorrow, only tomorrow's. Exception: if the user made **significant edits** (title, notes, subtasks) to the instance, Sunsama preserves it, so two instances can appear. Making an old, rolled-over task recurring produces one copy per day it rolled over (its rollover history), and the extras can be deleted.

**Recurring task vs recurring calendar event (their own comparison):** a recurring task with a rigid time does not appear on the external calendar by default, does not block other people, must be checked off (else it rolls over), can be bumped, and lives on the task list. A recurring calendar event blocks the calendar, always stays put, and simply ends.

---

## 7. Shutdown, and the end of the study day

- Shutdown is opened from the left nav ("Shutdown" under Daily rituals), with `O`, or from today's column. After the shutdown time passes, the nav item shows "Start" until done; a checkmark appears afterwards. **Not available in a phone-sized browser window.**
- Flow: "Today in review" (total time, what was worked on, what was not reached) → publish highlights (AI-drafted, editable) → "Done for the day".
- **Shutdown does not move unfinished tasks**; they roll over as usual.
- Shutdown time = the end of the workday, set per weekday in Settings > Schedule under Default schedule. **Default 5:00 PM.**
- Settings > Rituals: automated daily shutdown reminder (snoozable 30 minutes, dismissible until tomorrow, on by default), end-of-day message (encouragement / none / custom), and a scheduled email draft of highlights on chosen days.
- Highlights: agent picks noteworthy items and writes an AI summary each; hover to remove, star, hide/show/resummarize summary, edit title; drag to reorder or **nest**; "Add a highlight" creates a new task. "Other activities" lists everything tracked that day (tasks, to-dos, items, emails), visible only to the user. Personal reflection: emoji + "Today was…", optional prompts. Publish, then Share (email, copy text, copy link). Destinations: Sunsama always, plus email to someone, Slack, Teams; preview to self. Privacy: teammates can view / anyone with link, and hide time tracking, timeline, weekly objective progress, private tasks.

---

## 8. Settings that change scheduling behavior (collected)

| Setting                                    | Values / default                                                           | Where                |
| ------------------------------------------ | -------------------------------------------------------------------------- | -------------------- |
| Default duration when scheduling           | 15 / 30 / 45 / 60 min, default **30**; a task's planned time wins          | Account > Timeboxing |
| Auto-scheduling gap                        | None / 5 / 10 / 15 min, default **None**                                   | Account > Timeboxing |
| Auto-reschedule on conflict                | on by default                                                              | Account > Timeboxing |
| Auto-reschedule on early completion        | on by default                                                              | Account > Timeboxing |
| Rigid recurring task scheduling by default | on by default                                                              | Account > Timeboxing |
| Default schedule (working hours)           | start/end per weekday or Unavailable; default **9:00–17:00 all 7 days**    | Schedule             |
| Shutdown time                              | per weekday end time; default **17:00**                                    | Schedule             |
| Workload threshold                         | hours/day, optional per-weekday; yellow near, red over; work contexts only | General              |
| Time zone                                  | one zone "across all your devices"                                         | General              |
| Time zone alert                            | notify on zone change; recommended on                                      | General              |
| Start of week                              | Sunday or Monday                                                           | General              |
| Time format                                | device region / 24h / 12h AM-PM (needs refresh)                            | General              |
| Count planned time as actual time          | off unless enabled                                                         | General              |
| Auto-sort tasks                            | positions tasks by priority, scheduled times, manual pins                  | General              |
| Task rollover position                     | top or bottom of next day's list                                           | General              |
| Priority rollover                          | which priority levels persist across days                                  | General              |
| Default view                               | Today / Board / Calendar                                                   | General              |

Calendar-side settings that feed scheduling: per calendar "Enable", "Default calendar when scheduling tasks", "Default calendar when scheduling events", Import channel, Timeboxing channel, "Import events" on/off, **"Non-blocking for tasks"**, and for Outlook "Disable reminders on new events". A single event can override its calendar's blocking setting ("Toggle to block tasks during this event"), and **the event's own setting always wins**. Declined events are never scheduled around, shown or not; an event counts as declined only if the user personally declined it.

---

## 9. Product bilingual / i18n mechanics (Arabic as a target locale)

Observed product behavior only; unknowns are marked [U].

- **UI language.** English only. The App Store listing for the Sunsama iOS app lists `Languages: English`, and no language selector appears in Account Settings. There is no English-source-plus-Arabic-translation layer to observe.
- **Localization workflow.** No string catalog, community translation program, or documented translation pipeline appears in any source I read [U]. I did not look for a repository, so source availability is not verified; the absence of a documented workflow is not evidence that none exists.
- **Translation memory / glossaries.** None documented anywhere I read [U]. The only glossary-like feature is **Rules** (free-text standing instructions for the planning agent), which is not a localization mechanism.
- **Locale fallback.** No locale setting exists, so no fallback chain to observe. The two regional settings are **Time format** (device region / 24h / 12h) and **Start of week** (Sunday or Monday). Sunday start matters for Egyptian users; it is the only regional default exposed.
- **RTL.** No right-to-left layout, mirroring, or bidi text handling is documented. `dir`/RTL behavior in task text and notes is **unknown [U]** and would need a live account to test, which this lane does not do.
- **Arabic search.** Not documented [U]. No search-language or normalization settings exist in the settings page I read.
- **Hijri dates.** Not documented; the only date/time controls are time zone, time format and start of week [U]. No Hijri or Umm al-Qura calendar option appears in Settings.
- **What does exist:** an **AI Summary Language** setting for daily highlights (summaries only, not the UI), and a **Disable spellcheck** toggle for "a language that differs from your OS locale". A public roadmap request for additional languages (2025-12-24) asks for non-English support and calls machine translation poor; it shows no shipped work.
- **Verdict:** Arabic UI **no**; RTL **unknown [U]**; Arabic text inside tasks/notes plausible but untested; Arabic search and Hijri **not documented [U]**.

---

## 10. Gaps (what these docs do not state)

1. No API or data model is published. Field names, IDs, and how a working session is stored are unknown [U].
2. The priority/ordering algorithm behind "the order the planning agent chose" is not described [U].
3. "Rules are also refined over time from your actions" has no described mechanism [U].
4. How the planned-time suggestion ("similar tasks") is computed is not described [U].
5. Time-zone behavior for recurring tasks and working sessions across a zone change is not documented (the roadmap item "Calendar not changing with timezone" exists but is a user complaint, not a spec) [U].
6. Overlap between agentic planning and manual timeboxing (does Autoplan create working sessions or only projections?) is implied but not stated plainly [U].
7. DST behavior is not mentioned anywhere [U].

---

## Proposed place in our app (design only, nothing built)

Our app today (per its README, read 2026-11-29): local-first SQLite (`data/learning-hub.db`, 94 tables, 29 migrations), web app plus Windows/Android shells, CLI, headless REST server, MCP server with 128 tools, FSRS-6 scheduling for review. I did **not** inspect the schema, so every table and field below is a proposal, not a description of what exists.

**Screens**

1. `Plan` (new top-level view, sibling of Dashboard): a day column with a workload header (planned vs remaining), a task list ordered by the user's chosen sequence, and a timeline lane showing study blocks. This is where a "study day" is assembled.
2. `Plan > Review` (the trust surface): a list of what the planner did (`+` created, `→` moved), judgement calls needing a decision, per-row Undo and Undo all. This is the part that makes an agentic plan acceptable, and it is cheap to build: it only needs the action log.
3. `Plan > Day end` (shutdown): what was studied, minutes planned vs actual, what was not reached, and one line of reflection. Does not move tasks; they roll to the next day.
4. `Settings > Plan`: working hours per weekday, default block length, gap, auto-reschedule toggles, daily capacity, week start.

**Data model (proposed, new tables; names chosen to match the app's snake_case style)**

- `plan_day(id, date, start_min, end_min, capacity_min, theme_id, created_by, created_at)` — one row per planned day; `theme_id` nullable.
- `plan_block(id, plan_day_id, task_id, start_ts, end_ts, source, status)` — a working session. `source` in (`pinned`, `auto`, `agent`, `imported`); `status` in (`planned`, `done`, `dropped`). Multiple rows per task per day allowed; a `task_id` with blocks on several days is still one task.
- `task_plan(task_id, planned_min, parallel, priority, planned_source)` — planning fields kept off the review table so FSRS scheduling stays untouched.
- `plan_action(id, run_id, kind, task_id, from_date, to_date, payload_json, undone_at)` — the action log that powers Review, Undo, and Undo all.
- `plan_rule(id, scope, text, source, starts_on, ends_on, paused)` — `scope` in (`all`, `tool:<name>`), `source` in (`user`, `learned`).
- `recur_rule(id, task_id, freq, interval, byweekday, bymonthday, bysetpos, at_roughly, rigid)` — `freq` in (`daily`,`weekly`,`monthly`,`yearly`); weekly `interval` limited to 1,2,3,4,6,7,8; monthly/yearly to 1,2,3,4,6 to mirror the product's own limits.
- `time_entry(id, task_id, started_at, ended_at, source)` — actual time; entries may cross midnight; no future entries.

**API**

- REST: `POST /plan/day` (create/plan a day from a brief), `GET /plan/day?date=`, `POST /plan/block` (pin/timebox), `PATCH /plan/block/:id` (move/resize, snap 5 min), `DELETE /plan/block/:id`, `POST /plan/undo` (by run or by action), `GET /plan/review?run_id=`.
- MCP tools to mirror: `plan_day`, `timebox_task`, `move_block`, `clear_day_blocks`, `get_workload`, `log_time`.
- Every mutation returns the new block list plus the action-log rows it wrote, so an agent client can show the same review UI.

**Acceptance criteria (unexecuted; none of this has been run)**

- [ ] A task with `planned_min = 45` timeboxed at 10:00 produces a block 10:00–10:45; a task with no planned time uses the account default (30).
- [ ] Resizing a block to 30 minutes sets `task_plan.planned_min = 30` for that task (planned time follows the block).
- [ ] Moving a task to a later day drops future blocks only; blocks with `status='done'` survive.
- [ ] Completing a task early ends its block at completion time; completing before the block starts removes the block.
- [ ] Auto-schedule never places a block in the past on today, respects working hours, skips events marked free, all-day events, and non-blocking calendars, and applies the gap setting between items.
- [ ] A task over 60 minutes may be split into at most 3 blocks; a task of 60 minutes or less is split only when no single gap fits.
- [ ] With no free time, the caller gets the four options (schedule anyway / another day up to 30 days ahead / defer / cancel) and nothing is written until one is chosen.
- [ ] Moving a block into another block shifts the others and drops any task that cannot fit off the calendar while keeping it on the list; a single Undo restores the pre-move state.
- [ ] Auto-reschedule stops at the first gap of 30 minutes or more.
- [ ] Two overlapping parallel timers split time evenly (test vector: A 13:00–14:00, B 13:30–16:00 → A 45 min, B 135 min).
- [ ] Daily capacity: counter turns yellow at ≥90% and red above 100% of `capacity_min` (threshold percentages are a proposal, not sourced).
- [ ] A rigid recurring block keeps its time through a re-plan; after rollover to the next day it is treated as non-rigid.
- [ ] A missed daily recurring task does not duplicate the next day, unless the missed instance was edited.
- [ ] Review screen lists created and moved items with working per-row Undo and Undo all.
- [ ] Every screen renders correctly with Arabic task titles and a `dir="rtl"` document; no string is hardcoded LTR [this is our own requirement, not something Sunsama documents].

**What I would not copy:** the two-minute agent timeouts that silently pick a plan, and "plans the whole workspace" beta scoping. Both trade user trust for flow, and our app is single-user local-first, so neither is needed.
