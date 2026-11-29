# 13.441 Code tab size (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: BXN-001+.

This file details the BXN block: how wide a tab looks in code text. Every entry follows the entry template.

### BXN-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Code tab size
- **What it does:** tab width is two, four or eight spaces.
- **Rules and edge cases:**
  1. Four is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BXN-002 Display only

- **Parent / sub-features:** Settings -> Reading -> Code tab size
- **What it does:** the setting changes display, not the text.
- **Rules and edge cases:**
  1. Stored text keeps its tab characters, tested.
  2. Copy gives the original text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** BXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Display only behavior (unit tests).
  - [ ] Display only display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code stays left to right [unverified].

### BXN-003 Mixed text

- **Parent / sub-features:** Settings -> Reading -> Code tab size
- **What it does:** tabs inside Arabic comments keep order.
- **Rules and edge cases:**
  1. Direction marks are not added, tested.
  2. Alignment holds per line, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** BXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code stays left to right [unverified].

### BXN-004 Narrow screens

- **Parent / sub-features:** Settings -> Reading -> Code tab size
- **What it does:** wide tabs never force sideways paging.
- **Rules and edge cases:**
  1. Scrolling follows the wrap setting, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** BXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Narrow screens behavior (unit tests).
  - [ ] Narrow screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Code stays left to right [unverified].

### BXN-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Code tab size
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
- **Repo placement:** Settings -> Reading; code.
- **Dependencies:** BXN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
