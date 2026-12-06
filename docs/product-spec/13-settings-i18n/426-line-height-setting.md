# 13.426 Line height setting (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DTX-002, DTX-003, DTX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DTX block: how much space sits between lines of text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DTX-002 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Line height
- **What it does:** Arabic text needs room for marks above and below letters.
- **Rules and edge cases:**
  1. Tight never clips marks, tested.
  2. Standard is tested with marks, tested.
  3. Tests cover each, tested.
  4. Preview uses Arabic and Latin text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Spacing suits Arabic marks.

### DTX-003 Mixed scripts

- **Parent / sub-features:** Settings -> Reading -> Line height
- **What it does:** mixed lines keep an even rhythm.
- **Rules and edge cases:**
  1. Latin and Arabic share one height, tested.
  2. No line jumps, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mixed scripts behavior (unit tests).
  - [ ] Mixed scripts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DTX-004 Limits

- **Parent / sub-features:** Settings -> Reading -> Line height
- **What it does:** extreme values are stopped.
- **Rules and edge cases:**
  1. Limits are stated in text, tested.
  2. Tests cover each, tested.
  3. Zoom keeps it usable, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
