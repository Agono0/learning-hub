# 13.513 Character counter display (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: TBC-001+.

This file details the TBC block: whether limited fields show a counter. Every entry follows the entry template.

### TBC-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Character counter display
- **What it does:** the counter is hidden, shown near the limit or always shown.
- **Rules and edge cases:**
  1. Near the limit is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TBC-002 Meaning

- **Parent / sub-features:** Settings -> Accessibility -> Character counter display
- **What it does:** the counter is not the only warning.
- **Rules and edge cases:**
  1. Text also states the limit, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** TBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Counter sits on the end side.

### TBC-003 Arabic text

- **Parent / sub-features:** Settings -> Accessibility -> Character counter display
- **What it does:** counting follows letters, not bytes.
- **Rules and edge cases:**
  1. Marks are tested, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** TBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Counter sits on the end side.

### TBC-004 Screen readers

- **Parent / sub-features:** Settings -> Accessibility -> Character counter display
- **What it does:** the count is announced politely.
- **Rules and edge cases:**
  1. Announcement follows the politeness setting, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** TBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Counter sits on the end side.

### TBC-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Character counter display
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
- **Repo placement:** Settings -> Accessibility; fields.
- **Dependencies:** TBC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
