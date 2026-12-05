# 13.352 Ordinal number wording (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: DWX-001+.

This file details the DWX block: how first, second and third are written. Every entry follows the entry template.

### DWX-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Ordinals
- **What it does:** ordinals show as words, as numbers with a mark, or as plain numbers.
- **Rules and edge cases:**
  1. Words is the default, tested.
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

### DWX-002 Gender and form

- **Parent / sub-features:** Settings -> Language -> Ordinals
- **What it does:** words agree with the noun where the language needs it.
- **Rules and edge cases:**
  1. Agreement follows the platform rules [unverified], tested.
  2. Tests cover each, tested.
  3. Fallback is the plain number, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** DWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Gender and form behavior (unit tests).
  - [ ] Gender and form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Forms follow the language rules.

### DWX-003 Digits

- **Parent / sub-features:** Settings -> Language -> Ordinals
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Marks follow the locale, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** DWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### DWX-004 Spoken form

- **Parent / sub-features:** Settings -> Language -> Ordinals
- **What it does:** ordinals are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say the word form, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. No duplicate reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** DWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DWX-005 Reset

- **Parent / sub-features:** Settings -> Language -> Ordinals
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
- **Dependencies:** DWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
