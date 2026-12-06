# 13.345 Cursor pointer style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HLS-002, HLS-003, HLS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HLS block: how the mouse pointer looks over controls. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HLS-002 Large pointer

- **Parent / sub-features:** Settings -> Interface -> Pointer
- **What it does:** a larger pointer is a system choice.
- **Rules and edge cases:**
  1. The app follows the system size, tested.
  2. Help text points to the system, tested.
  3. Tests cover each, tested.
  4. No custom pointer hides the target, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; desktop.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Large pointer behavior (unit tests).
  - [ ] Large pointer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HLS-003 Hover cue

- **Parent / sub-features:** Settings -> Interface -> Pointer
- **What it does:** hover is never the only cue.
- **Rules and edge cases:**
  1. Focus shows the same cue, tested.
  2. Touch shows a pressed state, tested.
  3. Tests cover each, tested.
  4. Contrast is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; desktop.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Hover cue behavior (unit tests).
  - [ ] Hover cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HLS-004 Disabled controls

- **Parent / sub-features:** Settings -> Interface -> Pointer
- **What it does:** disabled controls look disabled.
- **Rules and edge cases:**
  1. Text says why, tested.
  2. Pointer shows not-allowed only if chosen, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the state, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; desktop.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Disabled controls behavior (unit tests).
  - [ ] Disabled controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
