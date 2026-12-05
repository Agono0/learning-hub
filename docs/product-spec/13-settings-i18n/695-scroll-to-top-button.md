# 13.695 Scroll to top button (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Entry ids: ZAB-001+.

This file details the ZAB block: whether long pages show a back to top button. Every entry follows the entry template.

### ZAB-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Scroll to top button
- **What it does:** never, after scrolling or always.
- **Rules and edge cases:**
  1. After scrolling is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; scrolling.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZAB-002 Cover

- **Parent / sub-features:** Settings -> Reading -> Scroll to top button
- **What it does:** the button does not cover content.
- **Rules and edge cases:**
  1. Layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; scrolling.
- **Dependencies:** ZAB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Cover behavior (unit tests).
  - [ ] Cover display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### ZAB-003 Access

- **Parent / sub-features:** Settings -> Reading -> Scroll to top button
- **What it does:** the button is reachable by keyboard.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; scrolling.
- **Dependencies:** ZAB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### ZAB-004 Screen readers

- **Parent / sub-features:** Settings -> Reading -> Scroll to top button
- **What it does:** the button has a name.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; scrolling.
- **Dependencies:** ZAB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### ZAB-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Scroll to top button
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
- **Repo placement:** Settings -> Reading; scrolling.
- **Dependencies:** ZAB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
