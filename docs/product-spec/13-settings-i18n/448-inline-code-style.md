# 13.448 Inline code style (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: JDV-001+.

This file details the JDV block: how short code inside a sentence looks. Every entry follows the entry template.

### JDV-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Inline code
- **What it does:** inline code uses a tint, a border or plain monospace.
- **Rules and edge cases:**
  1. Tint is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JDV-002 Contrast

- **Parent / sub-features:** Settings -> Reading -> Inline code
- **What it does:** the style keeps contrast.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Not color alone, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** JDV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Surrounding text follows the reading direction.

### JDV-003 Mixed text

- **Parent / sub-features:** Settings -> Reading -> Inline code
- **What it does:** code inside Arabic sentences stays in order.
- **Rules and edge cases:**
  1. Code runs stay left to right [unverified], tested.
  2. Spacing is even, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** JDV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Surrounding text follows the reading direction.

### JDV-004 Copy

- **Parent / sub-features:** Settings -> Reading -> Inline code
- **What it does:** copy gives the code without styling.
- **Rules and edge cases:**
  1. No hidden marks are added, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** JDV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copy behavior (unit tests).
  - [ ] Copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Surrounding text follows the reading direction.

### JDV-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Inline code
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
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** JDV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
