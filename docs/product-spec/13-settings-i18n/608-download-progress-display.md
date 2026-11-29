# 13.608 Download progress display (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Entry ids: DXR-001+.

This file details the DXR block: how download progress is shown. Every entry follows the entry template.

### DXR-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Download progress display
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

### DXR-002 Size

- **Parent / sub-features:** Settings -> Reading -> Download progress display
- **What it does:** sizes use the file size units setting.
- **Rules and edge cases:**
  1. Setting is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** DXR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.

### DXR-003 Pause

- **Parent / sub-features:** Settings -> Reading -> Download progress display
- **What it does:** pause and resume are labelled.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; transfers.
- **Dependencies:** DXR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pause behavior (unit tests).
  - [ ] Pause display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.

### DXR-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Download progress display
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
- **Dependencies:** DXR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bar fills toward the end side.

### DXR-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Download progress display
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
- **Dependencies:** DXR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
