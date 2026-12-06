# 13.524 Wi-Fi only downloads (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MVW-002, MVW-003, MVW-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MVW block: whether large downloads wait for Wi-Fi. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### MVW-002 Size

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
- **What it does:** the size is shown before asking.
- **Rules and edge cases:**
  1. Units follow the file size units setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MVW-003 Queue

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
- **What it does:** waiting items show their state.
- **Rules and edge cases:**
  1. The state is plain text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Queue behavior (unit tests).
  - [ ] Queue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MVW-004 Override

- **Parent / sub-features:** Settings -> Performance -> Wi-Fi only downloads
- **What it does:** one action downloads now.
- **Rules and edge cases:**
  1. The override is per item, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Override behavior (unit tests).
  - [ ] Override display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
