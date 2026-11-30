# 13.342 Orientation lock preference (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: DHP-001+.

This file details the DHP block: whether the screen turns with the device. Every entry follows the entry template.

### DHP-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Orientation
- **What it does:** the app follows the device, stays upright or stays sideways.
- **Rules and edge cases:**
  1. Follow device is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DHP-002 Per-surface lock

- **Parent / sub-features:** Settings -> Interface -> Orientation
- **What it does:** reading and exams can differ.
- **Rules and edge cases:**
  1. Choices can be per surface, tested.
  2. The default follows the device, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** DHP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Per-surface lock behavior (unit tests).
  - [ ] Per-surface lock display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DHP-003 Layout after turn

- **Parent / sub-features:** Settings -> Interface -> Orientation
- **What it does:** content keeps its place after turning.
- **Rules and edge cases:**
  1. Scroll position is kept, tested.
  2. Focus is kept, tested.
  3. Tests cover each, tested.
  4. Text size is kept, tested.
  5. Forms keep typed text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** DHP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Layout after turn behavior (unit tests).
  - [ ] Layout after turn display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DHP-004 System lock

- **Parent / sub-features:** Settings -> Interface -> Orientation
- **What it does:** the system lock wins.
- **Rules and edge cases:**
  1. The app never fights it, tested.
  2. Help text says so, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. No data is lost, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** DHP-001, the Settings interface options.
- **Acceptance:**
  - [ ] System lock behavior (unit tests).
  - [ ] System lock display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DHP-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Orientation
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
- **Dependencies:** DHP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
