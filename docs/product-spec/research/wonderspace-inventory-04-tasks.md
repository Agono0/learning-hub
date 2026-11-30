# Wonderspace — Chunk 04: Tasks and Todo

> Assembly label: the evidence for WonderSpace tasks is thin. Most task semantics below are proposed Learning HUB design, not observed WonderSpace capability. Speculative and repeated structure is not counted as unique feature credit, and the spec entries for tasks are written in `../04-pages-workspace/03-tasks-and-planner-links.md` (TSK IDs), not copied from here.

Docs-only research for the Learning Hub feature spec. Area: the Todo panel — task capture,
subtasks, links, counters, deadlines, and the plan boundary around task count.

Assembly notes for this chunk:

- Covers area D (Tasks and Todo). Section ids are D-01 … D-11.
- This is the thinnest-evidenced area of the product. The Todo panel is account-gated and the
  vendor has published only a handful of specific statements about it. The chunk says so up
  front and does not invent detail to fill space. Where a design is proposed, it is labelled.
- Cross-references, not restatements: chunk 01 §3.5 covers `+ Add Goal` and `Today's Focus` in
  the timer rail; chunk 01 §3.2 notes that session objects carry subtasks, links, counters and a
  deadline, and defers the task model to this chunk. This chunk owns the task model.
- No repository, branch, PR or implementation-status claim. Acceptance checks are proposed tests.

## Evidence conventions

| Tag                | Meaning                                                        |
| ------------------ | -------------------------------------------------------------- |
| `[OBS 2026-11-29]` | Observed live, logged-out Chrome, 29 Nov 2026.                 |
| `[DOC <date>]`     | Vendor-published, dated.                                       |
| `[3P <date>]`      | Third-party publication, attributed, used only to corroborate. |
| `[INF]`            | Inferred design idea or data-model hint. Proposal only.        |
| `[UNK]`            | Unknown or inaccessible; reason given.                         |

## The evidence ceiling, stated plainly

`[OBS 2026-11-29]` — Clicking the `Todo` dock item opens the sign-up dialog and raises the toast
`Create an account to add Todos`. The dialog's benefit list includes `Todo Lists`. No todo
markup is present in the page DOM while signed out (a scan for classes matching `todo` or `task`
returned nothing), so the panel is not merely hidden — it is not rendered.

The entire documented surface of this feature therefore consists of:

1. Four specific capability statements in one vendor post `[DOC 2025-06-05]`.
2. Two smaller mentions `[DOC 2024-10-09]`, `[DOC 2024-12-18]`.
3. One plan line: `Limited Todos` (Free) versus `Unlimited Todos` (Pro and above) `[DOC pricing, current]`.
4. One gate string and one dialog bullet `[OBS 2026-11-29]`.
5. One third-party corroboration of the account requirement `[3P 2023-05-18]`.

Everything else below is a proposal, marked as such. A reader should treat this chunk as a
brief for a design decision, not as a description of a mature product.

---

# D-01. What is documented

## D-01.1 The four capability statements

`[DOC 2025-06-05]`, verbatim, listed at the end of the post after a section on personalised
greetings (the bullets have no heading of their own, which is why they read as an appendix):

1. "You can now add subtasks by clicking into the main task after creation"
2. "Add links to quickly access important documents/videos"
3. "Add Counters to track your progress for questions/pages/cups of water drank for the day"
4. "You can now add a timeslot for your task deadline as well for a more accurate countdown"

Four claims, and each one is unusually specific about a study workflow:

- **Subtasks are created from inside a task, after it exists.** Not a separate "new subtask"
  button in the list. The interaction is: create the task, then click into it, then add children.
- **Links are attached to a task**, with the stated purpose of reaching "important
  documents/videos" quickly. The example matters: the product expects a study task to point at
  a lecture or a reading.
- **Counters are progress counters**, and the vendor's examples are the tell — "questions,
  pages, cups of water drank for the day". A counter is not a percentage; it is _n of m_ on a
  unit the person chooses.
- **A deadline has a date and a timeslot**, and the reason given is "a more accurate countdown".

**Acceptance checks (proposed tests)**

