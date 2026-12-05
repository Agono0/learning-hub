# Wonderspace — Chunk 01: Focus Engine & Session Lifecycle

Docs-only research for the Learning Hub feature spec. Area: the timer/session core of
https://www.wonderspace.app/ — Pomodoro, Track (stopwatch), the "Unified Focus" container,
focus mode, picture-in-picture, and the utility bar that surrounds them.

Assembly notes for this chunk:

- Covers area A (Focus engine). Later chunks cover Themes/Ambience (B), Audio & Music (C),
  Tasks/Todo (D), Stats & Journal (E), Accounts/Plans/Sharing/Community (F).
- No overlap with B/C/D/E/F except where a control physically sits inside the timer surface
  (e.g. the ambience tip in focus-mode onboarding). Those are flagged inline as "see chunk B/C".
- No repository, branch, PR or implementation-status claim is made anywhere in this document.
  Every capability below is described as product behavior observed or documented publicly, or
  explicitly labelled as an inference or an unknown.

## Evidence conventions

| Tag                | Meaning                                                                                                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `[OBS 2026-11-29]` | Observed live in a logged-out Chrome session at 1280x720 on 29 Nov 2026, /track route. Verbatim UI strings are quoted. |
| `[DOC <date>]`     | Claim published by the vendor on a dated page (blog post or pricing page). Date is the page's own date.                |
| `[INF]`            | Inferred design idea or data-model hint. Proposal only. Not verified.                                                  |
| `[UNK]`            | Unknown or inaccessible to this research. Reason stated.                                                               |

Verification state of this whole chunk: **signed-out surface only.** Every settings panel behind
an account (Pomodoro settings, Track settings, Stats, Journal, Todo) returned
`Create an account to access settings` / `... our Stats feature` / `... our Journal feature` /
`Create an account to add Todos` `[OBS 2026-11-29]`. Behavior behind login is therefore
documented from vendor posts and marked `[DOC]`, never asserted as runtime-verified.

A note on scope for the reader: acceptance checks below are **proposed tests** for a spec.
They are written as things a build should be able to demonstrate. None of them has been run
against Wonderspace, and none of them asserts what Wonderspace's code does.

---

# 1. Product frame: the dock and the panel model

## 1.1 One workspace, one dock, eight panels

**Behavior/UX** `[OBS 2026-11-29]` — The workspace is a single page with a fixed clock, a
horizontal utility bar top-right, a left rail, and a bottom dock of eight icon+label buttons:
`Theme`, `Ambience`, `Music`, `Pomo`, `Focus`, `Todo`, `Stats`, `Journal`. Exactly one dock
panel is open at a time and it opens as a floating panel above the background rather than as a
route change; the URL stays `/track` `[OBS 2026-11-29]`. Each panel has an explicit close
control with a panel-specific accessible name: `Close Pomodoro menu`, `Close music menu`,
`Close` `[OBS 2026-11-29]`.

The dock is the product's whole information architecture. There is no nav sidebar of pages,
no tab bar of documents, no tree. A feature is a panel; a panel is a peer of every other panel.

**Testable detail** `[OBS 2026-11-29]`

- Dock order is fixed left-to-right: Theme, Ambience, Music, Pomo, Focus, Todo, Stats, Journal.
- Opening a panel does not navigate; `window.location.pathname` stays `/track`.
- Opening panel N closes panel N-1 (mutual exclusion), with no stacking.
- The dock remains visible and clickable while a panel is open (a screenshot shows the Theme
  panel open with the dock still legible beneath it).
- Panel titles are not in the panel header text; the accessible names of the close buttons are
  the only per-panel string in the accessibility tree.

**Acceptance checks (proposed tests)**

- [ ] Opening each of the eight dock items shows exactly one panel and hides the previously open one.
- [ ] The page URL does not change when switching panels.
- [ ] Each panel can be dismissed by its own close control, and dismissing returns the workspace to the no-panel state.
- [ ] With a panel open, the dock is still hit-testable (a click on another dock item switches panels rather than being swallowed by the open panel).
- [ ] Panel open/close does not reset a running timer (see F-01.4).

**Data-model hint (proposal)** `[INF]` — `WorkspacePanel { id, order, label, iconName, requiresAuth, requiresPlan }`
with a single-valued `activePanelId` on the workspace session state. `requiresAuth` is
load-bearing: three of the eight panels are gated (see 1.2).

## 1.2 Capability gating is per panel, and it is loud

**Behavior/UX** `[OBS 2026-11-29]` — Clicking a gated panel does not open the panel. It opens
the sign-up dialog (`Join for Free & Unlock` with bullets `Advance Focus Tracking`,
`Todo Lists`, `Custom Backgrounds`, `Personalised Stats & Analytics`, `and many more...`) and
raises a one-line toast that names the panel the person actually tried to reach:
`Create an account to add Todos`, `Create an account to access our Stats feature`,
`Create an account to access our Journal feature`, `Create an account to access settings`
`[OBS 2026-11-29]`. The sign-up form itself is username, email, password, confirm password,
with a Terms/Privacy consent line and a `Login` escape hatch `[OBS 2026-11-29]`.

Three of the four gated entry points observed are _content_ surfaces (Todo, Stats, Journal);
one is _configuration_ (settings). The timer itself is not gated: a logged-out visitor can
start a Pomodoro and see it run `[OBS 2026-11-29]`.

**Testable detail** `[OBS 2026-11-29]`

- The toast text is specific per destination, not a generic "sign in required".
- The sign-up dialog lists four concrete benefits, one of which (`Advance Focus Tracking`)
  maps to a plan feature, not merely to having an account — so the dialog mixes two gates.
- The dialog is dismissible via a `close` control and the workspace underneath stays interactive.

**Acceptance checks (proposed tests)**

- [ ] Each gated destination produces a message naming that destination.
- [ ] A gated destination never renders a partial panel behind the dialog.
- [ ] The timer start path works with no account (no dialog appears when starting a Pomodoro).
- [ ] Dismissing the sign-up dialog leaves the workspace usable and does not re-open the dialog until another gated control is clicked.
- [ ] Benefit bullets shown in the dialog are driven by data, not hardcoded per destination, so adding a benefit does not require a copy change in the gate.

