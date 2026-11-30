# 13.561 Unread marker style (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Entry ids: BRK-001+.

This file details the BRK block: how unread items are marked. Every entry follows the entry template.

### BRK-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Unread marker style
- **What it does:** a dot, bold text or both.
- **Rules and edge cases:**
  1. Dot and bold is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BRK-002 Not color alone

- **Parent / sub-features:** Settings -> Appearance -> Unread marker style
- **What it does:** the marker has a shape or weight.
- **Rules and edge cases:**
  1. Contrast is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** BRK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits on the start side.

### BRK-003 Screen readers

- **Parent / sub-features:** Settings -> Appearance -> Unread marker style
- **What it does:** unread is read in words.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** BRK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits on the start side.

### BRK-004 Clearing

- **Parent / sub-features:** Settings -> Appearance -> Unread marker style
- **What it does:** items clear when opened.
- **Rules and edge cases:**
  1. A manual mark action exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** BRK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clearing behavior (unit tests).
  - [ ] Clearing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits on the start side.

### BRK-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Unread marker style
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
- **Repo placement:** Settings -> Appearance; lists.
- **Dependencies:** BRK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
