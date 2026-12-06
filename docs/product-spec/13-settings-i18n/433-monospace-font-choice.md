# 13.433 Monospace font choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MCH-002, MCH-003, MCH-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MCH block: which font code and numbers in tables use. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MCH-002 Clarity

- **Parent / sub-features:** Settings -> Reading -> Code font
- **What it does:** similar characters stay distinct.
- **Rules and edge cases:**
  1. Zero and the letter O differ, tested.
  2. One and the letter l differ, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCH-003 Arabic in code

- **Parent / sub-features:** Settings -> Reading -> Code font
- **What it does:** Arabic inside code keeps its order.
- **Rules and edge cases:**
  1. Isolation marks are used, tested.
  2. Tests cover each, tested.
  3. Copy keeps the order, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic in code behavior (unit tests).
  - [ ] Arabic in code display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order is kept.

### MCH-004 Size

- **Parent / sub-features:** Settings -> Reading -> Code font
- **What it does:** code size follows the text size setting.
- **Rules and edge cases:**
  1. A separate scale is available, tested.
  2. Tests cover each, tested.
  3. Zoom keeps it usable, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
