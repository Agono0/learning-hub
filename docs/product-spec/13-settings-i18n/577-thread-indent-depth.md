# 13.577 Thread indent depth (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: CTM-001+.

This file details the CTM block: how far replies are indented. Every entry follows the entry template.

### CTM-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
- **What it does:** none, a few levels or many levels.
- **Rules and edge cases:**
  1. A few levels is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CTM-002 Narrow screens

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
- **What it does:** deep levels flatten on small screens.
- **Rules and edge cases:**
  1. The limit is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** CTM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the end side.

### CTM-003 Meaning

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
- **What it does:** depth is also written in text for readers.
- **Rules and edge cases:**
  1. Screen readers hear the level, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** CTM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the end side.

### CTM-004 Collapse

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
- **What it does:** a thread can fold.
- **Rules and edge cases:**
  1. Fold state follows the section memory, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** CTM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Collapse behavior (unit tests).
  - [ ] Collapse display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent grows toward the end side.

### CTM-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Thread indent depth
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
- **Repo placement:** Settings -> Appearance; comments.
- **Dependencies:** CTM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
