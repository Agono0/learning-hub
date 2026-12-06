# 13.369 Keep screen on while reading (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GHL-002, GHL-003, GHL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GHL block: whether the screen stays on during reading. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GHL-002 Battery

- **Parent / sub-features:** Settings -> Display -> Screen timeout
- **What it does:** the setting respects low battery.
- **Rules and edge cases:**
  1. Low battery returns to the system timeout, tested.
  2. A text note says so, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Battery behavior (unit tests).
  - [ ] Battery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GHL-003 Surfaces

- **Parent / sub-features:** Settings -> Display -> Screen timeout
- **What it does:** only reading and listening surfaces keep the screen on.
- **Rules and edge cases:**
  1. Settings screens do not, tested.
  2. The list is shown in text, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Surfaces behavior (unit tests).
  - [ ] Surfaces display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GHL-004 Release

- **Parent / sub-features:** Settings -> Display -> Screen timeout
- **What it does:** the screen can sleep again at once.
- **Rules and edge cases:**
  1. Leaving the surface releases it, tested.
  2. Pausing releases after a short wait, tested.
  3. Tests cover each, tested.
  4. No stuck state after a crash, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Display; power.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Release behavior (unit tests).
  - [ ] Release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