- [ ] A task can be created with a title alone, and every other field is optional.
- [ ] Subtasks are created from within a task's detail view, and a subtask can be completed independently of its parent.
- [ ] A task can carry zero or more links, each with a title and a URL, and links open without losing the workspace.
- [ ] A task can carry zero or more counters, each with a label, a current value and a target.
- [ ] A deadline stores date, time and timezone, and the countdown reflects all three.
- [ ] A task with a date-only deadline behaves predictably (proposed: counts down to end of day in the person's timezone).

**Data-model hint (proposal)** `[INF]`

```
Task        { id, userId, title, notes?, status:'open'|'done'|'archived', parentId?,
              createdAt, completedAt?, deadline?:{ date, time?, timezone }, order }
TaskLink    { taskId, title, url, addedAt }
Counter     { taskId, label, unit?, current, target?, step? }
```

Two decisions this model forces, both worth stating explicitly in the spec:

- `parentId` on the same table rather than a separate subtask table, because subtasks in the
  vendor's description are ordinary tasks created from inside another.
- A counter is not a percentage. Storing `current` and `target` separately keeps the vendor's
  examples ("pages", "cups of water") representable, which a percent field cannot do.

## D-01.2 Deadlines and the countdown

`[DOC 2024-10-09]` — "We've got a free minimalist todo on WonderSpace that also comes with a
deadline countdown." Written in a study-tips post aimed at exam preparation, so the countdown
is positioned as an exam-deadline device, and it was free at that time.

`[DOC 2025-06-05]` — the countdown becomes more precise when a timeslot is added.

**Testable detail**

- A countdown is a first-class display on a task, not a field buried in detail.
- Precision changes with the data available: date-only versus date-and-time.

**Acceptance checks (proposed tests)**

- [ ] A task with a deadline shows a live countdown in the list, updating at a granularity that matches its precision.
- [ ] The countdown is computed from the deadline and the current time on each render, not from a stored string.
- [ ] Overdue tasks are visually distinct and remain visible rather than dropping out of the list.
- [ ] A countdown reads correctly across a timezone change (proposed: deadlines are stored with the timezone they were set in, and displayed in local time with the original zone shown when they differ).
- [ ] A deadline can be cleared without deleting the task.

## D-01.3 The plan boundary

`[DOC pricing, current]` — Free: `Limited Todos`. Pro: `Unlimited Todos`. Unlimited: inherits
Pro. The upsell dialog repeats `Unlimited Todos` with the line "Create as many todo lists and
items as you need" `[OBS 2026-11-29]`.

That sentence is the only place the product hints at structure: "todo **lists** and **items**".
Two levels, lists containing items, and the plan limits both.

**Testable detail**

- The gate copy distinguishes lists from items, so the model has at least two levels above subtasks.
- The free limit is unspecified in public copy: "Limited" with no number `[UNK]`.

**Acceptance checks (proposed tests)**

- [ ] The free limit is stated in the product at the point it is reached, with the exact number.
- [ ] Reaching the limit does not destroy existing tasks or prevent completing them.
- [ ] The limit is enforced server-side.
- [ ] Downgrading from a paid tier leaves existing tasks readable and completable, and blocks only creation beyond the free ceiling.

**Data-model hint (proposal)** `[INF]` — `TaskList { id, userId, title, order, createdAt }` and
`Task.listId`. Three levels total: list > task > subtask. If the spec wants only two, say so and
drop `TaskList`.

## D-01.4 Mobile

`[DOC 2024-12-18]` — "we've optimized our Todo UI for Mobile, ensuring seamless task management
on the go", with a screenshot captioned "New look for todo mobile version".

**Acceptance checks (proposed tests)**

- [ ] The task list is usable one-handed at 360px width: create, complete, open detail, add subtask.
- [ ] The detail view does not become a full-screen route that loses the list's scroll position.
- [ ] Counters and links are reachable without horizontal scrolling.
- [ ] The deadline picker is a native-feeling control on touch, with date and optional time in one flow.

## D-01.5 The account gate

`[OBS 2026-11-29]` — `Create an account to add Todos`, plus a dialog bullet `Todo Lists`.
`[3P 2023-05-18]` — an independent review of aesthetic study sites says of Wonderspace: "set up
a to-do list (you need an account for this)". The gate has been in place for years, so it is a
product decision, not an oversight.

**What this means for a Learning Hub** `[INF]` — tasks are the one place where Wonderspace
refuses to demonstrate value before signup. Every other core surface (timer, themes, ambience,
music) is usable logged out. A learning product should decide deliberately whether task capture
is a hook or a locked feature, because a task list is the highest-intent signal a learner emits.

**Acceptance checks (proposed tests)**

- [ ] The decision "tasks require an account" is recorded with its rationale, not inherited by accident.
- [ ] If tasks stay gated, the gate is reached _after_ the person has typed a first task, so the intent is captured rather than pre-empted.
- [ ] If tasks are ungated, anonymous tasks migrate into the account on signup without duplication.

---

# D-02. What the panel probably is, and what a spec should decide

`[INF]` Everything in this section is a design proposal, not an observation.

The evidence supports a narrow, study-shaped task model: a list of tasks, each with a deadline
and countdown, each able to hold subtasks, links and counters. That is closer to a study
planner than to a project manager. There are no observed signals for assignees, priorities,
labels, dependencies, recurring tasks, kanban boards, or cross-list views — and the vendor's own
feature copy never mentions them.

A spec should therefore answer these questions explicitly rather than leave them to
implementation drift:

1. **Is a task a container or a row?** The vendor's model is a container: it holds subtasks,
   links and counters. A row with a title and a checkbox cannot express the documented feature set.
2. **What does completion mean with children?** If a parent has three subtasks and two are done,
   is the parent "in progress"? The vendor does not say `[UNK]`. Proposed: parent completion is
   explicit, and a parent with all children done shows as ready-to-complete rather than
   auto-completing.
3. **Does a task own time, or reference a session?** Chunk 01 documents sessions with an
   estimate and actual minutes and an optional task name. A task that owns its own time and a
   session that references a task are different models. Proposed: session references task, and
   the task's "time spent" is a derived sum.
4. **Where does the counter live?** On the task (as documented) or on the session? Proposed: on
   the task, because the vendor's examples (pages read, cups of water) outlive any one session.
5. **What is a "list"?** If lists exist, they need a purpose: subjects? days? courses? Proposed:
   subjects or courses, because that is what a learner's work actually partitions by.

**Acceptance checks (proposed tests)**

- [ ] The spec states whether tasks can exist without a list, and the UI is consistent with that answer.
- [ ] Parent completion with incomplete children is defined and tested.
- [ ] Task-level time is derived from sessions, and the two numbers can never disagree.
- [ ] A counter's value survives the task being completed and reopened.
- [ ] Every field beyond title is optional, and a task with only a title is a valid, completable task.

---

# D-03. The interaction model a spec should hold to

`[INF]` Proposed, derived from the vendor's "click into the main task after creation" phrasing
and from the general shape of the product's other panels.

**Capture**

- One input at the top of the list. Type, press Enter, task exists, input clears and stays focused.
- Deadline and list are settable at capture without leaving the keyboard, or afterwards in detail.
- Capture never opens a modal.

**Detail**

- Opening a task is an in-place expansion or a side panel, not a page navigation, so the list
  keeps its position.
- Subtasks are added from the bottom of the child list inside detail.
- Links and counters are added from within detail, each with an explicit empty state.

**Completion**

- Completing a task is a single action from the list, reversible without a confirmation dialog.
- Completed tasks move to a done section that is collapsible and preserved.

**Ordering**

- Manual order within a list, persisted.
- An optional sort by deadline that does not destroy the manual order.

**Acceptance checks (proposed tests)**

- [ ] Adding five tasks in a row takes five Enter presses and no mouse.
- [ ] Opening and closing a task preserves list scroll position and focus.
- [ ] Completing a task is undoable for at least one session.
- [ ] Manual order survives a reload and is not silently replaced by deadline order.
- [ ] Deleting a task with children asks once and states how many children will go.

---

# D-04. Counters in detail

`[INF]` Proposed design, because counters are the most distinctive documented idea and the
least specified.

A counter is a labelled quantity with a current value, an optional target, and an optional step.
Its job is to answer "how far through am I" for work that is not time-shaped: questions solved,
pages read, cups of water.

**Testable detail**

- Increment and decrement are one click each, with the step configurable.
- The value is editable directly for corrections.
- A target, when set, renders progress without replacing the raw number.
- Several counters can exist on one task.

**Acceptance checks (proposed tests)**

- [ ] A counter with no target shows only its value; it does not invent a percentage.
- [ ] A counter with a target shows both `current / target` and a progress indicator.
- [ ] Incrementing past the target is allowed and shown as over-target, not clamped silently.
- [ ] Counter values are preserved when the task is completed and reopened.
- [ ] Counter history is not required, but the last-updated time is.
- [ ] A counter's unit is free text and is displayed next to the number.

**Data-model hint (proposal)** `[INF]` — extend the D-01.1 `Counter` with
`{ lastUpdatedAt, step }`; if history is ever wanted, add `CounterEvent { counterId, delta, at }`
rather than mutating a stored log.

---

# D-05. Links in detail

`[INF]` Proposed design.

**Acceptance checks (proposed tests)**

- [ ] A link stores a URL and a display title; the title defaults to the URL's host when left blank.
- [ ] Links open in a new context so the workspace and any running timer survive.
- [ ] A pasted URL is not truncated and is shown in full on hover or in detail.
- [ ] Invalid URLs are rejected at entry with a message, not stored and broken later.
- [ ] Links render as a compact list, not a row of unlabelled icons.
- [ ] Removing a link is one action with undo.

---

# D-06. Deadlines and the countdown, in detail

`[INF]` Proposed design, grounded in the two dated statements (D-01.2).

**Acceptance checks (proposed tests)**

- [ ] Deadline entry accepts date alone, and date plus time.
- [ ] The countdown's unit adapts: days when far out, hours and minutes when near, "overdue by" when past.
- [ ] The countdown updates without a page reload and without a per-second timer for far-future deadlines (proposed: minute granularity above an hour, second granularity below).
- [ ] The deadline is stored in UTC with the originating timezone, and displayed in local time.
- [ ] Changing the device timezone changes the display, not the stored instant.
- [ ] A task can be sorted by deadline and the sort is stable for equal deadlines.

---

# D-07. Relationship to focus sessions

`[OBS 2026-11-29]`, cross-referencing chunk 01 — the timer surface already displays a task or
session name in its running card and its break overlay (`undefined - Break Time!` when absent),
and the session list shows `Focus: 0 Mins | Est: 5 Mins`.

`[INF]` The natural product link is: pick a task, start a focus session against it, and have the
session's time accrue to that task. The vendor's model appears to blur the two — a "focus
session" carries the task-like fields (estimate, tags, deadline, subtasks). A spec should
separate them cleanly:

- **Task** = what is to be done. Durable. Has deadline, children, links, counters.
- **Session** = a period of work. Ephemeral. Has start, end, duration, and an optional task reference.

**Acceptance checks (proposed tests)**

- [ ] Starting a session from a task pre-fills the session's task reference and shows the task title in the running card.
- [ ] Session time sums into the task's time-spent without double counting.
- [ ] Completing a task with an open session prompts to end the session first.
- [ ] A session with no task is valid and does not create an orphan task.
- [ ] Deleting a task does not delete its sessions; they become untasked and remain in stats.

**Data-model hint (proposal)** `[INF]` — `FocusSession.taskId?` nullable, `on delete set null`.
Never cascade a task deletion into recorded time; time already spent is a fact.

---

# D-08. Data model (proposal, area D)

```
TaskList   { id, userId, title, order, createdAt }
Task       { id, userId, listId?, parentId?, title, notes?, status, createdAt, completedAt?,
             archivedAt?, order, deadline?:{ atUtc, tz, hasTime } }
TaskLink   { id, taskId, title, url, addedAt }
Counter    { id, taskId, label, unit?, current, target?, step, lastUpdatedAt }
SessionRef { sessionId, taskId? }        // nullable reference, set null on task delete
```

Invariants:

- Subtasks share the task table with `parentId` (D-01.1).
- A counter never stores a percentage (D-01.1, D-04).
- Deleting a task nulls session references rather than deleting sessions (D-07).
- The free-tier ceiling is enforced at creation only; existing rows stay readable (D-01.3).
- Deadlines store an instant plus the originating timezone (D-06).

---

# D-09. Consolidated proposed test matrix (area D)

**Capture and structure**

- [ ] Keyboard-only capture of five tasks.
- [ ] Task with title only is valid.
- [ ] List and task and subtask are three distinct levels, and the UI never conflates them.
- [ ] Reaching the free ceiling explains the limit and blocks only new creation.

**Detail**

- [ ] Subtasks created inside a task, completed independently.
- [ ] Links added, titled, opened without losing the timer, removed with undo.
- [ ] Counters incremented, corrected, targeted, and preserved across completion.

**Deadlines**

- [ ] Date-only and date-plus-time both work and both count down.
- [ ] Overdue tasks remain visible and clearly overdue.
- [ ] Timezone change alters display only.

**Sessions**

- [ ] Session started from a task shows the task name in the running card.
- [ ] Time accrues once, not twice.
- [ ] Deleting a task leaves its sessions intact and untasked.

**Mobile**

- [ ] 360px width: create, complete, open, add subtask, all one-handed.

**Gate**

- [ ] Anonymous intent is either captured before the gate or the gate states why it comes first.

---

# D-10. Unknowns (this chunk)

| Item                                            | Why unknown                                                                                     | What would settle it                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Panel layout, list vs board, grouping           | Not rendered while signed out; no todo classes in the DOM                                       | A signed-in session                      |
| Exact free-tier task limit                      | Public copy says only "Limited Todos"                                                           | A signed-in free session, or vendor docs |
| Whether lists exist as a real level             | Only implied by the phrase "todo lists and items"                                               | Signed-in observation                    |
| Whether tags exist on tasks                     | `[DOC 2025-01-27]` mentions "tag-based session insights" in stats, which implies tags somewhere | Signed-in observation                    |
| Whether tasks can recur                         | No evidence either way                                                                          | Signed-in observation                    |
| What happens to tasks when a session completes  | No evidence                                                                                     | Signed-in observation                    |
| Whether counters support history                | No evidence                                                                                     | Signed-in observation                    |
| Mobile-specific behaviours beyond the UI rework | Only the changelog sentence                                                                     | A phone-width observation                |

This area needs one signed-in observation to become a real specification. Until then it is a
brief, and the peer should treat the proposals in D-02 to D-07 as decisions to make rather than
descriptions to copy.

---

# D-11. Source ledger

Observed live, 29 Nov 2026, logged-out Chrome at 1280x720:

- https://www.wonderspace.app/track — `Todo` dock item, `Create an account to add Todos` toast, sign-up dialog with `Todo Lists` bullet, absence of todo markup in the DOM
- https://www.wonderspace.app/pricing — `Limited Todos` / `Unlimited Todos`, `Unlimited Journal Entries`
- https://www.wonderspace.app/todo — returns `WonderSpace - Invalid Link`
- https://www.wonderspace.app/tasks — returns `WonderSpace - Invalid Link`

Vendor-dated posts used in this chunk:

- https://wonderspace.beehiiv.com/p/no-tricks-just-treats-study-smarter-with-these-learning-hacks — 9 Oct 2024 — free minimalist todo with a deadline countdown
- https://wonderspace.beehiiv.com/p/new-todo-ui-for-mobile-christmas-backgrounds-v3-0-3 — 18 Dec 2024 — Todo UI optimised for mobile
- https://wonderspace.beehiiv.com/p/will-you-conquer-the-inaugural-wonderspace-focus-tournament — 5 Jun 2025 — subtasks from inside a task, links, counters, deadline timeslot

Third-party corroboration:

- https://learningwithangie.com/aesthetic-study-websites/ — 18 May 2023 — "set up a to-do list (you need an account for this)"

End of chunk 04.
