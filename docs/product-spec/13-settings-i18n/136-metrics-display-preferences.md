# 13.136 Metrics display preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MTR-001, MTR-002, MTR-003, MTR-004, MTR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MTR block: how metrics render in settings surfaces (units, precision, comparison windows), as display preferences only. Every entry follows the entry template. Analytics computation lives in `insights.ts` and `metrics.ts` (metrics.ts ships no settings anchors); these entries govern only presentation choices that read those modules' outputs.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MTR-001 Study-time display units

- **Parent / sub-features:** Parent surface: Settings -> Stats.
- **What it does:** the learner chooses how study time displays: hours-and-minutes or decimal hours, with minutes for short durations.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to hours-and-minutes.
  2. Durations under one hour render as minutes regardless of the choice.
  3. The choice applies to stats surfaces, not to live session timers (those always show clock time).
  4. The toggle takes effect without restart.
  5. The docs state the choice is display-only; stored durations never change.
- **Data:** A per-device display flag.
- **API and events:** Reads study-session durations; no writes to data.
- **UI:** Units chooser.
- **Repo placement:** Settings -> Stats.
- **Dependencies:** ANL-003, DSH-001.
- **Acceptance:**
  - [ ] Sub-hour override (unit test).
  - [ ] No data rewrite (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic numerals follow SET-013.

### MTR-002 Decimal precision for rates

- **Parent / sub-features:** Parent surface: Settings -> Stats.
- **What it does:** the learner chooses the displayed precision for rate metrics (retention, accuracy): whole percents or one decimal.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to whole percents.
  2. Rates under 1 percent display as '<1%' regardless of the choice, stated.
  3. The choice applies wherever rates render, including exports rendered as documents.
  4. Stored values keep full precision; rounding is display-only.
  5. Rounding follows the formatter's standard rounding, stated.
- **Data:** A per-device display flag.
- **API and events:** Reads `metrics.ts` outputs.
- **UI:** Precision chooser.
- **Repo placement:** Settings -> Stats.
- **Dependencies:** FMT-002, MTR-001.
- **Acceptance:**
  - [ ] Under-one-percent rendering (unit test).
  - [ ] Display-only rounding (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic numerals follow SET-013.

### MTR-003 Comparison window default

- **Parent / sub-features:** Parent surface: Settings -> Stats.
- **What it does:** the learner chooses the default comparison window for trend displays (previous week, month or period), per surface where supported.
- **Rules and edge cases:**
  1. The default applies on first render of each stats surface; in-session changes persist per surface.
  2. Surfaces list which windows they support; unsupported windows never appear in the chooser.
  3. The choice is per device.
  4. Empty comparison windows render the empty state, never interpolated values.
  5. The docs state comparisons are descriptive, not scored judgments.
- **Data:** Per-surface window flags.
- **API and events:** Reads `insights.ts` surfaces.
- **UI:** Comparison choosers.
- **Repo placement:** Settings -> Stats; stats surfaces.
- **Dependencies:** ANL-004, MTR-001.
- **Acceptance:**
  - [ ] Supported-window filtering (UI test).
  - [ ] Empty state (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MTR-004 Streak display format

- **Parent / sub-features:** Parent surface: Settings -> Stats.
- **What it does:** the learner chooses how streaks display: current streak only, or current plus longest, per stats surfaces.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to current only.
  2. Longest streak displays with its date range on hover or long-press.
  3. The choice applies wherever streaks render, including widgets (WGT block).
  4. Frozen streaks render their frozen state regardless of the choice (FRO block).
  5. The toggle takes effect without restart.
- **Data:** A per-device display flag.
- **API and events:** Reads `streaks.ts` outputs.
- **UI:** Streak display chooser.
- **Repo placement:** Settings -> Stats.
- **Dependencies:** FRO-001, MTR-001, WGT-001.
- **Acceptance:**
  - [ ] Date-range reveal (UI test).
  - [ ] Frozen state preserved (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### MTR-005 Forecast chart density

- **Parent / sub-features:** Parent surface: Settings -> Stats.
- **What it does:** the learner chooses the density of forecast charts (due-load forecasts): compact or detailed.
- **Rules and edge cases:**
  1. Compact renders weekly buckets; detailed renders daily points.
  2. The choice is per device, defaulting to compact.
  3. Charts label their bucket size in the visible chrome (ARE-173 pattern).
  4. The choice applies to forecast surfaces only, not history charts.
  5. The toggle takes effect without restart.
- **Data:** A per-device display flag.
- **API and events:** Reads `fsrs.ts` `forecastNext30Days` output.
- **UI:** Density chooser.
- **Repo placement:** Settings -> Stats.
- **Dependencies:** ARE-173, MTR-001, RDR-005.
- **Acceptance:**
  - [ ] Bucket labeling (UI test).
  - [ ] Forecast-only scope (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic labels localize.
