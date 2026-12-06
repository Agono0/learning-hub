# 13.677 Form label position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: UDL-002, UDL-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the UDL block: where labels sit relative to fields. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### UDL-002 Narrow screens

- **Parent / sub-features:** Settings -> Reading -> Form label position
- **What it does:** labels move above when space is short.
- **Rules and edge cases:**
  1. Layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Beside means on the reading start side.

### UDL-003 Zoom

- **Parent / sub-features:** Settings -> Reading -> Form label position
- **What it does:** zoom keeps labels with fields.
- **Rules and edge cases:**
  1. No overlap, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Beside means on the reading start side.
