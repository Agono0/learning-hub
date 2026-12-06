# 13.247 Scrollbar visibility (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TVN-001, TVN-002, TVN-003, TVN-004, TVN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TVN block: when scrollbars show and how wide they are. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TVN-001 Visibility modes

- **Parent / sub-features:** Settings -> Reading -> Scrollbars
- **What it does:** scrollbars show always, on scroll or follow the system.
- **Rules and edge cases:**
  1. Follow system is the default, tested.
  2. Always shown helps low-vision readers, tested.
  3. The choice persists per device, tested.
  4. A preview area scrolls a sample, tested.
  5. Content width never shifts when bars appear, tested.
- **Data:** Per-device mode.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Visibility modes behavior (unit tests).
  - [ ] Visibility modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The bar sits on the reading-end side.

### TVN-002 Scrollbar width

- **Parent / sub-features:** Settings -> Reading -> Scrollbars
- **What it does:** width is thin, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Wide meets the touch target minimum, tested.
  3. The thumb keeps its contrast minimum, tested.
  4. The choice persists per device, tested.
  5. Tests cover drag, tested.
- **Data:** Per-device width.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** TVN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Scrollbar width behavior (unit tests).
  - [ ] Scrollbar width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The bar mirrors in RTL.

### TVN-003 Scrollbar and keyboard

- **Parent / sub-features:** Settings -> Reading -> Scrollbars
- **What it does:** scrolling works fully by keyboard.
- **Rules and edge cases:**
  1. Arrow, page and home keys scroll, tested.
  2. Focus is never trapped in a scroll area, tested.
  3. Scroll areas are reachable by tab where they hold content, tested.
  4. Tests cover each key, tested.
  5. Screen readers announce scroll areas by name, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** TVN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Scrollbar and keyboard behavior (unit tests).
  - [ ] Scrollbar and keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TVN-004 Scrollbar position markers

- **Parent / sub-features:** Settings -> Reading -> Scrollbars
- **What it does:** the bar can show marks for find matches and highlights.
- **Rules and edge cases:**
  1. Marks are off by default, tested.
  2. Marks never cover the thumb, tested.
  3. Marks carry no text, tested.
  4. Screen readers get the counts instead, tested.
  5. Tests cover many marks, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** TVN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Scrollbar position markers behavior (unit tests).
  - [ ] Scrollbar position markers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### TVN-005 Scrollbar reset

- **Parent / sub-features:** Settings -> Reading -> Scrollbars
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
- **Repo placement:** Settings -> Reading; scrollable surfaces.
- **Dependencies:** TVN-001, the Settings reading options.
- **Acceptance:**
  - [ ] Scrollbar reset behavior (unit tests).
  - [ ] Scrollbar reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