**Data-model hint (proposal)** `[INF]` — `GateRule { surface, requires: 'account'|'plan', planTier?, toastMessageKey }`.
Keep account-gating and plan-gating separate fields; the observed dialog conflates them.

## 1.3 The dock can be reduced to one timer

**Behavior/UX** `[OBS 2026-11-29]` — A first-run prompt titled `Your timers, one place 🍅` says
`Pomodoro and Track now live together under Focus, one place for all your sessions.` and asks
`Want just Focus, or keep both timers in your dock?` with two buttons, `Keep Both` and
`Just Focus`. The choice is presented as a dock-shape decision, not a feature decision: either
way the timers exist, the question is how many dock slots they occupy.

**Testable detail** `[OBS 2026-11-29]`

- The prompt renders as a floating toast anchored bottom-right, not as a blocking modal.
- `Just Focus` and `Keep Both` are both present; the prompt does not auto-resolve.
- The same prompt reappeared after a page reload in this session, i.e. the answer is not
  sticky for a signed-out visitor (or the toast re-fires until an account records the choice).

**Acceptance checks (proposed tests)**

- [ ] Choosing `Just Focus` removes the separate `Pomo` dock item and leaves `Focus`.
- [ ] Choosing `Keep Both` leaves both dock items.
- [ ] The choice persists across reloads once a person is signed in.
- [ ] A person who never answers still has a working timer (the prompt is not a prerequisite).
- [ ] The prompt can be dismissed without choosing, and the dock stays in its default shape.

**Data-model hint (proposal)** `[INF]` — `TimerDockMode: 'unified' | 'split'`, stored on the
preference record; default `split` so the pre-existing dock shape is preserved for existing users.

---

# 2. F-01 — Pomodoro timer

## 2.1 Phase model: Focus / Short Break / Long Break

**Behavior/UX** `[OBS 2026-11-29]` — The Pomo panel is headed `Pomodoro` and carries three
phase buttons: `Focus`, `Short Break`, `Long Break`. Selecting a phase rewrites the duration
fields for that phase; `Focus` was selected on open with `0` hours and `25` minutes
`[OBS 2026-11-29]`. The phase buttons behave as a segmented control: one active phase at a
time, and the duration inputs belong to the active phase.

**Testable detail** `[OBS 2026-11-29]`

- Three phases, fixed names, fixed order.
- Default Focus duration is 25 minutes (the classic Pomodoro length) and hours default 0.
- Duration entry is split into two `spinbutton` controls, labelled `Focus hours` and
  `Focus minutes`, with unit text `HR` and `MIN` between them. Spinbuttons, not free text:
  the values are steppable.
- The panel exposes a gear labelled `Open Pomodoro settings` next to the `Pomodoro` heading.

**Acceptance checks (proposed tests)**

- [ ] Each phase retains its own duration independently; switching Focus -> Short Break -> Focus returns the previously set Focus duration.
- [ ] Hours and minutes accept keyboard stepping and direct entry, and clamp at sane bounds (proposed: 0-23 hours, 0-59 minutes, minimum total 1 minute).
- [ ] A zero-length duration cannot start a timer; the start control disables or the timer refuses with a message.
- [ ] The phase label is visible during the run, not only before it (observed as `Focus Session - Focusing`, see 2.4).
- [ ] Changing the duration of the _running_ phase does not retroactively alter the running timer.

**Data-model hint (proposal)** `[INF]` — `PomodoroConfig { focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakEvery, autoStartBreak, autoStartFocus, displayMode }`
and `PomodoroRun { phase, plannedSeconds, startedAt, accumulatedSeconds, pausedAt, completedAt, linkedSessionId? }`.
Duration in seconds internally; the UI shows hours+minutes because that is the input shape observed.

**Dated context** `[DOC 2024-07-09]` — a vendor bug-fix post records that the break function's
hour field had previously not worked for some users, and that timer labels and page titles were
wrong while on break. Both are evidence that the phase model includes break-specific chrome
(titles/labels change) and that hour entry for breaks is a real input path, not decorative.

## 2.2 Display modes: Minimalist and Spotlight

**Behavior/UX** `[OBS 2026-11-29]` — The Pomo panel carries a single button whose label is the
current mode, observed as `Mode: Spotlight`. The marketing route lists both mode names
together as `Mode: Minimalist Mode: Spotlight` `[OBS 2026-11-29]`, i.e. the control cycles or
selects between exactly two display modes.

**Testable detail** `[OBS 2026-11-29]`

- One control, two values, label reflects the active value (`Mode: <Active>`).
- The mode is a _presentation_ choice: it changes what the running timer shows, not what it records.

**Acceptance checks (proposed tests)**

- [ ] Activating the control switches between exactly two modes and the label updates to name the new mode.
- [ ] The chosen mode survives a reload for a signed-in person.
- [ ] Switching mode mid-run does not reset elapsed time or the planned duration.
- [ ] The mode affects only the timer surface; dock, background and audio are unchanged.

**Data-model hint (proposal)** `[INF]` — `TimerDisplayMode: 'minimalist' | 'spotlight'` on the preference record.
`[UNK]` What each mode renders differently is not documented and not observable while logged out beyond the label.

## 2.3 Start control and the Track hand-off

**Behavior/UX** `[OBS 2026-11-29]` — Below the duration and mode controls sits `Start Timer`.
Directly under it, a line of prose offers the other timer: `Not into pomodoro? Try our
stopwatch/time-tracker with Track`, with `Track` rendered as an inline action. The product
therefore advertises the alternative at the exact moment a person commits to a Pomodoro.

**Testable detail** `[OBS 2026-11-29]`

- `Start Timer` is a full-width primary button in the panel.
- The Track cross-link sits inside the Pomo panel, not in the dock only.
- The cross-link's noun (`Track`) is the same noun used by the session list (see 3.1).

**Acceptance checks (proposed tests)**

- [ ] The cross-link opens the Track surface (or the unified Focus surface) without starting a Pomodoro.
- [ ] Starting a Pomodoro while a Track session is running is either blocked with an explanation or explicitly allowed with a defined result; it never silently double-counts (see 5.3).
- [ ] The cross-link is present in the logged-out state, not only after signup.

## 2.4 Running state

