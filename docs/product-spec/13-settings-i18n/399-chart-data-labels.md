# 13.399 Chart data labels (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RFB-002, RFB-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RFB block: whether values are written on charts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RFB-002 Values

- **Parent / sub-features:** Settings -> Interface -> Chart labels
- **What it does:** values are plain text.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Units are named, tested.
  3. Tests cover each, tested.
  4. Rounding is stated, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Values behavior (unit tests).
  - [ ] Values display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### RFB-003 Overlap

- **Parent / sub-features:** Settings -> Interface -> Chart labels
- **What it does:** labels never overlap.
- **Rules and edge cases:**
  1. Crowded labels move to a list, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Zoom keeps them usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; charts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Overlap behavior (unit tests).
  - [ ] Overlap display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
