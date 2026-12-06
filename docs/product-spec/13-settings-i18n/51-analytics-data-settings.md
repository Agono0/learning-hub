# 13.51 Analytics and usage-data settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ANL-001, ANL-002, ANL-003, ANL-004, ANL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ANL-001 Local-only analytics guarantee

- **Parent / sub-features:** PER-006.
- **What it does:** usage analytics are computed on device from local data; the setting states this and lists every computed metric.
- **Rules and edge cases:**
  1. The metric list generates from the metrics module's registry (verified `metrics.ts`), so it cannot drift.
  2. No analytics leave the device; the privacy dashboard states this in its analytics row.
  3. Aggregates shown to teachers in workspaces come only from explicitly shared exam data (ARE-289 scope), never from this analytics store.
  4. The list names each metric's data source.
- **Data:** Local metric rows.
- **API and events:** Metrics module.
- **UI:** Analytics list.
- **Repo placement:** Settings; privacy.
- **Dependencies:** ARE-289, PER-006.
- **Acceptance:**
  - [ ] Registry and listed metrics match (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (metrics verified).
- **Baseline:** [~] local metrics exist; [ ] statement surface.
- **Arabic and RTL:** Metric names are catalog entries.

### ANL-002 Analytics data retention window

- **Parent / sub-features:** ANL-001.
- **What it does:** the learner picks how long daily metric rows are kept: 90 days, 1 year, or forever (`proposal` options).
- **Rules and edge cases:**
  1. Older rows roll up into monthly aggregates before deletion, so long-term charts survive.
  2. The rollup keeps only aggregates, never per-day detail.
  3. Changing the window applies going forward; existing older rows are offered for cleanup in one action with counts.
  4. Forever is the default and the screen says data stays on device.
- **Data:** Retention enum in settings store; rollup rows.
- **API and events:** Metrics module.
- **UI:** Retention picker; cleanup action.
- **Repo placement:** Settings; privacy.
- **Dependencies:** ANL-001.
- **Acceptance:**
  - [x] Rollup preserves monthly totals exactly (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ANL-003 Insights opt-out per insight type

- **Parent / sub-features:** ANL-001.
- **What it does:** each insight type (verified `insights.ts` kinds) can be turned off individually without losing the underlying metrics.
- **Rules and edge cases:**
  1. Turning off an insight type hides it everywhere: home, stats, weekly report.
  2. The metric behind it keeps recording unless its retention says otherwise.
  3. A hidden insight never reappears after updates that rename it; the mapping is by stable id.
  4. All-insights-off is one toggle that expands to the per-type list.
- **Data:** Per-type flags in settings store.
- **API and events:** Insights module.
- **UI:** Per-type toggles.
- **Repo placement:** Settings; stats.
- **Dependencies:** ANL-001, INS-001.
- **Acceptance:**
  - [ ] Disabled insight types absent from weekly report (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (insights verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Insight names are catalog entries.

### ANL-004 Export analytics data

- **Parent / sub-features:** ANL-001.
- **What it does:** the learner exports raw metric rows as CSV or JSON from the same screen that lists them.
- **Rules and edge cases:**
  1. The export covers exactly the metrics listed in ANL-001, no hidden extras.
  2. Date range selection is required, defaulting to all data.
  3. Numbers export in machine form (Latin digits, dot decimal) with a header note.
  4. Export works offline.
- **Data:** Export rendering.
- **API and events:** Export route.
- **UI:** Export action; range picker.
- **Repo placement:** Settings; privacy.
- **Dependencies:** ANL-001, ANL-002.
- **Acceptance:**
  - [ ] Exported rows equal stored rows for the range (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Header note is a catalog entry.

### ANL-005 Delete analytics data

- **Parent / sub-features:** ANL-001.
- **What it does:** one action deletes all metric and insight rows, with a count preview and an export offer first.
- **Rules and edge cases:**
  1. The preview shows row counts by metric type before confirming.
  2. Deletion excludes streak and schedule data; the screen says exactly what is not deleted.
  3. The action is logged in the audit trail where accounts sync (ARE-170 pattern).
  4. After deletion the metrics list shows its empty state, not zeros presented as data.
- **Data:** None after deletion.
- **API and events:** Metrics module.
- **UI:** Delete flow.
- **Repo placement:** Settings; privacy.
- **Dependencies:** ANL-001, ARE-170.
- **Acceptance:**
  - [ ] Post-delete metric tables are empty (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
