# 13.395 Print color mode (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: MSW-001+.

This file details the MSW block: how colors print. Every entry follows the entry template.

### MSW-001 Style choices

- **Parent / sub-features:** Settings -> Data -> Print colors
- **What it does:** printouts use full color, grayscale or high contrast black and white.
- **Rules and edge cases:**
  1. Grayscale is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MSW-002 Meaning

- **Parent / sub-features:** Settings -> Data -> Print colors
- **What it does:** meaning survives without color.
- **Rules and edge cases:**
  1. Shapes and words carry status, tested.
  2. Tests print in black and white, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** MSW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MSW-003 Ink

- **Parent / sub-features:** Settings -> Data -> Print colors
- **What it does:** a plain mode saves ink.
- **Rules and edge cases:**
  1. Backgrounds are dropped, tested.
  2. Text stays dark, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** MSW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Ink behavior (unit tests).
  - [ ] Ink display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MSW-004 Images

- **Parent / sub-features:** Settings -> Data -> Print colors
- **What it does:** images follow the mode.
- **Rules and edge cases:**
  1. Alt text prints where images cannot, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Charts keep patterns, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** MSW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Images behavior (unit tests).
  - [ ] Images display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MSW-005 Reset

- **Parent / sub-features:** Settings -> Data -> Print colors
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
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** MSW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
