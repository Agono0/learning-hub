# 13.433 Monospace font choice (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: MCH-001+.

This file details the MCH block: which font code and numbers in tables use. Every entry follows the entry template.

### MCH-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Code font
- **What it does:** code uses the system font, a clear font or a wide font.
- **Rules and edge cases:**
  1. System font is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MCH-002 Clarity

- **Parent / sub-features:** Settings -> Reading -> Code font
- **What it does:** similar characters stay distinct.
- **Rules and edge cases:**
  1. Zero and the letter O differ, tested.
  2. One and the letter l differ, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** MCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCH-003 Arabic in code

- **Parent / sub-features:** Settings -> Reading -> Code font
- **What it does:** Arabic inside code keeps its order.
- **Rules and edge cases:**
  1. Isolation marks are used, tested.
  2. Tests cover each, tested.
  3. Copy keeps the order, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** MCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic in code behavior (unit tests).
  - [ ] Arabic in code display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order is kept.

### MCH-004 Size

- **Parent / sub-features:** Settings -> Reading -> Code font
- **What it does:** code size follows the text size setting.
- **Rules and edge cases:**
  1. A separate scale is available, tested.
  2. Tests cover each, tested.
  3. Zoom keeps it usable, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** MCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MCH-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Code font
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
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** MCH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
