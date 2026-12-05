# 13.602 Tap tolerance setting (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: PHZ-001+.

This file details the PHZ block: how far a finger may move and still count as a tap. Every entry follows the entry template.

### PHZ-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
- **What it does:** small, standard or large.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PHZ-002 Tremor

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
- **What it does:** a larger value helps some users.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** PHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tremor behavior (unit tests).
  - [ ] Tremor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PHZ-003 Scrolling

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
- **What it does:** scrolling still starts as expected.
- **Rules and edge cases:**
  1. Tests cover each, tested.
  2. Reset restores the default, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** PHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scrolling behavior (unit tests).
  - [ ] Scrolling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PHZ-004 Preview

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
- **What it does:** a test area lets users try the value.
- **Rules and edge cases:**
  1. The test area logs nothing, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** PHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PHZ-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Tap tolerance setting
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
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** PHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
