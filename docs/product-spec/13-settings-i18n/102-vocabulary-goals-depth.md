# 13.102 Vocabulary goals depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VCB-001, VCB-002, VCB-003, VCB-004, VCB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VCB-001 Goal definition model

- **Parent / sub-features:** GAM-001.
- **What it does:** vocabulary goals define as new-cards-per-day or reviews-per-day per deck or per language, with a weekly view.
- **Rules and edge cases:**
  1. Goals attach to a deck, a language, or the whole account, one active goal per scope.
  2. The goal screen shows current pace against the goal with FSRS forecast data (verified forecastNext30Days).
  3. Goal changes apply from the next day boundary, stated in the UI.
  4. Goals never block study; overshooting shows as surplus, not noise.
  5. Goals sync per account.
- **Data:** Goal rows per scope.
- **API and events:** FSRS module; streaks module.
- **UI:** Goal editor.
- **Repo placement:** Settings; study; stats.
- **Dependencies:** ANL-001, GAM-001, STK-001.
- **Acceptance:**
  - [ ] Pace computation correct (unit test).
  - [ ] Scope uniqueness enforced (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (fsrs, streaks verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VCB-002 Goal pace notifications

- **Parent / sub-features:** VCB-001.
- **What it does:** pace notifications fire at learner-chosen marks (behind, on-track, surplus) through the notification system.
- **Rules and edge cases:**
  1. Each mark is independently toggleable; defaults are behind-only, stated.
  2. Notifications respect quiet hours (NTF block) and never interrupt exams.
  3. The copy states the exact numbers (for example, 12 of 20 new cards today).
  4. Weekly summaries aggregate per the weekly report conventions (verified weekly.ts).
  5. Disabling goals stops all pace notifications immediately.
- **Data:** Notification prefs per mark.
- **API and events:** Streaks module; notifications.
- **UI:** Pace notification settings.
- **Repo placement:** Settings; notifications; study.
- **Dependencies:** NTF-001, RMD-001, VCB-001.
- **Acceptance:**
  - [ ] Mark toggles honored (unit test).
  - [ ] Quiet hours respected (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (weekly verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers localize per RTL-003.

### VCB-003 Goal history and adjustment

- **Parent / sub-features:** VCB-001.
- **What it does:** goal history shows past goals with hit rates; adjusting a goal shows the historical hit rate for context.
- **Rules and edge cases:**
  1. History keeps ended goals with their periods and outcomes.
  2. The adjustment screen suggests a range from recent actual pace, labeled as a suggestion.
  3. Ending a goal keeps its history row; deleting history follows ANL-005 rules.
  4. History renders in the stats screens, not only settings.
  5. No goal history appears in shared surfaces; it is private.
- **Data:** Goal history rows.
- **API and events:** FSRS module; analytics.
- **UI:** Goal history views.
- **Repo placement:** Settings; stats.
- **Dependencies:** ANL-004, ANL-005, VCB-001.
- **Acceptance:**
  - [ ] History retained after end (unit test).
  - [ ] Privacy in shared surfaces (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VCB-004 Exam-prep goal coupling

- **Parent / sub-features:** VCB-001.
- **What it does:** exam-prep plans (verified exam-prep module) surface their daily card targets beside vocabulary goals with a combined daily view.
- **Rules and edge cases:**
  1. The combined view shows prep target plus personal goal with a single total.
  2. Conflicts (total beyond learner-set daily cap) warn with both numbers.
  3. The daily cap is learner-set in settings, defaulting from recent actual pace plus headroom, labeled as such.
  4. Prep targets come from the verified plan math (PREP_DEFAULTS); the view never recomputes them.
  5. Dismissing the warning is remembered per plan.
- **Data:** Cap config; combined view state.
- **API and events:** Exam-prep module; FSRS module.
- **UI:** Combined daily view.
- **Repo placement:** Study; stats; settings.
- **Dependencies:** ARE-071, VCB-001, VCB-002.
- **Acceptance:**
  - [ ] Total math correct (unit test).
  - [ ] Warning shows both numbers (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (exam-prep verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VCB-005 Goal honesty rules

- **Parent / sub-features:** VCB-001.
- **What it does:** goals never game themselves: skipped days show as missed, streak language stays factual, and surplus never inflates streaks.
- **Rules and edge cases:**
  1. Missed days render as missed in every view; no retroactive forgiveness exists except learner-marked planned breaks.
  2. Planned breaks (STK-002 rules) show as breaks, not as success.
  3. Surplus counts toward the day's total only; it never banks into future days unless the goal type says so, stated.
  4. Goal copy avoids guilt framing; wording review is part of the copy checklist (I18N block).
  5. Stats pages show goal lines as reference marks, never as grades.
- **Data:** None beyond VCB-001 rows.
- **API and events:** Streaks module.
- **UI:** Goal surfaces copy.
- **Repo placement:** Study; stats.
- **Dependencies:** I18N-001, STK-002, VCB-001.
- **Acceptance:**
  - [ ] Break rendering (UI test).
  - [ ] No guilt wording (copy review).
- **Test plan:** UI; copy review.
- **Sources:** Repo code (streaks verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic copy follows the same wording rules.
