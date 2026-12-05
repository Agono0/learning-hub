# 13.381 Visited link color (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: VWB-001+.

This file details the VWB block: whether visited links look different. Every entry follows the entry template.

### VWB-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Links
- **What it does:** visited links look the same, change color or show a small mark.
- **Rules and edge cases:**
  1. Change color is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; links.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### VWB-002 Not color alone

- **Parent / sub-features:** Settings -> Interface -> Links
- **What it does:** a visited state is not shown by color alone.
- **Rules and edge cases:**
  1. A mark or word is available, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Contrast is kept for both states, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; links.
- **Dependencies:** VWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### VWB-003 Memory

- **Parent / sub-features:** Settings -> Interface -> Links
- **What it does:** visited state stays on the device.
- **Rules and edge cases:**
  1. No visited data is shared, tested.
  2. The list can be cleared in one action, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; links.
- **Dependencies:** VWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VWB-004 Scope

- **Parent / sub-features:** Settings -> Interface -> Links
- **What it does:** visited state covers app links only.
- **Rules and edge cases:**
  1. External links are not tracked, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; links.
- **Dependencies:** VWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VWB-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Links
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
- **Repo placement:** Settings -> Interface; links.
- **Dependencies:** VWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
