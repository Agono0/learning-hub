# 13.351 Plural forms display (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: ZNB-001+.

This file details the ZNB block: how counts and nouns are worded. Every entry follows the entry template.

### ZNB-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Plurals
- **What it does:** counts use full plural forms or a neutral count label.
- **Rules and edge cases:**
  1. Full plural forms is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZNB-002 Arabic plural classes

- **Parent / sub-features:** Settings -> Language -> Plurals
- **What it does:** Arabic has several plural classes.
- **Rules and edge cases:**
  1. Forms follow the platform rules [unverified], tested.
  2. Each class has a test, tested.
  3. Digits follow the numeral setting, tested.
  4. Fallback is the neutral label, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** ZNB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic plural classes behavior (unit tests).
  - [ ] Arabic plural classes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Forms follow the language rules.

### ZNB-003 Spoken counts

- **Parent / sub-features:** Settings -> Language -> Plurals
- **What it does:** counts are spoken as words.
- **Rules and edge cases:**
  1. Screen readers say the full phrase, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Zero has its own wording, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** ZNB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken counts behavior (unit tests).
  - [ ] Spoken counts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZNB-004 Neutral label

- **Parent / sub-features:** Settings -> Language -> Plurals
- **What it does:** the neutral label is always available.
- **Rules and edge cases:**
  1. The form reads Items: 3, tested.
  2. It localizes, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. It never breaks a sentence, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** ZNB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Neutral label behavior (unit tests).
  - [ ] Neutral label display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZNB-005 Reset

- **Parent / sub-features:** Settings -> Language -> Plurals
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
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** ZNB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
