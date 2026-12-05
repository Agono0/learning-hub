# 13.497 Input direction auto detect (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: YFG-001+.

This file details the YFG block: whether a field picks its direction from what is typed. Every entry follows the entry template.

### YFG-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Input direction auto detect
- **What it does:** direction follows the first letters, the app language or stays fixed.
- **Rules and edge cases:**
  1. First letters is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### YFG-002 Typing

- **Parent / sub-features:** Settings -> Language -> Input direction auto detect
- **What it does:** direction updates as the first strong letter appears.
- **Rules and edge cases:**
  1. Empty fields use the app language, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** YFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Typing behavior (unit tests).
  - [ ] Typing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the typed text.

### YFG-003 Mixed text

- **Parent / sub-features:** Settings -> Language -> Input direction auto detect
- **What it does:** numbers and symbols never decide.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** YFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the typed text.

### YFG-004 Override

- **Parent / sub-features:** Settings -> Language -> Input direction auto detect
- **What it does:** one action sets the direction.
- **Rules and edge cases:**
  1. The document override stays separate, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** YFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Override behavior (unit tests).
  - [ ] Override display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the typed text.

### YFG-005 Reset

- **Parent / sub-features:** Settings -> Language -> Input direction auto detect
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
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** YFG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
