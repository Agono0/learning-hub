# 13.500 Reading time estimate display (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: CJK-001+.

This file details the CJK block: whether long text shows how long it takes to read. Every entry follows the entry template.

### CJK-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Reading time estimate display
- **What it does:** the estimate is hidden, short or detailed.
- **Rules and edge cases:**
  1. Short is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; articles.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CJK-002 Accuracy

- **Parent / sub-features:** Settings -> Reading -> Reading time estimate display
- **What it does:** the estimate is labelled approximate.
- **Rules and edge cases:**
  1. The method is stated in text [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; articles.
- **Dependencies:** CJK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accuracy behavior (unit tests).
  - [ ] Accuracy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### CJK-003 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Reading time estimate display
- **What it does:** word counts follow Arabic rules.
- **Rules and edge cases:**
  1. Counting is tested with marks, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; articles.
- **Dependencies:** CJK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### CJK-004 Scope

- **Parent / sub-features:** Settings -> Reading -> Reading time estimate display
- **What it does:** display only, nothing is tracked.
- **Rules and edge cases:**
  1. No reading data is stored, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; articles.
- **Dependencies:** CJK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### CJK-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Reading time estimate display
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
- **Repo placement:** Settings -> Reading; articles.
- **Dependencies:** CJK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
