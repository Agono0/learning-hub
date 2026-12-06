# 13.79 Daily planning settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DLY-001, DLY-002, DLY-003, DLY-004, DLY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DLY-001 Today view composition

- **Parent / sub-features:** DSH-001.
- **What it does:** a today view combines due reviews, planned tasks and scheduled mocks (ARE-382) in one list the learner configures.
- **Rules and edge cases:**
  1. Each source toggles and reorders; at least one stays on.
  2. The view separates time-bound items from anytime items visually.
  3. Counts per source show in the section headers.
  4. The view respects the performance budget (DSH-005).
  5. Choices sync per account.
- **Data:** View config in settings store.
- **API and events:** Tasks module; review module.
- **UI:** Today view.
- **Repo placement:** Home; planning.
- **Dependencies:** ARE-382, DSH-001, DSH-005.
- **Acceptance:**
  - [ ] Toggle updates sections (UI test).
  - [ ] Budget met on fixture day (CI test).
- **Test plan:** UI; CI.
- **Sources:** Repo code (tasks verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DLY-002 Planning horizon for suggestions

- **Parent / sub-features:** DLY-001.
- **What it does:** study suggestions look ahead 3, 7 or 14 days (`proposal` options), using the FSRS forecast (verified) for due load.
- **Rules and edge cases:**
  1. The horizon shows in the planning header as a date range.
  2. Suggestions state their basis (forecast due counts) in a one-line note.
  3. The horizon affects suggestions only; actual due computation never changes.
  4. Weekend and holiday settings (ARE-335 block) apply to suggestions per their toggles.
  5. The choice syncs per account.
- **Data:** Horizon enum in settings store.
- **API and events:** FSRS module; planning.
- **UI:** Horizon picker.
- **Repo placement:** Settings; planning.
- **Dependencies:** ARE-335, DLY-001, RDS-005.
- **Acceptance:**
  - [ ] Forecast basis note present (UI test).
  - [ ] Due computation unaffected (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ranges localize.

### DLY-003 Task and review conflict display

- **Parent / sub-features:** DLY-001.
- **What it does:** when planned tasks collide with heavy review forecasts, the today view notes the load without auto-rescheduling anything.
- **Rules and edge cases:**
  1. The note shows the numbers (tasks planned, reviews forecast) and links reschedule actions.
  2. The learner chooses what moves; nothing moves itself.
  3. The note dismisses per day and never blocks the view.
  4. Heavy-day thresholds are learner-set (light, normal, heavy bands) with defaults from the learner's history.
  5. The bands recalibrate monthly from actuals, locally.
- **Data:** Band rows in settings store.
- **API and events:** Planning module.
- **UI:** Load note.
- **Repo placement:** Planning.
- **Dependencies:** DLY-001, DLY-002.
- **Acceptance:**
  - [ ] Note shows real numbers (unit test).
  - [ ] No auto-reschedule path (code review).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DLY-004 Evening review-of-the-day

- **Parent / sub-features:** DLY-001.
- **What it does:** an optional end-of-day check shows what got done versus planned, at a learner-set time, once.
- **Rules and edge cases:**
  1. The check is a single card, not a flow; dismissing it ends it for the day.
  2. It shows facts only: counts done, counts moved, no evaluation language.
  3. The time respects quiet hours (NCH-002); a quiet-hours collision shows it on next open instead.
  4. The card links the journal debrief template (JRN-001) as an optional action.
  5. The feature is off by default.
- **Data:** Check state rows.
- **API and events:** Planning module; notification routes.
- **UI:** Evening card.
- **Repo placement:** Home; planning.
- **Dependencies:** DLY-001, JRN-001, NCH-002.
- **Acceptance:**
  - [ ] Once-per-day display (unit test).
  - [ ] Facts-only copy (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### DLY-005 Planning data retention

- **Parent / sub-features:** DLY-001.
- **What it does:** completed plan items roll up after 90 days (`proposal`) into counts, keeping no per-item detail, aligned with ANL-002.
- **Rules and edge cases:**
  1. The rollup keeps per-day counts only.
  2. The retention setting lists planning data among what it covers (ANL-002 screen).
  3. Export of plan history follows ANL-004 rules.
  4. Deletion follows ANL-005 rules.
  5. The screen states the retention plainly in planning settings too.
- **Data:** Rollup rows.
- **API and events:** Planning module; metrics.
- **UI:** Retention notes.
- **Repo placement:** Settings; planning; privacy.
- **Dependencies:** ANL-002, ANL-004, ANL-005, DLY-001.
- **Acceptance:**
  - [ ] Rollup after threshold (unit test).
  - [ ] Export matches retained data (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
