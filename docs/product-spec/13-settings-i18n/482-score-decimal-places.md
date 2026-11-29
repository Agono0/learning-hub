# 13.482 Score decimal places (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Entry ids: DFQ-001+.

This file details the DFQ block: how many decimals scores show. Every entry follows the entry template.

### DFQ-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Score decimal places
- **What it does:** scores show none, one or two decimals.
- **Rules and edge cases:**
  1. One is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; scores.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DFQ-002 Rounding

- **Parent / sub-features:** Settings -> Language -> Score decimal places
- **What it does:** rounding is stated in text.
- **Rules and edge cases:**
  1. Raw values stay available, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; scores.
- **Dependencies:** DFQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Rounding behavior (unit tests).
  - [ ] Rounding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Decimal mark follows the locale.

### DFQ-003 Digits

- **Parent / sub-features:** Settings -> Language -> Score decimal places
- **What it does:** digits and the decimal mark follow the locale.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; scores.
- **Dependencies:** DFQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Decimal mark follows the locale.

### DFQ-004 Scope

- **Parent / sub-features:** Settings -> Language -> Score decimal places
- **What it does:** display only, never a change to stored scores.
- **Rules and edge cases:**
  1. Exports state the rule, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; scores.
- **Dependencies:** DFQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Decimal mark follows the locale.

### DFQ-005 Reset

- **Parent / sub-features:** Settings -> Language -> Score decimal places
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
- **Repo placement:** Settings -> Language; scores.
- **Dependencies:** DFQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
