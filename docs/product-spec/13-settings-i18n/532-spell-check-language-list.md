# 13.532 Spell check language list (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: DSM-001+.

This file details the DSM block: which languages the spell check covers. Every entry follows the entry template.

### DSM-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Spell check language list
- **What it does:** one language, several languages or the system list.
- **Rules and edge cases:**
  1. Several languages is the default, tested.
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

### DSM-002 Marks

- **Parent / sub-features:** Settings -> Language -> Spell check language list
- **What it does:** Arabic checks follow the diacritics rule.
- **Rules and edge cases:**
  1. Marks are not flagged by default [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** DSM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underlines follow the existing spelling underline setting.

### DSM-003 Custom words

- **Parent / sub-features:** Settings -> Language -> Spell check language list
- **What it does:** user words are kept on the device.
- **Rules and edge cases:**
  1. Clearing data resets them, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** DSM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Custom words behavior (unit tests).
  - [ ] Custom words display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underlines follow the existing spelling underline setting.

### DSM-004 Scope

- **Parent / sub-features:** Settings -> Language -> Spell check language list
- **What it does:** the setting covers app fields only.
- **Rules and edge cases:**
  1. System fields are untouched, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** DSM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Underlines follow the existing spelling underline setting.

### DSM-005 Reset

- **Parent / sub-features:** Settings -> Language -> Spell check language list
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
- **Dependencies:** DSM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
