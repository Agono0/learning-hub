# 13.583 Back button label (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: KBT-001+.

This file details the KBT block: what the back control says. Every entry follows the entry template.

### KBT-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Back button label
- **What it does:** an arrow only, the word Back or the previous page name.
- **Rules and edge cases:**
  1. Arrow and word is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KBT-002 Clarity

- **Parent / sub-features:** Settings -> Reading -> Back button label
- **What it does:** the target is clear.
- **Rules and edge cases:**
  1. The previous page name is shortened safely, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** KBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow points by the reading direction.

### KBT-003 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Back button label
- **What it does:** the label names the target.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** KBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow points by the reading direction.

### KBT-004 Behavior

- **Parent / sub-features:** Settings -> Reading -> Back button label
- **What it does:** behavior stays under the back behavior setting.
- **Rules and edge cases:**
  1. Behavior is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** KBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Behavior behavior (unit tests).
  - [ ] Behavior display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow points by the reading direction.

### KBT-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Back button label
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
- **Repo placement:** Settings -> Reading; navigation.
- **Dependencies:** KBT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
