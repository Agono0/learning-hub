# 13.305 Modal dialog size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HTC-001, HTC-002, HTC-003, HTC-004, HTC-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HTC block: how large dialogs are on the screen. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HTC-001 Size choices

- **Parent / sub-features:** Settings -> Interface -> Dialogs
- **What it does:** dialogs are compact, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview dialog shows each, tested.
  4. Small screens use full width, tested.
  5. Every size works by keyboard, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Size choices behavior (unit tests).
  - [ ] Size choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button order follows the reading direction.

### HTC-002 Focus handling

- **Parent / sub-features:** Settings -> Interface -> Dialogs
- **What it does:** focus stays inside an open dialog.
- **Rules and edge cases:**
  1. Focus moves in on open, tested.
  2. Escape closes and returns focus, tested.
  3. Tab wraps inside, tested.
  4. Tests cover each, tested.
  5. Screen readers hear the title, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** HTC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Focus handling behavior (unit tests).
  - [ ] Focus handling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### HTC-003 Dialog scrolling

- **Parent / sub-features:** Settings -> Interface -> Dialogs
- **What it does:** long content scrolls inside the dialog.
- **Rules and edge cases:**
  1. Title and buttons stay visible, tested.
  2. The page behind does not scroll, tested.
  3. Tests cover each, tested.
  4. Zoom keeps buttons reachable, tested.
  5. Text size is respected, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** HTC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dialog scrolling behavior (unit tests).
  - [ ] Dialog scrolling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HTC-004 Dismissal

- **Parent / sub-features:** Settings -> Interface -> Dialogs
- **What it does:** dialogs close in clear ways.
- **Rules and edge cases:**
  1. A close button has a text name, tested.
  2. Outside tap closes only non-critical dialogs, tested.
  3. Unsaved changes ask first, tested.
  4. Tests cover each, tested.
  5. Escape is always available, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** HTC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dismissal behavior (unit tests).
  - [ ] Dismissal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Close button side follows the reading direction.

### HTC-005 Dialog size reset

- **Parent / sub-features:** Settings -> Interface -> Dialogs
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** HTC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dialog size reset behavior (unit tests).
  - [ ] Dialog size reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
