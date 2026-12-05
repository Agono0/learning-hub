# 13.345 Cursor pointer style (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: HLS-001+.

This file details the HLS block: how the mouse pointer looks over controls. Every entry follows the entry template.

### HLS-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Pointer
- **What it does:** the pointer changes over controls, only over links or never.
- **Rules and edge cases:**
  1. Over controls is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; desktop.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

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
- **Dependencies:** HLS-001, the Settings interface options.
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
- **Dependencies:** HLS-001, the Settings interface options.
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
- **Dependencies:** HLS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Disabled controls behavior (unit tests).
  - [ ] Disabled controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HLS-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Pointer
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
- **Repo placement:** Settings -> Interface; desktop.
- **Dependencies:** HLS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
