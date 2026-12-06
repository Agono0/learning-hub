# 13.285 Start screen choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RVG-001, RVG-002, RVG-003, RVG-004, RVG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RVG block: which screen opens first when the app starts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RVG-001 Start screen options

- **Parent / sub-features:** Settings -> Interface -> Start screen
- **What it does:** the app opens the home screen, the last screen or a chosen section.
- **Rules and edge cases:**
  1. Home is the default, tested.
  2. Last screen restores the last section only, not content state, tested.
  3. A chosen section comes from a fixed list, tested.
  4. The choice persists per device, tested.
  5. A preview names the result, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; app launch.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Start screen options behavior (unit tests).
  - [ ] Start screen options display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Section names localize.

### RVG-002 Start screen and sign-in

- **Parent / sub-features:** Settings -> Interface -> Start screen
- **What it does:** start screen applies after sign-in.
- **Rules and edge cases:**
  1. Signed-out users see the sign-in screen, tested.
  2. The choice never skips required steps, tested.
  3. Role limits apply to the chosen section, tested.
  4. Tests cover each role, tested.
  5. No section is shown that the user cannot open, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; app launch.
- **Dependencies:** RVG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Start screen and sign-in behavior (unit tests).
  - [ ] Start screen and sign-in display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RVG-003 Start screen deep links

- **Parent / sub-features:** Settings -> Interface -> Start screen
- **What it does:** links open their target, not the start screen.
- **Rules and edge cases:**
  1. A link always wins, tested.
  2. Back returns to the start screen, tested.
  3. Tests cover links, tested.
  4. No loop on back, tested.
  5. Links obey role limits, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; app launch.
- **Dependencies:** RVG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Start screen deep links behavior (unit tests).
  - [ ] Start screen deep links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RVG-004 Start screen privacy

- **Parent / sub-features:** Settings -> Interface -> Start screen
- **What it does:** last screen memory stays on the device.
- **Rules and edge cases:**
  1. No screen history leaves the device, tested.
  2. Clearing data clears it, tested.
  3. No analytics hold section names, tested.
  4. Tests assert no network use, tested.
  5. Help text says so, tested.
- **Data:** Local value.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; app launch.
- **Dependencies:** RVG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Start screen privacy behavior (unit tests).
  - [ ] Start screen privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### RVG-005 Start screen reset

- **Parent / sub-features:** Settings -> Interface -> Start screen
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
- **Repo placement:** Settings -> Interface; app launch.
- **Dependencies:** RVG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Start screen reset behavior (unit tests).
  - [ ] Start screen reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
