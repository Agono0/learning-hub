# 13.321 Rating star style (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: DGP-001+.

This file details the DGP block: how rating controls look. Every entry follows the entry template.

### DGP-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Ratings
- **What it does:** ratings show as stars, numbers or words.
- **Rules and edge cases:**
  1. Numbers is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DGP-002 Value text

- **Parent / sub-features:** Settings -> Interface -> Ratings
- **What it does:** the chosen value is also text.
- **Rules and edge cases:**
  1. Value is spoken, tested.
  2. Digits follow the numeral setting, tested.
  3. Words localize, tested.
  4. Tests cover each, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** DGP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Value text behavior (unit tests).
  - [ ] Value text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### DGP-003 Rating keyboard use

- **Parent / sub-features:** Settings -> Interface -> Ratings
- **What it does:** ratings work by keyboard.
- **Rules and edge cases:**
  1. Arrow keys change the value, tested.
  2. Home and End go to the ends, tested.
  3. Focus ring is visible, tested.
  4. Value is spoken, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** DGP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Rating keyboard use behavior (unit tests).
  - [ ] Rating keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow keys follow the reading direction.

### DGP-004 Half steps

- **Parent / sub-features:** Settings -> Interface -> Ratings
- **What it does:** half values are optional.
- **Rules and edge cases:**
  1. Whole values are the default, tested.
  2. Half steps are a choice, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** DGP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Half steps behavior (unit tests).
  - [ ] Half steps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fill follows the reading direction.

### DGP-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Ratings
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
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** DGP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
