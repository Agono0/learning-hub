# 13.75 Color vision settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CVS-001, CVS-002, CVS-003, CVS-004, CVS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CVS-001 Color-vision-safe semantic palette

- **Parent / sub-features:** ACC-001.
- **What it does:** a toggle swaps semantic colors (correct, wrong, due) to a color-vision-safe set and adds shape markers everywhere color carries meaning.
- **Rules and edge cases:**
  1. The swap covers every surface: review, stats, exams, charts; a surface audit test lists covered screens.
  2. Shape markers (check, cross, dot) accompany colors even in the default palette; the toggle strengthens, not enables, markers.
  3. The safe set is verified against common color-vision deficiencies with the contrastRatio tooling plus a simulated render check.
  4. The toggle previews on a chart and a review card before applying.
  5. The setting syncs per account.
- **Data:** Palette flag in settings store.
- **API and events:** Local rendering.
- **UI:** Toggle; preview.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** ACC-001, THM-001.
- **Acceptance:**
  - [ ] Audit lists all semantic-color surfaces (CI test).
  - [ ] Simulated render keeps states distinguishable (CI test).
- **Test plan:** CI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Markers are direction-neutral.

### CVS-002 Chart pattern fills

- **Parent / sub-features:** CVS-001.
- **What it does:** charts use pattern fills or direct labels in addition to color, always, not only under CVS-001.
- **Rules and edge cases:**
  1. Every chart type (histogram ARE-309, trends ARE-311, radar ARE-310) has a labeled legend independent of color.
  2. Patterns render crisply at small sizes; a minimum segment size falls back to a table.
  3. Chart exports (ARE-313, SHS block) keep patterns in the image.
  4. Tooltips and spoken descriptions (ACC block) state values, not colors.
  5. The rule has no toggle; it is the design baseline.
- **Data:** None.
- **API and events:** Local rendering.
- **UI:** Charts.
- **Repo placement:** Stats; exams; widgets.
- **Dependencies:** ARE-309, ARE-310, ARE-311, ARE-313, CVS-001.
- **Acceptance:**
  - [ ] Every chart legend readable without color (manual check).
  - [ ] Small charts fall back to tables (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize and mirror.

### CVS-003 Custom theme color-vision check

- **Parent / sub-features:** CVS-001.
- **What it does:** the theme builder (THB block) adds a color-vision simulation to its contrast report (THB-002), flagging pairs that collapse.
- **Rules and edge cases:**
  1. The simulation covers the common deficiency types and names them in plain language.
  2. Collapsing semantic pairs block saving, like AA failures.
  3. The report lists which simulation failed per pair.
  4. The check runs on the same verified color pipeline; simulation matrices are data, marked `proposal` pending expert review.
  5. Suggestions offer the nearest safe token from the palette.
- **Data:** Simulation data in theme rows.
- **API and events:** Design tokens module.
- **UI:** Report section.
- **Repo placement:** Settings; appearance; accessibility.
- **Dependencies:** CVS-001, THB-001, THB-002.
- **Acceptance:**
  - [ ] Collapsing pair blocks save (unit test).
  - [ ] Suggestion is a palette token (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (design tokens verified); simulation data [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CVS-004 Focus and selection indicators

- **Parent / sub-features:** CVS-001.
- **What it does:** focus rings and selection states never rely on color alone: they use outline thickness and offset that survive any palette.
- **Rules and edge cases:**
  1. The indicator spec (thickness, offset) is fixed in tokens and tested against every shipped theme including customs (THB).
  2. High-contrast modes (ARE-323) thicken indicators further.
  3. The indicator test renders against worst-case background pairs.
  4. Selection in lists uses check marks plus background, per GST-003 legends.
  5. The rule has no toggle.
- **Data:** Token values.
- **API and events:** Local rendering.
- **UI:** Focus and selection.
- **Repo placement:** Global.
- **Dependencies:** ARE-323, CVS-001, GST-003, THB-001.
- **Acceptance:**
  - [ ] Indicators pass on all theme fixtures (CI test).
  - [ ] No color-only indicator exists (manual checklist).
- **Test plan:** CI; manual.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Applies in both directions.

### CVS-005 Color-vision self-check tool

- **Parent / sub-features:** CVS-001.
- **What it does:** accessibility settings include a self-check: sample screens with the current palette so the learner can confirm distinguishability themselves.
- **Rules and edge cases:**
  1. The tool states it is a personal check, not a diagnosis.
  2. Samples cover semantic colors, charts and focus indicators.
  3. A one-tap action applies the safe palette (CVS-001) from the tool.
  4. The tool works offline and needs no data.
  5. The tool links help for further reading (HLP block).
- **Data:** None.
- **API and events:** Local rendering.
- **UI:** Self-check screens.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** CVS-001, HLP-001.
- **Acceptance:**
  - [ ] All sample types present (UI test).
  - [ ] Safe palette applies from tool (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Samples include Arabic text on semantic colors.
