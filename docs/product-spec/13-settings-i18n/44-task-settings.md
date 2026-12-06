# 13.44 Task and planner settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TDS-001, TDS-002, TDS-003, TDS-004, TDS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TDS-001 Default due time

- **Parent / sub-features:** RMD-001.
- **What it does:** the user sets the default time for due dates that name a day but no time: morning (9:00 default), noon, evening, or end of day.
- **Rules and edge cases:**
  1. The default applies at creation; per-task time edits always win.
  2. End-of-day means 23:59 in the user's zone (CAL-024) and says so.
  3. Reminders for timeless tasks fire at the default time (RMD block).
  4. Changing the default never moves existing tasks.
- **Data:** Default time value.
- **API and events:** Tasks routes (existing module).
- **UI:** Default due time picker.
- **Repo placement:** Tasks module; settings.
- **Dependencies:** CAL-024, RMD-001.
- **Acceptance:**
  - [ ] A day-only task inherits the configured time (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Times format per FMT-002.

### TDS-002 Task creation defaults

- **Parent / sub-features:** TDS-001.
- **What it does:** the user sets new-task defaults: list, priority, and whether a reminder attaches automatically.
- **Rules and edge cases:**
  1. Auto-reminder attaches at the TDS-001 default time when the task has a date.
  2. Defaults are per device; lists themselves sync.
  3. The quick-add form shows which defaults applied, editable inline.
  4. Exam-related tasks (plan items from ARE-134) keep their own rules and ignore these defaults.
- **Data:** Default values per device.
- **API and events:** Tasks routes.
- **UI:** Defaults editor.
- **Repo placement:** Tasks module; settings.
- **Dependencies:** ARE-134, TDS-001.
- **Acceptance:**
  - [ ] A quick-added task carries the configured defaults (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TDS-003 Overdue task behavior

- **Parent / sub-features:** TDS-001.
- **What it does:** the user picks what overdue tasks do: stay marked overdue (default), auto-move to today, or require a daily triage.
- **Rules and edge cases:**
  1. Auto-move happens at midnight in the user's zone and logs the move.
  2. Triage mode batches overdue tasks into the morning reminder (RMD block) as one item.
  3. Overdue styling always pairs color with an icon or label (ACC-003).
  4. The counts in badges follow the same rule the user picked.
- **Data:** Behavior preference.
- **API and events:** Tasks routes.
- **UI:** Overdue behavior picker.
- **Repo placement:** Tasks module; settings.
- **Dependencies:** ACC-003, CAL-024, RMD-001, TDS-001.
- **Acceptance:**
  - [ ] Auto-move fires at the zone midnight (unit test with fake clock).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### TDS-004 Task-to-calendar projection

- **Parent / sub-features:** CAL-030 (ICS feeds).
- **What it does:** the user chooses whether dated tasks appear on the calendar views and in the ICS feed (ARE-164 rules).
- **Rules and edge cases:**
  1. Projection choices: none, calendar views only, or views plus ICS feed.
  2. Projected tasks show as checkbox items, distinct from events.
  3. Completing a task updates its projection immediately.
  4. The ICS feed marks tasks as tasks so calendar apps render them correctly.
- **Data:** Projection preference.
- **API and events:** Calendar routes; ICS route (existing).
- **UI:** Projection picker.
- **Repo placement:** Tasks module; calendar views.
- **Dependencies:** ARE-164, CAL-003, CAL-032, TDS-001.
- **Acceptance:**
  - [ ] A completed task's projection updates (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (ICS verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Task titles render bidi-safe on calendar cells (ARB-003).

### TDS-005 Recurring task rules

- **Parent / sub-features:** TDS-001.
- **What it does:** the user sets recurrence defaults: skip policy for missed occurrences and whether completions need the due day.
- **Rules and edge cases:**
  1. Skip policy: missed occurrences stack (default) or collapse to the latest.
  2. Completions off-schedule count normally; the rule only affects what shows as due.
  3. Recurrence descriptions render in plain language in the UI locale (for example every Friday, per CLDR day names).
  4. Editing a recurrence offers this-one versus whole-series.
- **Data:** Recurrence rows (existing concept).
- **API and events:** Tasks routes.
- **UI:** Recurrence defaults; edit choice.
- **Repo placement:** Tasks module; settings.
- **Dependencies:** CAL-001, TDS-001.
- **Acceptance:**
  - [ ] Collapse policy shows only the latest missed occurrence (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Plain-language recurrence strings are catalog entries with day names from CLDR.
