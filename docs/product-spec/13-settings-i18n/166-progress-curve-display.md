# 13.166 Progress curve display preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CRV-001, CRV-002, CRV-003, CRV-004, CRV-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CRV block: how progress curves and trend lines render (smoothing, scales, point markers) on stats surfaces. Computation lives in `metrics.ts` and `insights.ts`; this file covers display. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CRV-001 Trend smoothing choice

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Charts.
- **What it does:** trend lines render raw points, a moving average, or both; the learner chooses per chart family.
- **Rules and edge cases:**
  1. Choices are raw, smoothed, or both; default both on dense charts, raw on sparse, documented.
  2. The smoothing window (7-point) states in the chart legend.
  3. Smoothing is display-only; underlying values never change, stated.
  4. The choice persists per device per chart family.
  5. Sparse charts (under the documented point threshold) always render raw with a note.
- **Data:** Per-device chart flags.
- **API and events:** Reads metrics outputs.
- **UI:** Smoothing chooser.
- **Repo placement:** Settings -> Stats -> Charts.
- **Dependencies:** MTR-001, MTR-003.
- **Acceptance:**
  - [ ] Sparse fallback (unit test).
  - [ ] Legend accuracy (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Legend labels localize.

### CRV-002 Axis scale choices

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Charts.
- **What it does:** value axes offer auto or zero-based scaling per chart family; the rule against misleading truncation documents.
- **Rules and edge cases:**
  1. Auto scale marks its range on the axis; zero-based is the default for rate metrics, documented.
  2. The axis always labels its minimum and maximum, whichever mode.
  3. The choice persists per device per family.
  4. Exports render with the same scale and labels, stated.
  5. The docs state truncation is allowed only with explicit axis labels, never hidden.
- **Data:** Per-device scale flags.
- **API and events:** Rendering layer.
- **UI:** Scale chooser.
- **Repo placement:** Settings -> Stats -> Charts.
- **Dependencies:** CRV-001, MTR-002.
- **Acceptance:**
  - [ ] Axis labeling (UI test).
  - [ ] Export parity (visual check).
- **Test plan:** UI; visual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Axis numerals follow SET-013.

### CRV-003 Point markers and annotations

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Charts.
- **What it does:** charts can mark events on the curve (exam dates, goal changes); the learner chooses which event types render.
- **Rules and edge cases:**
  1. Event types toggle: exams, goals, streak milestones; defaults all on.
  2. Markers render as labeled points with details on focus or tap.
  3. Marker data comes from the learner's own records; no external events, stated.
  4. The choice persists per device.
  5. Markers meet non-color-encoding rules (ACC): shape plus label, never color alone.
- **Data:** Per-device marker flags.
- **API and events:** Reads records for marker positions.
- **UI:** Marker toggles.
- **Repo placement:** Settings -> Stats -> Charts.
- **Dependencies:** ACC-004, CRV-001, GAM-003.
- **Acceptance:**
  - [ ] Non-color encoding (UI test).
  - [ ] Own-records sourcing (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker labels localize.

### CRV-004 Chart interaction and inspection

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Charts.
- **What it does:** the learner chooses how point inspection works: tap-and-hold scrubber, tap-to-pin, or both; keyboard inspection always exists.
- **Rules and edge cases:**
  1. Inspection shows exact values with units and dates, formatted per FMT and DTM rules.
  2. Keyboard inspection moves point to point with arrow keys and reads values, per ACC-002.
  3. The choice persists per device.
  4. Inspection values always render raw, never smoothed, with the raw marker, documented.
  5. The docs state inspection is the accessible alternative to visual reading.
- **Data:** Per-device interaction flags.
- **API and events:** Rendering layer.
- **UI:** Interaction chooser.
- **Repo placement:** Settings -> Stats -> Charts.
- **Dependencies:** ACC-002, CRV-001, KBD-004.
- **Acceptance:**
  - [ ] Keyboard inspection (manual scripted pass).
  - [ ] Raw-value rule (UI test).
- **Test plan:** Manual; UI.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Values format per locale.

### CRV-005 Empty and single-point states

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Charts.
- **What it does:** charts define their sparse-data states: empty renders a guidance card; a single point renders the point with a not-enough-data note, never a fake flat line.
- **Rules and edge cases:**
  1. The guidance card states what the chart will show and the first action, one line each (BRD-004 pattern).
  2. Single-point charts label the point and state the chart needs more data, plainly.
  3. No interpolation or placeholder curves ever render, stated as invariant.
  4. The states localize and render in exports equally.
  5. A UI test covers empty, single, and sparse thresholds.
- **Data:** None.
- **API and events:** Rendering layer.
- **UI:** Sparse states.
- **Repo placement:** Stats surfaces.
- **Dependencies:** BRD-004, CRV-001.
- **Acceptance:**
  - [ ] No fake lines (code review check).
  - [ ] State coverage (UI tests).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