**Behavior/UX** `[OBS 2026-11-29]` — Starting the timer collapses the panel into a compact
running card that stays on the workspace: a label `Focus Session - Focusing`, a countdown
`24:58`, and a percentage `1%`. The percentage advances with elapsed time, so the running card
carries both remaining time and completion fraction. A `Focus Mode Activated` coach mark fires
at the same moment (see 6.1).

**Testable detail** `[OBS 2026-11-29]`

- Countdown format is `MM:SS` for a 25-minute run; remaining, not elapsed.
- Percentage is integer, floor-style (1% at ~2 seconds into 25 minutes is consistent with
  rounding up or with a 1-second tick; the exact rounding rule is `[UNK]`).
- The label names both the concept and the state: `Focus Session - Focusing`.

**Acceptance checks (proposed tests)**

- [ ] The countdown decrements once per second and never renders a negative value during the run.
- [ ] The percentage is monotonically non-decreasing within a phase and reaches 100% only at completion.
- [ ] The running card remains visible while other dock panels are opened and closed.
- [ ] The running card survives a route-level reload (either restored as running or explicitly recovered, see 3.8).
- [ ] The label changes to a break label when the phase is a break (see 2.5).

**Dated context** `[DOC 2024-07-09]` — the vendor shipped a fix for "incorrect timer labels and
page titles when user is on break", which corroborates that the running label and the document
title are both phase-derived strings.

## 2.5 Phase transition, break, and the break-finished prompt

**Behavior/UX** `[OBS 2026-11-29]` — The workspace's own markup contains a break overlay with
these strings: `Break`, `0%`, `undefined - Break Time!`, `Break Finished`, `😴 extend break`,
`🍀 start focus`, plus `Overtime:` and `Estimated Time:` fields. The presence of
`undefined - Break Time!` in shipped markup shows the break title is built by string
interpolation from a task or session name that can be absent for a Pomodoro-only run.

The break-finished prompt offers two labeled actions rather than one: extend the break
(`😴 extend break`) or begin the next focus block (`🍀 start focus`). Emoji carry the
distinction; the words are short imperatives.

**Testable detail** `[OBS 2026-11-29]`

- Break surface shows a percentage alongside the break label (parallel to the focus card).
- `Break Finished` is a distinct state from the break countdown.
- Extend-break and start-focus are peer actions at the end of a break.
- The break title interpolates a name and does not guard against a missing name in the observed build.

**Acceptance checks (proposed tests)**

- [ ] A finished Focus phase transitions to the configured break phase without user action, or waits for an explicit action, consistently with the auto-start setting (2.7).
- [ ] The break-finished prompt offers both extend and continue, and both work from the keyboard.
- [ ] Extending a break adds a defined increment (proposed: the short-break duration, or a fixed +5 min; the increment is `[UNK]`) and the countdown resumes rather than restarting.
- [ ] When no session or task is linked, the break title renders a sensible default instead of an interpolated empty value.
- [ ] The document title reflects the phase (focus vs break) and restores on return.

## 2.6 Overtime

**Behavior/UX** `[OBS 2026-11-29]` — `Overtime:` is a labelled field on the break surface. It
implies that a phase can run past its planned duration and that the overrun is measured and
shown rather than clamped. `Estimated Time:` appears alongside it, so a running block carries
both an estimate and an overrun figure.

**Testable detail** `[OBS 2026-11-29]`

- Overtime is displayed as its own quantity, separate from remaining time.
- Estimated time is displayed at the same level, so planned and actual are visible together.

**Acceptance checks (proposed tests)**

