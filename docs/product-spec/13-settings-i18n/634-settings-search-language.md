# 13.634 Settings search language (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Entry ids: SNG-001+.

This file details the SNG block: which languages settings search matches. Every entry follows the entry template.

### SNG-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Settings search language
- **What it does:** the app language, all installed languages or English too.
- **Rules and edge cases:**
  1. App language is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; settings.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SNG-002 Matching

- **Parent / sub-features:** Settings -> Language -> Settings search language
- **What it does:** matching ignores marks by default.
- **Rules and edge cases:**
  1. Rule follows the diacritic setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; settings.
- **Dependencies:** SNG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Matching behavior (unit tests).
  - [ ] Matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### SNG-003 Names

- **Parent / sub-features:** Settings -> Language -> Settings search language
- **What it does:** results show the name in the app language.
- **Rules and edge cases:**
  1. No mixed labels, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; settings.
- **Dependencies:** SNG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### SNG-004 Scope

- **Parent / sub-features:** Settings -> Language -> Settings search language
- **What it does:** the setting covers settings search only.
- **Rules and edge cases:**
  1. Other search settings stay separate, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; settings.
- **Dependencies:** SNG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### SNG-005 Reset

- **Parent / sub-features:** Settings -> Language -> Settings search language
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
- **Repo placement:** Settings -> Language; settings.
- **Dependencies:** SNG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
