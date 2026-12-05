# 13.607 Upload progress display (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Entry ids: CWQ-001+.

This file details the CWQ block: how upload progress is shown. Every entry follows the entry template.

### CWQ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Upload progress display
- **What it does:** a bar, a percent or both.
- **Rules and edge cases:**
  1. Bar and percent is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CWQ-002 Digits

- **Parent / sub-features:** Settings -> Reading -> Upload progress display
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** CWQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.

### CWQ-003 Control

- **Parent / sub-features:** Settings -> Reading -> Upload progress display
- **What it does:** cancel is always reachable.
- **Rules and edge cases:**
  1. Cancel is a labelled button, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** CWQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.

### CWQ-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Upload progress display
- **What it does:** progress is announced in steps.
- **Rules and edge cases:**
  1. Steps are not too frequent, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** CWQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.

### CWQ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Upload progress display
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
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** CWQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