- [ ] Overtime begins counting at 0 the moment the planned duration is reached, and counts up.
- [ ] A completed session records both planned and actual duration (see 3.5).
- [ ] Overtime does not mark the phase complete; completion is an explicit event.
- [ ] Overtime is capped or warned at some defined ceiling so an unattended tab does not log absurd values (the vendor's own `[DOC 2025-06-20]` post about a 16-hour accidental log is the motivating case).

**Data-model hint (proposal)** `[INF]` — `PomodoroRun.overtimeSeconds`, derived, not stored;
`plannedSeconds` and `actualSeconds` stored separately on the saved record.

## 2.7 Auto-start behavior between phases

**Dated claim** `[DOC 2024-06-19]` — "You can automatically start a focus session after your
break is completed by toggling it on in the Pomodoro settings menu." The setting lives in
Pomodoro settings and governs the break -> focus edge.

**Behavior/UX** `[OBS 2026-11-29]` — The third focus-mode coach mark states that
`Auto-enter focus mode and auto-play ambience can be customized to your preference. Log in to
access settings.` So auto-* behaviors are grouped in one settings surface and are at least
partly behind login.

**Acceptance checks (proposed tests)**

- [ ] With auto-start-focus on, a finished break begins the next focus phase with no click.
- [ ] With it off, a finished break stops at the break-finished prompt and waits.
- [ ] The break -> focus edge and the focus -> break edge have independent settings (the
      documented setting covers only break -> focus; whether focus -> break auto-starts is `[UNK]`).
- [ ] Auto-start respects the notification/permission state: if the tab is backgrounded, the transition still happens and the person is told (see 8.1).

**Data-model hint (proposal)** `[INF]` — two booleans, `autoStartBreak` and `autoStartFocus`,
never one `autoStart`.

## 2.8 Pomodoro settings (gated)

**Behavior/UX** `[OBS 2026-11-29]` — The gear `Open Pomodoro settings` requires an account:
clicking it raises `Create an account to access settings`. `[UNK]` The full settings inventory.

**Known contents from vendor material** `[DOC 2024-06-19]` auto-start focus after break.
`[OBS 2026-11-29]` auto-enter focus mode, auto-play ambience (named in the coach mark).
`[DOC 2025-03-16]` a separate Track settings menu holds auto-archive and timer display options
(see 3.6, 3.3), so the settings surface is split by timer, not unified.

**Acceptance checks (proposed tests)**

- [ ] Settings are reachable from the timer panel itself, not only from an account page.
- [ ] Every setting that changes recorded data (e.g. auto-archive) is labelled as such.
- [ ] Settings changes apply to the next phase without requiring a reload.
- [ ] A logged-out visitor can still run the timer with defaults; settings are an enhancement, not a prerequisite.

---

# 3. F-02 — Track (stopwatch and session list)

## 3.1 The session list is the workspace's default content

**Behavior/UX** `[OBS 2026-11-29]` — The left column of `/track` is a session list headed by
`+ New Focus Session`, with `Filter` and `Sort` controls and an empty state that reads
`Create focus sessions to track your tasks`. A pre-seeded card reads
`[ ONGOING ] Focus: 0 Mins | Est: 5 Mins`, `Created: 29 Nov '26 12:40AM`, `Auto-archive: Off`,
and carries three inline row actions rendered as icons (a check, a triangle/play, a trash)
`[OBS 2026-11-29]`.

**Testable detail** `[OBS 2026-11-29]`

- Status is a bracketed uppercase token: `[ ONGOING ]`.
- A card carries actual and estimated duration in the same line: `Focus: 0 Mins | Est: 5 Mins`.
- Creation timestamp format is `DD Mon 'YY h:MMAM` with a two-digit year and no space before AM.
- `Auto-archive: Off` is surfaced on the card, not only in settings — the person sees the
  archiving policy at the point where it would act.
- Empty state is instructional (`Create focus sessions to track your tasks`), not decorative.

**Acceptance checks (proposed tests)**

- [ ] A new session appears at the top of the list immediately after creation, without a reload.
- [ ] The card shows status, actual minutes, estimated minutes, creation time and auto-archive state.
- [ ] Status tokens cover at least ongoing, completed and archived, and each is visually distinguishable without relying on color alone.
- [ ] Row actions are reachable and labelled for assistive tech (the observed icons are unlabeled images, which is a gap worth not copying).
- [ ] The empty state disappears the moment the first session exists.

**Data-model hint (proposal)** `[INF]` — `FocusSession { id, name, status: 'ongoing'|'completed'|'archived', estimatedMinutes, accumulatedSeconds, currentRunSeconds, createdAt, completedAt, autoArchive: boolean, tags: string[], deadline?, subtasks[], links[], counters[] }`.
The subtask/link/counter/deadline fields come from `[DOC 2025-06-05]` (see chunk D).

## 3.2 Creating a session

**Behavior/UX** `[OBS 2026-11-29]` — `+ New Focus Session` sits above the list. `[UNK]` The
form's fields, because the create path was not reachable in a fully readable state while
logged out within this research window.

**Known from vendor material** `[DOC 2025-06-05]` — the session/task object supports
subtasks added by clicking into the main task after creation, links for documents/videos,
counters for progress ("questions/pages/cups of water"), and a deadline with a timeslot for a
more accurate countdown. `[DOC 2024-10-09]` — a free minimalist todo template "comes with a
deadline countdown".

**Acceptance checks (proposed tests)**

- [ ] Creating a session requires at minimum a name; estimate is optional with a default.
- [ ] The new session starts in a non-running state so the person can prepare before timing.
- [ ] Creation is possible with no account, or the gate names the reason at the control (compare 1.2).
- [ ] A created session can be renamed without losing accumulated time.
- [ ] Session creation is idempotent under double-click (one session, not two).

## 3.3 Ongoing display: accumulated vs current

**Dated claim** `[DOC 2025-03-16]` — a premium setting lets a person choose what the ongoing
session timer displays: `Show Accumulated Time` (total time on the session so far),
`Show Current Time` (elapsed since the session was last started), or `Show Both`.

**Why this matters for the spec** — the existence of "current since last started" _and_
"accumulated" means pause/resume is a first-class concept: a session can be stopped and
restarted, and the product distinguishes the current run from the sum of runs.

**Testable detail** `[DOC 2025-03-16]`

- Three display options, named as above, in Track settings.
- Both figures are maintained regardless of which is displayed (a display choice cannot lose data).

**Acceptance checks (proposed tests)**

- [ ] Pausing and resuming increments accumulated time and resets current-run time to zero.
- [ ] `Show Both` renders two distinguishable figures in the running card without overlapping at 320px width.
- [ ] Switching the display option mid-run changes presentation only; the saved record is identical.
- [ ] A session with three runs shows accumulated = sum of the three.

**Data-model hint (proposal)** `[INF]` — `FocusSession.runs: [{ startedAt, endedAt?, seconds }]`
with `accumulatedSeconds` as a derived sum. Storing runs (not a single counter) is what makes
both display modes and the edit-logged-time feature (3.5) possible.

## 3.4 Stopping, completing, and saving

**Behavior/UX** `[OBS 2026-11-29]` — The workspace markup includes
`Ongoing timer in Picture-in-Picture mode` and `Exit Minify`, and the session card's row
actions include a check (complete) and a trash (discard) alongside a play/triangle control.
`[UNK]` The exact confirmation flow on stop for a logged-out visitor.

**Dated claim** `[DOC 2025-06-20]` — `FocusGuard v2`: "you can now edit your logged focus
duration before saving it to your stats", activated by clicking `Edit Logged Time` "when
stopping/completing a track/pomo session or when recovering your focus data on page refresh".
Available to premium users in beta at the time of the post.

**Testable detail**

- The edit affordance is named `Edit Logged Time` and appears at three distinct moments:
  stop, complete, and recovery-on-refresh `[DOC 2025-06-20]`.
- Editing happens _before_ the record is written to stats, i.e. it is a save-time correction,
  not an after-the-fact edit of a stored record `[DOC 2025-06-20]`.

**Acceptance checks (proposed tests)**

- [ ] Stopping a run offers `Edit Logged Time` before the session is committed.
- [ ] An edited duration is what appears in stats and in the session card, not the raw measured duration.
- [ ] The edit accepts hours and minutes and rejects values greater than the measured duration by more than a defined tolerance (or warns), so the feature cannot inflate totals silently.
- [ ] Discarding a session requires a confirmation and leaves no stats trace.
- [ ] Completing a session with zero elapsed time is either blocked or recorded explicitly as zero, never silently dropped.

**Data-model hint (proposal)** `[INF]` — `FocusSession.measuredSeconds` and
`FocusSession.loggedSeconds` as separate fields, plus `editedAt` / `editedBy` audit fields.
Collapsing them into one field makes the correction unauditable.

## 3.5 Estimated vs actual, and goals

**Behavior/UX** `[OBS 2026-11-29]` — Cards compare `Focus:` (actual) against `Est:` (estimate).
The left rail carries `+ Add Goal` and a `Login To Track / Today's Focus` button, so there is a
daily-target concept adjacent to the session list. `[UNK]` Goal semantics (minutes per day?
sessions per day?) are not observable logged out.

**Acceptance checks (proposed tests)**

- [ ] Every session carries an estimate, defaulted at creation (observed default 5 minutes).
- [ ] Actual vs estimate is visible on the card without opening it.
- [ ] A daily goal, if configured, is expressed in the same unit the session list uses.
- [ ] The goal indicator survives midnight rollover with a defined reset rule.

## 3.6 Auto-archive and unarchive

**Dated claim** `[DOC 2025-01-27]` — In the Track settings menu there is an option to
automatically archive sessions on completion "and decide precisely when the archiving should
occur"; and an unarchive function available from session history. Both were premium at the time.

**Behavior/UX** `[OBS 2026-11-29]` — `Auto-archive: Off` is shown on the session card, so the
per-session state is visible even when the global default is off.

**Testable detail** `[DOC 2025-01-27]`

- Two-part configuration: whether to auto-archive, and when.
- Unarchive is reachable from session history, not from the active list.

**Acceptance checks (proposed tests)**

- [ ] Turning auto-archive on archives a completed session after the configured delay, not instantly.
- [ ] The configured delay is expressed in a unit the person chose and is displayed on the card.
- [ ] Archived sessions disappear from the default list and remain findable in history.
- [ ] Unarchive restores the session to the active list with its durations and metadata intact.
- [ ] Archiving never deletes or alters recorded duration.

**Data-model hint (proposal)** `[INF]` — `archivedAt` timestamp rather than a status enum, so
"when" is answerable and unarchive is a null-out.

## 3.7 Filter and sort

**Behavior/UX** `[OBS 2026-11-29]` — `Filter` and `Sort` are peer controls in the session list
header. `[UNK]` Available filter dimensions and sort keys.

**Acceptance checks (proposed tests)**

- [ ] Filter and sort are independent and compose (filter then sort).
- [ ] The active filter is visible as state, not only as a changed list.
- [ ] Filtering does not change any session's stored data.
- [ ] Sort persists across reloads for a signed-in person.

## 3.8 Recovery after an interrupted session

**Dated claim** `[DOC 2025-01-27]` — `Data Recovery Safeguard` (premium): "If you accidentally
close an ongoing timer and lose the session data, WonderSpace will now offer you the option to
recover it the next time you enter WonderSpace." `[DOC 2025-06-20]` — recovery also exposes
`Edit Logged Time`.

**Testable detail**

- Recovery is offered on next entry, not performed silently.
- Recovery is an explicit choice with an alternative (discard).
- The recovered record is editable before it is saved to stats.

**Acceptance checks (proposed tests)**

- [ ] Closing the tab mid-session and reopening produces a recovery prompt naming the session and its elapsed time.
- [ ] Declining recovery leaves no stats entry and no orphan session.
- [ ] Accepting recovery restores accumulated time to within one tick of the last known value.
- [ ] Recovery works after a crash, not only a clean close (proposed: state is checkpointed at a fixed interval).
- [ ] A recovered session is marked as recovered in its history entry so totals can be audited.

**Data-model hint (proposal)** `[INF]` — a durable checkpoint record
`ActiveRunCheckpoint { sessionId, phase, startedAt, lastTickAt, accumulatedSeconds }`
written on an interval, separate from the session record, so recovery can be offered without
having already committed a session.

## 3.9 Personalized greetings

**Dated claim** `[DOC 2025-06-05]` — "we've added personalised greetings when you open our
Track Feature. These greetings will change depending on the time of the day you access the
site so do be sure to collect them all!"

**Behavior/UX** — a time-of-day greeting string on entering Track, with an implied collectible
set ("collect them all"). This is a retention device layered on a utility surface.

**Acceptance checks (proposed tests)**

- [ ] The greeting is chosen from the local clock hour, not a server clock, so it matches the person's day.
- [ ] Boundaries are defined and testable (e.g. morning/afternoon/evening/night with explicit hour cutoffs).
- [ ] The greeting does not delay or block the session list rendering.
- [ ] If greetings are collectible, collected state persists and is inspectable.

---

# 4. F-03 — The Unified Focus container

## 4.1 What the merge actually claims

**Behavior/UX** `[OBS 2026-11-29]` — A first-run modal `Introducing Unified Focus` states
`Pomodoro + Track, combined into one powerful tool.` and lists three claims: `Unified Focus
Mode` ("No more switching between our Pomodoro and Track features. They're now one streamlined
experience for your focus sessions."), `Combined Analytics` ("All your focus data in one place
for clearer insights."), and `Faster Interface` ("A cleaner, snappier workflow so you can stay
in the zone."). It closes with `Your existing data and preferences have been preserved.` and a
`Got It` button; the modal also embeds a YouTube trailer.

**Testable detail** `[OBS 2026-11-29]`

- Three claims, each a paragraph, each naming a distinct benefit (mode, analytics, speed).
- The migration promise is explicit: existing data and preferences preserved.
- The modal is not a blocking requirement: the workspace is already rendered behind it.

**Acceptance checks (proposed tests)**

- [ ] After the merge, a Pomodoro run and a Track run both land in one session list with one status vocabulary.
- [ ] Combined analytics totals include both timer types and do not double-count a session that was started as a Pomodoro and completed as a Track run.
- [ ] Pre-merge sessions remain readable with their original durations and dates.
- [ ] Pre-merge preferences (display mode, auto-start, theme, ambience) carry over.
- [ ] The migration is one-way and idempotent: re-running it does not duplicate records.

## 4.2 The dock-shape choice

Covered in 1.3; recorded here only because it belongs to the same first-run moment. Do not
restate; assemble 1.3 here and delete this stub if chunk order changes.

## 4.3 The Focus panel

**Behavior/UX** `[OBS 2026-11-29]` — `Focus` is a dock item distinct from `Pomo`, opening the
unified surface. `[UNK]` Its panel contents were not captured in a readable state in this
window; the accessible label on the dock item is `Focus` while the Pomo dock item's accessible
label is `Pomodoro timer`.

**Acceptance checks (proposed tests)**

- [ ] `Focus` presents both timer entry points in one surface without a nested tab maze.
- [ ] The `Pomo` panel, if retained, is a shortcut into the same underlying run state, not a second timer engine.
- [ ] Starting a run from either entry point produces one running card, not two.

**Data-model hint (proposal)** `[INF]` — one `ActiveRun` per person at a time, whatever the
entry point; the dock shape is presentation only.

---

# 5. F-04 — Concurrency and the one-timer rule

## 5.1 Observed single-timer assumption

**Behavior/UX** `[OBS 2026-11-29]` — The product presents one running card
(`Focus Session - Focusing`) and the Pomo panel advertises Track as an _alternative_
("Not into pomodoro?"), which reads as a single-slot model: one thing is being timed at a time.

**Acceptance checks (proposed tests)**

- [ ] Starting a second timer while one runs prompts a choice (stop the first, or keep both), and the prompt names both timers.
- [ ] If two timers can run, the UI shows both distinctly and each records to its own session.
- [ ] If only one can run, the second start is refused with the reason visible at the control, not only as a toast.

**Data-model hint (proposal)** `[INF]` — if single-slot, enforce with a unique constraint on
`activeRun` per user; do not rely on UI state alone, because two tabs can each start a run.

## 5.2 Multiple tabs

**Behavior/UX** `[UNK]` — Not observable logged out; the recovery feature (`[DOC 2025-01-27]`)
implies the product treats an unexpected absence of state as recoverable rather than as an error.

**Acceptance checks (proposed tests)**

- [ ] Two open tabs show the same running state within one tick of each other.
- [ ] Stopping in one tab stops in the other; the second tab does not then write a duplicate completion.
- [ ] Only one tab owns the write for a completion event (proposed: a leader lock with a fallback).

## 5.3 Backgrounded tab and clock drift

**Acceptance checks (proposed tests)**

- [ ] A backgrounded tab's timer is computed from timestamps, not from accumulated interval callbacks, so throttling does not lose time.
- [ ] Returning to the tab after a long absence shows the true elapsed time (the vendor's `[DOC 2025-06-20]` 16-hour anecdote is the failure case to design against).
- [ ] A system clock change mid-run is either detected and reported, or handled with a monotonic source.

---

# 6. F-05 — Focus mode

## 6.1 Idle-hiding chrome

**Behavior/UX** `[OBS 2026-11-29]` — On starting a timer a coach mark fires:
`Focus Mode Activated` — "The interface will be hidden when you don't interact with the
workspace. Click this icon to exit focus mode." A `1 of 3` counter and `← Previous` / `Next →`
controls make it a three-step tour. Step 2 is `Playing Ambient Sounds` — "Control and customize
your ambient sounds here." Step 3 is `Customize Focus Sessions` — "Auto-enter focus mode and
auto-play ambience can be customized to your preference. Log in to access settings."

**Testable detail** `[OBS 2026-11-29]`

- Focus mode is idle-triggered, not toggled: chrome hides when the person stops interacting.
- Exit is via a persistent icon, and the coach mark says where it is.
- The tour is three steps with explicit back/forward navigation.
- Step 2 points at the ambience panel (see chunk C for the sounds themselves).
- Step 3 states both the customization and the login requirement in one sentence.

**Acceptance checks (proposed tests)**

- [ ] After a defined idle interval, non-essential chrome fades out while the timer remains readable.
- [ ] Any pointer or keyboard input restores chrome immediately.
- [ ] The exit control remains reachable while chrome is hidden (it must not hide with the chrome).
- [ ] Focus mode never hides a state the person needs to act on: break-finished prompts, errors and recovery prompts stay visible.
- [ ] The tour runs once per person and can be re-opened from settings or help.
- [ ] Each tour step anchors to the control it describes, and the anchor survives window resize.

**Data-model hint (proposal)** `[INF]` — `FocusModePrefs { autoEnter, idleHideMs, autoPlayAmbience }`
plus `tourSeenSteps: string[]`.

## 6.2 Auto-enter and auto-play

**Behavior/UX** `[OBS 2026-11-29]` — Both are settings (login required) and both default to
something the product considers sensible for a first run: focus mode engaged on start, and
ambience available from the same moment.

**Acceptance checks (proposed tests)**

- [ ] With auto-enter off, starting a timer does not hide chrome.
- [ ] With auto-play ambience on, starting a timer starts the last-used sound mix at its saved levels.
- [ ] Auto-play respects browser autoplay policy: if the browser blocks audio, the UI says so and offers a one-click start.
- [ ] Auto-play never starts audio on a page load without a person's action, only on their timer start.

## 6.3 Fullscreen and immersive entry

**Behavior/UX** `[OBS 2026-11-29]` — The utility bar carries `Enter fullscreen` and the dock
carries `Activate focus mode`. The two are separate controls, so fullscreen and focus mode are
independent: fullscreen is a browser-level presentation change; focus mode is idle-driven
chrome hiding.

**Acceptance checks (proposed tests)**

- [ ] Fullscreen and focus mode can be on independently and in any combination.
- [ ] Leaving fullscreen does not exit focus mode, and vice versa.
- [ ] The fullscreen control reflects state (enter vs exit) rather than being a one-way button.

---

# 7. F-06 — Picture-in-Picture / minify

## 7.1 The minified running timer

**Behavior/UX** `[OBS 2026-11-29]` — The workspace markup contains `Ongoing timer in
Picture-in-Picture mode` and `Exit Minify`, i.e. the running timer can be reduced to a small
always-visible widget with an explicit exit. `[UNK]` Whether this uses the browser's real
Document Picture-in-Picture API or an in-page floating element; the copy says
"Picture-in-Picture mode" while the control says "Minify", which suggests an in-page widget
styled as PiP.

**Testable detail** `[OBS 2026-11-29]`

- Two strings: an entry state ("Ongoing timer in Picture-in-Picture mode") and an exit action
  ("Exit Minify"). The asymmetry is a naming smell worth resolving in the spec.

**Acceptance checks (proposed tests)**

- [ ] Minifying keeps the countdown visible while the person uses other parts of the workspace.
- [ ] The minified widget shows phase, remaining time, and a pause/stop control.
- [ ] `Exit Minify` restores the previous surface without losing elapsed time.
- [ ] The widget does not cover the dock or the break-finished prompt.
- [ ] If the browser's PiP is used, the feature degrades to the in-page widget when PiP is unavailable, and the person is told which one they got.
- [ ] One vocabulary is used for this feature across entry, exit, help and settings.

## 7.2 Continuity across navigation

**Acceptance checks (proposed tests)**

- [ ] Navigating between panels while minified keeps the widget mounted.
- [ ] A reload while minified restores either the minified state or the full timer, consistently, and never silently drops the run.

---

# 8. F-07 — Phase-boundary signalling

## 8.1 Notifications

**Behavior/UX** `[OBS 2026-11-29]` — The utility bar carries `Open notifications` with a
superscript count (`0` at rest). `[DOC 2024-07-03]` — the bell opens a feed of "latest feature
updates, theme additions and bug fixes" and "we also save the latest update viewed so no fret
getting unnecessary pings". So the bell is a product-news inbox, not a timer alert channel.

**Testable detail**

- The notification feed is announcement-shaped (updates, themes, fixes), with read state.
- The superscript count reflects unread announcements.

**Acceptance checks (proposed tests)**

- [ ] The unread count is accurate against the feed and reaches zero after reading.
- [ ] Reading an item persists; the count does not resurrect on reload.
- [ ] Phase-boundary alerts (timer finished) are delivered by a mechanism separate from this feed, and the spec names that mechanism.
- [ ] If browser notifications are used for timer completion, permission is requested at the moment of first need, with a stated benefit, and a denied permission still leaves an in-page alert.

**Data-model hint (proposal)** `[INF]` — `Announcement { id, kind: 'feature'|'theme'|'fix', body, publishedAt }`
and `AnnouncementRead { userId, announcementId, readAt }`; separate `TimerAlert` transport config.

## 8.2 Sound and silence at boundaries

**Acceptance checks (proposed tests)**

- [ ] Phase completion produces an audible cue only if the person enabled it, and never at a volume independent of the ambience mix (see chunk C).
- [ ] The completion cue is distinguishable from ambience loops.
- [ ] A muted workspace still shows the completion state visually.

---

# 9. F-08 — The utility bar around the timer

## 9.1 Inventory and behavior

**Behavior/UX** `[OBS 2026-11-29]` — Top-right cluster, left to right: `Remove Ads` (with a
label), two counters each rendered as a button labelled `0`, `Open notifications` (bell, with
superscript `0`), `Report a bug` (`🐞`), `Send feedback` (`📝`), `Enter fullscreen`, then the
clock block `00:40:42` / `AM` / `Sunday | 29 Nov '26`.

The two bare `0` counters are the weakest affordance in the product: two identical numeric
buttons with no label. They most plausibly map to a streak and a currency, given
`[DOC 2024-06-22]`'s reference to "purchasing a streak repair item from the store with wonder
coins" — a streak counter and a coin balance `[INF]`.

**Testable detail** `[OBS 2026-11-29]`

- `Remove Ads` is present for a logged-out visitor and is a labelled button, not an ad slot.
- Bug and feedback are separate channels with separate affordances.
- The clock shows time, meridiem, and a long date (`Weekday | DD Mon 'YY`), all live.

**Acceptance checks (proposed tests)**

- [ ] Every utility control has an accessible name; a bare number is not a name (this is a gap in the observed build, recorded as a lesson).
- [ ] `Report a bug` and `Send feedback` open forms that identify the current surface and build.
- [ ] The clock updates at least once per minute and matches the device timezone.
- [ ] `Remove Ads` leads to a purchase path that states the price and what is removed.
- [ ] The utility bar stays usable at 320px width (proposed: overflow into a menu rather than wrapping).

**Data-model hint (proposal)** `[INF]` — `Wallet { coins }`, `Streak { current, longest, lastActiveDate, repairsUsed }`
if the two counters are as inferred; confirm before modelling.

## 9.2 Ads as a first-class surface

**Behavior/UX** `[OBS 2026-11-29]` — `Remove Ads` plus an alert band reading `Double your
productivity with WonderSpace Unlimited 💫` means the free tier carries promotion inside the
workspace. `[DOC pricing, current]` — Free includes `Limited Todos`, `Limited Track Sessions`,
`45 Mins/day Live Background`, `No Advance Analytics`, `No Cloud Sync`.

**Acceptance checks (proposed tests)**

- [ ] Promotional bands are dismissible or non-blocking, and never cover the timer.
- [ ] The free-tier limits named on the pricing page are enforced at the same thresholds in the product, and the limit is stated when hit.
- [ ] Upgrading removes promotion without a reload and without ending a running session.

---

# 10. Cross-cutting data model (proposal)

Everything below is a proposal for the Learning Hub spec, derived from observed and documented
behavior. It is not a description of Wonderspace's schema.

```
WorkspaceSession        { userId?, guestId?, activePanelId, timerDockMode, focusModeOn }
Preference              { userId, displayMode, autoStartBreak, autoStartFocus, autoEnterFocusMode,
                          autoPlayAmbience, idleHideMs, trackTimerDisplay, autoArchive, autoArchiveDelay }
FocusSession            { id, userId, name, status, estimatedMinutes, createdAt, completedAt?,
                          archivedAt?, recoveredAt?, tags[], deadline?, runs[] }
SessionRun              { sessionId, index, startedAt, endedAt?, seconds }
ActiveRunCheckpoint     { userId, sessionId?, phase, plannedSeconds, startedAt, lastTickAt, accumulatedSeconds }
PomodoroConfig          { userId, focusSeconds, shortBreakSeconds, longBreakSeconds, longBreakEvery }
GateRule                { surface, requires, planTier?, messageKey }
Announcement / Read     { id, kind, body, publishedAt } / { userId, announcementId, readAt }
```

Invariants worth stating in the spec:

- Planned and actual are stored separately; an edit to logged time never overwrites the
  measured value (3.4, `[DOC 2025-06-20]`).
- Runs are stored as a list, so accumulated and current-since-start are both derivable (3.3).
- Archive is a timestamp, not a status (3.6).
- One active run per person is a database constraint, not a UI convention (5.1).
- Recovery is a prompt over a checkpoint, never a silent write (3.8).

---

# 11. Consolidated proposed test matrix (area A)

Grouped so an implementer can run them as suites. Each line is a proposed test, not a claim
about Wonderspace.

**Timer correctness**

- [ ] 25:00 counts down to 00:00 in 1500 ticks within one second of wall clock.
- [ ] Pause holds the displayed value; resume continues from it.
- [ ] Reload during a run restores or offers recovery within 2 seconds of page ready.
- [ ] Two tabs never both write a completion for the same run.
- [ ] A clock jump backwards does not produce negative elapsed time.

**Phase machine**

- [ ] Focus -> break transition respects auto-start settings in all four combinations.
- [ ] Break-finished offers extend and continue, both keyboard-reachable.
- [ ] Long break is reachable and its duration is independent of short break.
- [ ] Overtime counts up after the planned end and is recorded separately.

**Session records**

- [ ] A completed session's card shows actual and estimate, and matches the stats total.
- [ ] Editing logged time changes stats and the card, and leaves an audit trail.
- [ ] Archiving is reversible with full metadata restoration.
- [ ] Discarding is irreversible and leaves no stats residue.

**Surfaces**

- [ ] Every dock panel is reachable by keyboard, opens alone, and closes with Escape.
- [ ] Gated surfaces name themselves in the gate message.
- [ ] Focus mode never hides an actionable state.
- [ ] Minified timer survives panel switches and reloads.
- [ ] Utility bar controls all have accessible names.

---

# 12. Unknowns and inaccessible sources (this chunk)

| Item                                           | Why unknown                                                | What would settle it                                            |
| ---------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------- |
| Pomodoro settings contents                     | `Create an account to access settings` `[OBS 2026-11-29]`  | A signed-in session, or a vendor doc enumerating settings       |
| Track settings contents                        | same gate                                                  | same                                                            |
| `Focus` panel contents                         | Panel not captured in a readable state during this window  | A signed-in session; re-observe logged out if the panel renders |
| New-session form fields                        | Same                                                       | Same                                                            |
| Break overlay visuals                          | Present in markup, not driven to completion in this window | A run long enough to reach the break, or a signed-in run        |
| PiP mechanism (real API vs in-page)            | Not determinable from copy alone                           | Inspect behavior with the widget open                           |
| Mode difference (Minimalist vs Spotlight)      | Only labels observed                                       | Visual comparison of both modes                                 |
| Goal semantics (`+ Add Goal`, `Today's Focus`) | Behind `Login To Track`                                    | Signed-in observation                                           |
| Streak and coin counters                       | Two unlabeled `0` buttons                                  | Signed-in observation, or a vendor post on the store            |
| Ads behavior                                   | Only the `Remove Ads` control and a promo band observed    | Observe a free signed-in session over time                      |

Nothing in this chunk was blocked by the vendor; every unknown above is an account boundary,
not a refusal. No source returned an error during this research.

---

# 13. Source ledger

Observed live (29 Nov 2026, logged-out Chrome, 1280x720):

- https://www.wonderspace.app/track — dock, panels, Pomo panel, running card, focus-mode tour, session list, gates
- https://www.wonderspace.app/ — dock labels, mode names, theme/ambience section headings
- https://www.wonderspace.app/pricing — plan tiers, feature lists, billing toggles
- https://www.wonderspace.app/themes — page title `WonderSpace - Build Your Own Aesthetic Productivity Workspace`
- https://www.wonderspace.app/ambience — page title `WonderSpace - Wallpaper Engine For The Web | Productivity Workspace`
- https://www.wonderspace.app/sitemap.xml — routes: `/`, `/track`, `/themes`, `/ambience`, `/pricing`, `/privacy`, `/terms`, `/creator/submit`, `/creator/request_removal`
- https://www.wonderspace.app/robots.txt — `Allow: /`

Vendor-dated posts used in this chunk:

- https://wonderspace.beehiiv.com/p/new-live-themes — 19 Jun 2024 — auto-start focus after break (Pomodoro settings)
- https://wonderspace.beehiiv.com/p/v2529 — 22 Jun 2024 — streak repair, wonder coins store
- https://wonderspace.beehiiv.com/p/new-live-theme-drops-v25210 — 24 Jun 2024 — Games live theme category
- https://wonderspace.beehiiv.com/p/new-notification-system-themes — 3 Jul 2024 — notification bell, read state
- https://wonderspace.beehiiv.com/p/bug-fixes-new-live-theme-drops-v25213 — 9 Jul 2024 — break hour field fix, break labels/titles, clock font, Spotify widget buttons
- https://wonderspace.beehiiv.com/p/no-tricks-just-treats-study-smarter-with-these-learning-hacks — 9 Oct 2024 — free minimalist todo with deadline countdown
- https://wonderspace.beehiiv.com/p/new-todo-ui-for-mobile-christmas-backgrounds-v3-0-3 — 18 Dec 2024 — mobile todo UI, 20 Christmas backgrounds (12 free + 8 exclusive)
- https://wonderspace.beehiiv.com/p/feature-update-new-stats-chart-focus-safeguard-and-archiving-options-v3-1-1 — 27 Jan 2025 — Today stats chart, data recovery safeguard, auto-archive + unarchive
- https://wonderspace.beehiiv.com/p/update-enhanced-minimalist-themes-and-customizable-track-timer-display-options-v3-2-0 — 16 Mar 2025 — minimalist themes, track timer display options
- https://wonderspace.beehiiv.com/p/will-you-conquer-the-inaugural-wonderspace-focus-tournament — 5 Jun 2025 — Focus Tournament, greetings, subtasks/links/counters/deadline timeslot
- https://wonderspace.beehiiv.com/p/oh-damn-i-forgot-to-stop-my-focus-timer — 20 Jun 2025 — FocusGuard v2, Edit Logged Time
- https://wonderspace.beehiiv.com/p/focus-poop — 1 Apr 2025 — clearly a joke post; recorded only so it is not mistaken for a real feature

Not used in this chunk, reserved for later: `/privacy`, `/terms`, `/creator/submit`,
`/creator/request_removal`, `/share/<id>` pages, the Gallery route, the Discord invite.

End of chunk 01.
