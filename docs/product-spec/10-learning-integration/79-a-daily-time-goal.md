# 10.79 A daily time goal

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the goal "study about this long each day": measured from real time, shown without guilt. Review timing is 04's `timeTakenMs` family; streaks are the streak family's; the plan lane is folder 24's.

Read in the tree before writing:

- `revlog` carries `timeTakenMs`; nothing turns that into a goal. A time goal is a display and a target, never a scheduler input: the schedule belongs to the cards.

### TGO-001 The owner can set a daily minutes goal per deck or overall, and progress measures the time actually spent answering

- **Parent / sub-features:** root of 10.79, beside DKC-004 (caps). Children TGO-002 (display and honesty), TGO-003 (what the goal never does).
- **What it does:** A per-workspace goal and an optional per-deck override, in minutes per day; today's progress sums the time spent in review answers.
- **Rules and edge cases:**
  - 1. Progress sums `timeTakenMs` from today's `revlog` rows, derived never stored, per the derive-never-store discipline, because a cached progress counter drifts and then lies at the exact moment the owner checks it.
  - 2. Idle time is excluded under the same cap the stats family uses for `timeTakenMs` (a stated per-card ceiling), because a card left open through lunch must not count as ninety minutes of study.
  - 3. Time in ahead mode and cram sessions counts toward the goal, marked as such, because time spent is time spent and the owner choosing extra modes is still studying.
  - 4. The goal is in minutes, stated in whole numbers with a small floor and a sane ceiling, because a 3-minute goal is a checkmark farm and a 600-minute goal is a cry for help, and neither needs our help.
  - 5. A test answers cards with known times and asserts the summed progress with idle capped.
- **Data:** `deck_settings` and workspace settings carry the goal (`new` columns, migration placeholder 064).
- **API and events:** the settings write path. Event none beyond settings changes.
- **UI:** the goal setting beside the caps, today's progress on the study home.
- **Repo placement:** core `packages/core/src/stats.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-004, SCH-003.
- **Acceptance:**
  - [ ] Derived from `timeTakenMs` with the idle cap.
  - [ ] Per-workspace with per-deck override.
  - [ ] Sane bounds.
- **Test plan:** a sum test; an idle test.
- **Sources:** our design.
- **Baseline:** `[ ]` no time goal exists; `timeTakenMs` only feeds stats.
- **Arabic and RTL:** The goal copy is translated.

### TGO-002 The goal display is a quiet progress line, never a streak, a flame, or a guilt mechanic

- **Parent / sub-features:** TGO-001. Children TGO-002.1 (the display), TGO-002.2 (the no-guilt rule).
- **What it does:** Study home shows "12 of 20 minutes today" as a plain line; meeting the goal marks the day quietly; missing it marks nothing.
- **Rules and edge cases:**
  - 1. One line with the numbers, per the quiet-progress discipline, because a goal display that cheers, glows or weeps is a mood product, and we are a study tool.
  - 2. Missing the goal changes nothing: no streak reset, no red mark, no catch-up doubling, because a guilt mechanic on a time goal punishes exactly the people having the week the tool should be kindest about.
  - 3. The streak family stays card-count-based and untouched, because two overlapping "did you show up" mechanics argue with each other and the owner loses both.
  - 4. The line hides itself when no goal is set, because a zero-state prompt to set a goal on every visit is a nag with a progress bar.
  - 5. A test renders the line at zero, partial and met states and asserts the quiet states and the hidden state.
- **Data:** no new storage.
- **API and events:** the stats read path.
- **UI:** the progress line.
- **Repo placement:** the study home beside the stats views, tests (`new`).
- **Dependencies:** TGO-001, SCH-003.
- **Acceptance:**
  - [ ] One quiet line.
  - [ ] No guilt states.
  - [ ] Hidden when unset.
- **Test plan:** a states test.
- **Sources:** our design.
- **Baseline:** `[ ]` no goal display exists.
- **Arabic and RTL:** The line is translated.

### TGO-003 The goal never touches the schedule, the caps, or the notifications - it reports, it does not steer

- **Parent / sub-features:** TGO-001. Children TGO-003.1 (the no-steering rule), TGO-003.2 (the boundary with reminders).
- **What it does:** The goal is read-only with respect to behavior: no queue changes, no cap overrides, no notifications fire from it.
- **Rules and edge cases:**
  - 1. `buildSession` never sees the goal, because a scheduler that lengthens sessions to hit a minutes target is optimizing the metric instead of the memory, and that is Goodhart's law with flashcards.
  - 2. The caps (DKC-004) still end sessions at their own limits even mid-goal, because the caps protect the owner from overload and the goal is not a license to override them.
  - 3. No notification fires for the goal (no "you are 5 minutes away"), per the notification family's silence rule, because a reminder about a self-set metric is a nag we chose to ship.
  - 4. The stats family may show goal progress over time as a plain chart line, because history is reporting, not steering.
  - 5. A test asserts the session build is byte-identical with and without a goal set.
- **Data:** no new storage.
- **API and events:** none beyond reads.
- **UI:** the stats chart line, where present.
- **Repo placement:** core `packages/core/src/stats.ts` (`new`), tests (`new`).
- **Dependencies:** TGO-001, DKC-004, SCH-003.
- **Acceptance:**
  - [ ] Scheduler untouched.
  - [ ] Caps untouched.
  - [ ] No goal notifications.
- **Test plan:** a scheduler-identity test.
- **Sources:** our design.
- **Baseline:** `[ ]` no goal-steering behavior exists (no goal exists).
- **Arabic and RTL:** No new copy beyond the chart label.
