# 13.400 Chart legend position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SGC-002, SGC-003, SGC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SGC block: where chart legends sit. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SGC-002 Side

- **Parent / sub-features:** Settings -> Interface -> Chart legends
- **What it does:** the beside position follows the reading direction.
- **Rules and edge cases:**
  1. Side mirrors, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Small screens fall back to below, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Side behavior (unit tests).
  - [ ] Side display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Side mirrors.

### SGC-003 Order

- **Parent / sub-features:** Settings -> Interface -> Chart legends
- **What it does:** legend order matches the chart.
- **Rules and edge cases:**
  1. Order follows the reading direction for horizontal charts, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Keyboard order matches, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Order behavior (unit tests).
  - [ ] Order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order mirrors.

### SGC-004 Interaction

- **Parent / sub-features:** Settings -> Interface -> Chart legends
- **What it does:** legend items can hide series.
- **Rules and edge cases:**
  1. A toggle has a text name, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Reset shows all, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Interaction behavior (unit tests).
  - [ ] Interaction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
