# 13.492 Undo toast duration (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: SYZ-001+.

This file details the SYZ block: how long the undo message stays. Every entry follows the entry template.

### SYZ-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Undo toast duration
- **What it does:** the message stays short, standard or long.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SYZ-002 Time

- **Parent / sub-features:** Settings -> Accessibility -> Undo toast duration
- **What it does:** longer times help slower readers.
- **Rules and edge cases:**
  1. The message never vanishes while focused, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; feedback.
- **Dependencies:** SYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the toast position setting.

### SYZ-003 Screen readers

- **Parent / sub-features:** Settings -> Accessibility -> Undo toast duration
- **What it does:** the message is announced politely.
- **Rules and edge cases:**
  1. Announcement follows the politeness setting, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; feedback.
- **Dependencies:** SYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the toast position setting.

### SYZ-004 Persistence

- **Parent / sub-features:** Settings -> Accessibility -> Undo toast duration
- **What it does:** undo outlasts the message.
- **Rules and edge cases:**
  1. Undo stays in the menu for a stated time, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; feedback.
- **Dependencies:** SYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Persistence behavior (unit tests).
  - [ ] Persistence display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position follows the toast position setting.

### SYZ-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Undo toast duration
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
- **Repo placement:** Settings -> Accessibility; feedback.
- **Dependencies:** SYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
