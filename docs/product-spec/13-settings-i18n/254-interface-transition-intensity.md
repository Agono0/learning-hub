# 13.254 Interface transition intensity (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CMR-001, CMR-002, CMR-003, CMR-004, CMR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CMR block: how much movement the interface uses when screens change. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CMR-001 Intensity levels

- **Parent / sub-features:** Settings -> Accessibility -> Transitions
- **What it does:** transitions are full, reduced or none.
- **Rules and edge cases:**
  1. Follow the system is the default, tested.
  2. Reduced uses fades only, tested.
  3. None changes screens at once, tested.
  4. The choice persists per device, tested.
  5. A preview shows each, tested.
- **Data:** Per-device level.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Intensity levels behavior (unit tests).
  - [ ] Intensity levels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slide direction follows the locale.

### CMR-002 System setting link

- **Parent / sub-features:** Settings -> Accessibility -> Transitions
- **What it does:** the system reduced motion setting is read at start and on change.
- **Rules and edge cases:**
  1. System wins until the learner overrides, tested.
  2. The override is shown, tested.
  3. Clearing the override follows the system, tested.
  4. Tests cover the switch, tested.
  5. No flashing at any level, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** CMR-001, the Settings reading options.
- **Acceptance:**
  - [ ] System setting link behavior (unit tests).
  - [ ] System setting link display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### CMR-003 Loading indicators

- **Parent / sub-features:** Settings -> Accessibility -> Transitions
- **What it does:** loading shows static or gentle indicators by level.
- **Rules and edge cases:**
  1. None level uses a static label, tested.
  2. Indicators never flash, tested.
  3. Long waits show a plain message, tested.
  4. Cancel is always available, tested.
  5. Tests cover each level, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** CMR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Loading indicators behavior (unit tests).
  - [ ] Loading indicators display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CMR-004 Parallax and effects

- **Parent / sub-features:** Settings -> Accessibility -> Transitions
- **What it does:** decorative effects turn off at reduced and none.
- **Rules and edge cases:**
  1. Parallax is off at reduced, tested.
  2. Background motion is off at reduced, tested.
  3. Content never depends on an effect, tested.
  4. Tests cover each effect, tested.
  5. Help text lists the effects, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** CMR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Parallax and effects behavior (unit tests).
  - [ ] Parallax and effects display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### CMR-005 Transition settings reset

- **Parent / sub-features:** Settings -> Accessibility -> Transitions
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
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** CMR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Transition settings reset behavior (unit tests).
  - [ ] Transition settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
