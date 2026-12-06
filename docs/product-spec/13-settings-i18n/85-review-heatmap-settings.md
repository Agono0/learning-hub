# 13.85 Review heatmap settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HMP-001, HMP-002, HMP-003, HMP-004, HMP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HMP-001 Heatmap metric choice

- **Parent / sub-features:** INS-001.
- **What it does:** the activity heatmap shows reviews, minutes, or new cards per day; the learner picks the metric.
- **Rules and edge cases:**
  1. The metric applies to home, stats and shared images consistently.
  2. The legend states the metric and its scale computation (quartile buckets, `proposal`).
  3. Days with no activity render as empty, never as zero-colored buckets.
  4. The choice syncs per account.
  5. The heatmap recomputes live from local data.
- **Data:** Metric enum in settings store.
- **API and events:** Metrics module.
- **UI:** Metric picker; heatmap.
- **Repo placement:** Stats; settings; home.
- **Dependencies:** ANL-001, INS-001.
- **Acceptance:**
  - [ ] Buckets match quartile math (unit test).
  - [ ] Empty days unbucketed (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (metrics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Legend strings are catalog entries.

### HMP-002 Heatmap range and week layout

- **Parent / sub-features:** HMP-001.
- **What it does:** the heatmap shows 3, 6 or 12 months, with weeks starting on the learner's week-start setting (CAL block).
- **Rules and edge cases:**
  1. The layout follows the calendar setting, including Hijri month markers where enabled (ARE-333).
  2. Month labels localize and abbreviate per locale rules.
  3. The range defaults to 6 months.
  4. Scrolling the heatmap lazy-loads older data within the retention window (ANL-002).
  5. The view respects the DSH-005 render budget.
- **Data:** Range enum in settings store.
- **API and events:** Metrics module.
- **UI:** Range picker.
- **Repo placement:** Stats; settings.
- **Dependencies:** ANL-002, ARE-333, CAL-001, DSH-005, HMP-001.
- **Acceptance:**
  - [ ] Week layout matches CAL setting (unit test).
  - [ ] Budget met on fixture year (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Repo code (metrics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize.

### HMP-003 Day detail popover

- **Parent / sub-features:** HMP-001.
- **What it does:** tapping a heatmap day opens its detail: counts, session list, and a link to that day's journal entries (JRN-004).
- **Rules and edge cases:**
  1. The popover shows real counts with the metric named.
  2. Session entries link their summaries.
  3. Journal links render only where the learner opted into journal linking.
  4. The popover is keyboard and screen reader operable (ACC block).
  5. The popover renders offline.
- **Data:** Computed from metric rows.
- **API and events:** Metrics module; journal module.
- **UI:** Day popover.
- **Repo placement:** Stats.
- **Dependencies:** ACC-001, HMP-001, JRN-004.
- **Acceptance:**
  - [ ] Counts match data (unit test).
  - [ ] Popover operable by keyboard (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Repo code (metrics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Dates render per calendar settings.

### HMP-004 Heatmap color scale accessibility

- **Parent / sub-features:** HMP-001.
- **What it does:** the heatmap scale uses the theme's accessible sequence and gains cell outlines under the color-vision setting (CVS block).
- **Rules and edge cases:**
  1. The scale passes contrast checks between adjacent buckets (verified contrastRatio usage).
  2. Under CVS-001, cells carry outline intensity as a second channel.
  3. The legend always shows bucket ranges numerically.
  4. The scale never uses red-green opposition.
  5. Custom themes (THB block) map the scale to their tokens automatically.
- **Data:** Token mapping.
- **API and events:** Local rendering.
- **UI:** Heatmap; legend.
- **Repo placement:** Stats.
- **Dependencies:** CVS-001, HMP-001, THB-001, THM-001.
- **Acceptance:**
  - [ ] Adjacent bucket contrast passes (CI test).
  - [ ] Numeric legend present (UI test).
- **Test plan:** CI; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction-neutral.

### HMP-005 Heatmap sharing honesty

- **Parent / sub-features:** HMP-001.
- **What it does:** sharing the heatmap as an image follows SHS rules and includes the metric name, range and generated-date on the image.
- **Rules and edge cases:**
  1. The image states it is self-reported activity, per the ARE-328 pattern.
  2. The date range and metric render on the image itself.
  3. Streak freeze days or paused periods render as gaps, not filled days.
  4. The image renders in the learner's locale, RTL included.
  5. The share uses the platform sheet only.
- **Data:** Local image render.
- **API and events:** Platform share sheet.
- **UI:** Share preview.
- **Repo placement:** Stats.
- **Dependencies:** ARE-328, HMP-001, SHS-005.
- **Acceptance:**
  - [ ] Image carries metric and range (unit test).
  - [ ] Gaps render honestly (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Image localizes fully.
