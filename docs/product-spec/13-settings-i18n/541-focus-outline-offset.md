# 13.541 Focus outline offset (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PDX-002, PDX-003, PDX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the PDX block: how far the focus outline sits from an element. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PDX-002 Clipping

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
- **What it does:** the outline is never cut off.
- **Rules and edge cases:**
  1. Containers leave room, tested.
  2. Tests cover edges, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Clipping behavior (unit tests).
  - [ ] Clipping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PDX-003 Contrast

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
- **What it does:** the outline keeps contrast.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PDX-004 Thickness

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
- **What it does:** thickness stays a separate setting.
- **Rules and edge cases:**
  1. Thickness is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Thickness behavior (unit tests).
  - [ ] Thickness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
