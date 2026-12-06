# 13.105 Review backlog settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DBT-001, DBT-002, DBT-003, DBT-004, DBT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DBT-001 Backlog definition and display

- **Parent / sub-features:** FCS-001.
- **What it does:** the backlog is due-but-unreviewed cards, displayed as a count with an age distribution, defined identically everywhere.
- **Rules and edge cases:**
  1. The definition (due date before today, not suspended) appears in the info text wherever the count shows.
  2. The age distribution buckets (today, 1-3 days, 4-7, older) render with counts.
  3. The number matches dueQueueSelector output exactly; drift fails CI.
  4. Backlog displays never show in shared or social surfaces.
  5. The display updates live as reviews complete.
- **Data:** Computed from FSRS queue.
- **API and events:** FSRS module.
- **UI:** Backlog displays.
- **Repo placement:** Study; stats.
- **Dependencies:** ANL-001, FCS-001.
- **Acceptance:**
  - [ ] Count matches selector (CI test).
  - [ ] Live update (UI test).
- **Test plan:** CI; UI.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DBT-002 Backlog reduction strategies

- **Parent / sub-features:** DBT-001.
- **What it does:** the learner picks how due order handles backlog: oldest-first, weakest-first (weakness module), or interleaved with new cards.
- **Rules and edge cases:**
  1. Each strategy explains its tradeoff in one sentence beside the option.
  2. The strategy applies to the next session; mid-session changes queue for the session after, stated.
  3. Weakest-first uses the weakness radar output (verified weaknessRadar) and says so.
  4. The choice syncs per account.
  5. Default is interleaved; the default is labeled.
- **Data:** Strategy pref.
- **API and events:** FSRS module; weakness module.
- **UI:** Strategy picker.
- **Repo placement:** Settings; study.
- **Dependencies:** DBT-001, FCS-001, WSH-001.
- **Acceptance:**
  - [ ] Strategy affects order (unit test).
  - [ ] Mid-session deferral (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (fsrs, weakness verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DBT-003 Backlog caps and pacing

- **Parent / sub-features:** DBT-001.
- **What it does:** an optional daily review cap keeps sessions bounded; backlog beyond the cap carries over visibly, never silently.
- **Rules and edge cases:**
  1. The cap screen shows the projected days-to-clear at current pace from forecastNext30Days (verified).
  2. Carry-over shows as tomorrow's opening backlog, stated.
  3. Caps never drop cards from the schedule; FSRS intervals keep running, stated.
  4. The cap setting links the goal settings (VCB-001) since they interact.
  5. Reaching the cap shows a session-end state with remaining count.
- **Data:** Cap pref.
- **API and events:** FSRS module.
- **UI:** Cap settings; session-end state.
- **Repo placement:** Settings; study.
- **Dependencies:** DBT-001, FCS-001, VCB-001.
- **Acceptance:**
  - [ ] Projection math (unit test).
  - [ ] Carry-over visible (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DBT-004 Return-after-absence flow

- **Parent / sub-features:** DBT-001.
- **What it does:** after a learner-set absence threshold, the first session back opens with a backlog triage screen instead of the raw count.
- **Rules and edge cases:**
  1. The threshold is learner-set (default 7 days `proposal`), shown in settings.
  2. The triage offers: start with oldest, start weakest-first, or reschedule-oldest with the FSRS consequence stated.
  3. Rescheduling uses FSRS semantics (verified fsrs.ts) and never resets progress; the copy says exactly what changes.
  4. The triage shows once per return, dismissible.
  5. Planned breaks (STK-002) suppress the triage, stated.
- **Data:** Absence threshold pref; triage-shown flags.
- **API and events:** FSRS module; streaks module.
- **UI:** Triage screen.
- **Repo placement:** Study.
- **Dependencies:** DBT-002, DBT-003, STK-002.
- **Acceptance:**
  - [ ] Triage once per return (UI test).
  - [ ] Reschedule semantics (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (fsrs, streaks verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DBT-005 Backlog honesty in stats

- **Parent / sub-features:** DBT-001.
- **What it does:** statistics never hide backlog: forecast charts include overdue cards in their projections, labeled.
- **Rules and edge cases:**
  1. The forecast chart marks the overdue portion distinctly.
  2. Streak and goal surfaces never net backlog against surplus.
  3. The weekly report (verified weekly.ts) includes a backlog line with trend.
  4. Export data carries the same backlog definition (DBT-001).
  5. No surface rounds backlog to zero; zero means zero.
- **Data:** None beyond computed values.
- **API and events:** FSRS module; weekly report.
- **UI:** Stats surfaces.
- **Repo placement:** Stats; reports.
- **Dependencies:** ANL-001, DBT-001, WKR-001.
- **Acceptance:**
  - [ ] Overdue marked in forecast (UI test).
  - [ ] Weekly report line (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (fsrs, weekly verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
