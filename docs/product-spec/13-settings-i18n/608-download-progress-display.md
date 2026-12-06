# 13.608 Download progress display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DXR-002, DXR-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DXR block: how download progress is shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DXR-002 Size

- **Parent / sub-features:** Settings -> Reading -> Download progress display
- **What it does:** sizes use the file size units setting.
- **Rules and edge cases:**
  1. Setting is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.

### DXR-003 Pause

- **Parent / sub-features:** Settings -> Reading -> Download progress display
- **What it does:** pause and resume are labelled.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Pause behavior (unit tests).
  - [ ] Pause display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.
