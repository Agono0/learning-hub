# 13.686 Screen stay awake while reading (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Entry ids: DIJ-001+.

This file details the DIJ block: whether the screen stays on while a long page is open. Every entry follows the entry template.

### DIJ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Screen stay awake while reading
- **What it does:** never, while reading or always.
- **Rules and edge cases:**
  1. While reading is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; display.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DIJ-002 Battery

- **Parent / sub-features:** Settings -> Reading -> Screen stay awake while reading
- **What it does:** the cost is stated in plain words.
- **Rules and edge cases:**
  1. Help text explains, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; display.
- **Dependencies:** DIJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Battery behavior (unit tests).
  - [ ] Battery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DIJ-003 Limit

- **Parent / sub-features:** Settings -> Reading -> Screen stay awake while reading
- **What it does:** a maximum time applies.
- **Rules and edge cases:**
  1. The limit is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; display.
- **Dependencies:** DIJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Limit behavior (unit tests).
  - [ ] Limit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DIJ-004 Scope

- **Parent / sub-features:** Settings -> Reading -> Screen stay awake while reading
- **What it does:** the setting is separate from the system timeout.
- **Rules and edge cases:**
  1. The system rule wins when stricter, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; display.
- **Dependencies:** DIJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DIJ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Screen stay awake while reading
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
- **Repo placement:** Settings -> Reading; display.
- **Dependencies:** DIJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
