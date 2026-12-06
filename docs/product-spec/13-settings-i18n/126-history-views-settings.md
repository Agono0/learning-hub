# 13.126 History views settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HST-001, HST-002, HST-003, HST-004, HST-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HST-001 Unified activity history

- **Parent / sub-features:** ANL-001.
- **What it does:** one history view lists study sessions, reviews, exams and edits chronologically with per-type filters.
- **Rules and edge cases:**
  1. Each row shows type, title, time and outcome summary.
  2. Filters combine (type, date range, deck or exam) and persist per session only.
  3. The view states its data is local-first and complete only for synced devices' merged history.
  4. Rows link their detail surfaces.
  5. The view renders offline.
- **Data:** Computed from history rows.
- **API and events:** Local; sync engine.
- **UI:** History view.
- **Repo placement:** Stats; settings.
- **Dependencies:** ANL-001, ARE-187, DBT-001.
- **Acceptance:**
  - [ ] Filter combination (UI test).
  - [ ] Offline render (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (streaks, fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HST-002 History retention for display

- **Parent / sub-features:** HST-001.
- **What it does:** display retention (how far back views render) configures separately from data retention; defaults show all local data.
- **Rules and edge cases:**
  1. The setting states display window does not delete data.
  2. Options (30 days, 90 days, 1 year, all) list with counts of hidden items previewed.
  3. Analytics computations always use full data regardless of display window, stated.
  4. The setting syncs per account.
  5. The stats screens label when a display window is active.
- **Data:** Display window pref.
- **API and events:** Local.
- **UI:** Retention display settings.
- **Repo placement:** Settings; stats.
- **Dependencies:** ANL-001, HST-001.
- **Acceptance:**
  - [ ] Preview counts accurate (unit test).
  - [ ] Active window labeled (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HST-003 History editing and annotation

- **Parent / sub-features:** HST-001.
- **What it does:** learners annotate history rows (session notes) and hide rows from default views; neither alters underlying records.
- **Rules and edge cases:**
  1. Annotations render with the row and search (SRH block) covers them.
  2. Hidden rows list under a filter with counts, restorable.
  3. The docs state records themselves are append-only; display controls never rewrite history.
  4. Exam rows (ARE-187) cannot hide from dispute-relevant views, stated.
  5. Annotations sync; hidden state syncs per account.
- **Data:** Annotation rows; hidden flags.
- **API and events:** Local; sync engine.
- **UI:** History row actions.
- **Repo placement:** Stats.
- **Dependencies:** ARE-187, HST-001, JRN-001, SRH-001.
- **Acceptance:**
  - [ ] Append-only integrity (unit test).
  - [ ] Exam rows unhidden in disputes (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HST-004 History export

- **Parent / sub-features:** HST-001.
- **What it does:** history exports per type with date ranges, in the standard export formats, with contents listed before generating.
- **Rules and edge cases:**
  1. The export includes annotations and marks hidden rows as hidden, stated.
  2. Exam history export follows ARE-476 conventions.
  3. The export states its completeness relative to sync state.
  4. Large exports chunk with progress (MMC block conventions).
  5. Exports never include other learners' workspace data beyond what the learner's own views show.
- **Data:** Export files.
- **API and events:** Export paths.
- **UI:** History export flow.
- **Repo placement:** Settings; stats; data.
- **Dependencies:** ARE-476, HST-001, MMC-001, RWS-004.
- **Acceptance:**
  - [ ] Contents list accurate (unit test).
  - [ ] Completeness statement (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HST-005 History and account deletion

- **Parent / sub-features:** HST-001.
- **What it does:** the account deletion flow (PRV lane owns it) states what happens to history: local history deletes with the account, exports remain the learner's responsibility.
- **Rules and edge cases:**
  1. The deletion summary lists history types with counts.
  2. The flow offers HST-004 export first, stated as optional.
  3. Workspace-held records (teacher-side results) state their separate retention (ARE-479).
  4. The copy distinguishes local deletion from workspace records plainly.
  5. The summary exists in both locales.
- **Data:** None.
- **API and events:** Account routes.
- **UI:** Deletion summary.
- **Repo placement:** Settings; account-adjacent.
- **Dependencies:** ARE-479, HST-001, HST-004.
- **Acceptance:**
  - [ ] Counts accurate (unit test).
  - [ ] Distinction stated (copy check).
- **Test plan:** Unit; copy check.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
