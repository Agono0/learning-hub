# 13.686 Screen stay awake while reading (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DIJ-002, DIJ-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DIJ block: whether the screen stays on while a long page is open. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DIJ-002 Battery

- **Parent / sub-features:** Settings -> Reading -> Screen stay awake while reading
- **What it does:** the cost is stated in plain words.
- **Rules and edge cases:**
  1. Help text explains, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; display.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Battery behavior (unit tests).
  - [ ] Battery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DIJ-003 Limit

- **Parent / sub-features:** Settings -> Reading -> Screen stay awake while reading
- **What it does:** a maximum time applies.
- **Rules and edge cases:**
  1. The limit is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; display.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Limit behavior (unit tests).
  - [ ] Limit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
