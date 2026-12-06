# 13.225 Page turn animation style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZLR-001, ZLR-002, ZLR-003, ZLR-004, ZLR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZLR block: how paged documents move between pages. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZLR-001 Animation styles

- **Parent / sub-features:** Settings -> Reading -> Page turns
- **What it does:** styles are slide, fade or none.
- **Rules and edge cases:**
  1. Slide is the default unless reduced motion is on, tested.
  2. None is always available, tested.
  3. The style applies to paged surfaces only, tested.
  4. It persists per device, tested.
  5. A preview shows each, tested.
- **Data:** Per-device style.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; paged reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Animation styles behavior (unit tests).
  - [ ] Animation styles display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slide direction follows the reading direction.

### ZLR-002 Animation and reduced motion

- **Parent / sub-features:** Settings -> Reading -> Page turns
- **What it does:** reduced motion forces none.
- **Rules and edge cases:**
  1. The operating system setting is read at start and on change, tested.
  2. An in-app override exists, tested.
  3. The override is documented, tested.
  4. No flashing at any setting, tested.
  5. Tests cover the switch, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Reading; paged reading surfaces.
- **Dependencies:** ZLR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Animation and reduced motion behavior (unit tests).
  - [ ] Animation and reduced motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### ZLR-003 Animation speed

- **Parent / sub-features:** Settings -> Reading -> Page turns
- **What it does:** speed is fast, standard or slow.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Speed never blocks input, tested.
  3. A new tap during motion jumps to the end, tested.
  4. Values are proposals [unverified], tested.
  5. Tests cover interruption, tested.
- **Data:** Per-device speed.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; paged reading surfaces.
- **Dependencies:** ZLR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Animation speed behavior (unit tests).
  - [ ] Animation speed display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZLR-004 Page turn gestures

- **Parent / sub-features:** Settings -> Reading -> Page turns
- **What it does:** swipe and tap zones turn pages.
- **Rules and edge cases:**
  1. Zones sit at the page edges, tested.
  2. Zones swap sides in RTL, tested.
  3. Keyboard keys always work, tested.
  4. Gestures never hide text selection, tested.
  5. Tests cover each input, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Zone overlay.
- **Repo placement:** Settings -> Reading; paged reading surfaces.
- **Dependencies:** ZLR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Page turn gestures behavior (unit tests).
  - [ ] Page turn gestures display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Zones mirror in RTL.

### ZLR-005 Animation reset

- **Parent / sub-features:** Settings -> Reading -> Page turns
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
- **Repo placement:** Settings -> Reading; paged reading surfaces.
- **Dependencies:** ZLR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Animation reset behavior (unit tests).
  - [ ] Animation reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
