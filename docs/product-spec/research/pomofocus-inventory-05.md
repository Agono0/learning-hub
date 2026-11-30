> EVIDENCE: Pomofocus, replacement for pomofocus-inventory-05.md. Limits unknown.

# Chunk 05 — Pomodoro apps: Pomofocus + the official Pomodoro Technique (focus tools lane)

- Lane: forms/quizzes and focus tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check: Pomofocus is a proprietary web app. Terms URL: https://pomofocus.io/terms (retrieved 2026-11-29 01:32 EET, page dated 2023-09-08). Quoted line: "You may use Pomofocus for personal, non-commercial purposes. You may not reverse-engineer, decompile, or disassemble any part of the website."
- Trademark note (observed evidence only): the official site https://www.pomodorotechnique.com/ (retrieved 2026-11-29 01:32 EET) styles the method as "The Pomodoro® Technique" with a registered-mark symbol on its homepage heading. [U] The page does not state the trademark registration scope, owner entity beyond Francesco Cirillo, or any restriction on descriptive use of the word; any legal conclusion is out of scope of this research. Research used official public pages only. No source code read.
- Overlap caution: nothing here is claimed new or distinct for learning-hub; the peer holds earlier chunks we cannot check. Comparisons marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://pomofocus.io/ (product homepage with feature list)
2. https://www.pomodorotechnique.com/ (official method site)
3. https://pomofocus.io/terms (Pomofocus Terms and Conditions)
4. https://www.pomofocus.app/faq (FAQ shell; questions listed, answers not rendered in fetch)

## Feature 1: The Pomodoro Technique core loop (official method)

Behavior (as documented):

- The technique uses a timer to break work into intervals, traditionally 25 minutes, separated by short breaks. Each interval is a "pomodoro" (Italian for tomato, after the kitchen timer Cirillo used).
- The official method is framed as a complete system, "more than 25 minutes": Plan (Activity Inventory and To Do Today Sheet to choose work and estimate effort realistically), Focus (one activity at a time, handle interruptions, regular breaks), Reflect (record effort, compare estimates with reality, make small improvements).
- Stance: "Be gentle with yourself" — the goal is a healthier relationship with time, not forcing more output.
- Created by Francesco Cirillo in the 1980s as a university student.

Parameters / limits / data fields:

- Documented artifacts: timer, Activity Inventory, To Do Today Sheet, effort estimates, records of actual effort.
- [U] Exact short/long break lengths and the long-break cadence are not stated on the fetched official page (the classic 5-minute short break appears via Pomofocus quoting Wikipedia).

## Feature 2: Pomofocus usage flow

Behavior (as documented):

1. Add tasks to work on today.
2. Set estimated pomodoros per task (1 = 25 minutes of work).
3. Select a task to work on.
4. Start the timer and focus for 25 minutes.
5. Take a 5-minute break when the alarm rings.
6. Iterate until tasks are finished.

Parameters / limits / data fields:

- Task entity carries an estimated-pomodoros count; the timer tracks actual pomodoros against it.
- Customizable: timer intervals, themes [U: extent], alarm sounds.
- Platform: browser (desktop and mobile), plus downloadable desktop apps (Mac .dmg, Windows .zip, Linux .zip); Windows installer is unsigned (browser warning expected per the site).

## Feature 3: Pomofocus free vs premium

Free (basic features): customizable pomodoro timer, tasks with estimates, focus/break cycle, alarm sounds, themes.
Premium: Projects (track time per project), Yearly Reports, Download Reports (CSV export of focus history), No template limit (free tier caps templates at 3), Todoist integration, Webhook integration (Zapier, IFTTT), No ads.
[U] Premium price not stated on the fetched pages.

## Feature 4: What the official site adds beyond the timer

- Planning artifacts are first-class: Activity Inventory (backlog of candidate activities) and To Do Today Sheet (daily selection with estimates).
- Interruption handling is an explicit part of the method (documented as "handle interruptions" under Focus; mechanics not detailed on the fetched page [U]).
- Reflection loop: record effort, compare estimates vs actuals, improve process — i.e., estimation calibration is a learning mechanic.
- Commercial framing: free essential resources, paid structured online learning, optional personal guidance; cohort-based courses ("Next Pomodoro Online Cohort - January 2027, 12 places").

## Arabic / RTL / i18n behavior (observed evidence only)

- [U] No Arabic/RTL localization documented for Pomofocus or the official technique site on fetched pages.
- [U] Hijri support: not applicable/documented.

## Proposed place in our app (design only, not implemented)

- Screen: focus timer with task list; per-task estimated pomodoros; select task, run 25-minute focus, 5-minute break, repeat.
- Mechanic: estimate-vs-actual tracking per task (pomodoros estimated vs used) feeding reflection — a natural fit for a learning app's review loop (candidate mechanic, unverified against peer files).
- Mechanic: Activity Inventory (backlog) + To-Do-Today sheet as planning artifacts separate from the timer itself.
- Mechanic: interruption handling rule (record interruptions; one activity at a time).
- Mechanic: session history export (CSV) and per-project time tracking as premium-tier candidates.
- Naming: the official site uses "Pomodoro®"; whether our UI can use the word descriptively is a legal question [U] — flag for review rather than assuming either way.
- Note: Pomofocus-style timer has no app blocking; pairs with Forest-style commitment mechanics (chunk 03) if we want enforcement.

## Acceptance criteria (unexecuted — design verification only)

- [ ] User can create tasks with estimated pomodoros and track actual pomodoros against estimates.
- [ ] Timer supports 25-minute focus and 5-minute break defaults, both customizable.
- [ ] A today-sheet view shows the day's selected tasks with estimates.
- [ ] Interruptions during a focus interval can be recorded.
- [ ] Session history is exportable (CSV) and viewable per project/tag.

## Gaps / unverified

- [U] Pomofocus: exact break-length defaults beyond 25/5, template limits beyond "more than 3", premium pricing, account/sync behavior (FAQ page lists these questions but answers did not render).
- [U] Official method: detailed interruption-handling rules and long-break cadence (book/method pages 404'd).
