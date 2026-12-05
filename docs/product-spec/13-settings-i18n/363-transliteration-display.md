# 13.363 Transliteration display (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: RMZ-001+.

This file details the RMZ block: whether Latin spellings show next to Arabic names and terms. Every entry follows the entry template.

### RMZ-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Transliteration
- **What it does:** transliteration is off, shown beside terms or shown on demand.
- **Rules and edge cases:**
  1. On demand is the default, tested.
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

### RMZ-002 Scheme

- **Parent / sub-features:** Settings -> Language -> Transliteration
- **What it does:** the scheme is named.
- **Rules and edge cases:**
  1. The scheme is stated in text, tested.
  2. Schemes are proposals [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** RMZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scheme behavior (unit tests).
  - [ ] Scheme display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RMZ-003 Names

- **Parent / sub-features:** Settings -> Language -> Transliteration
- **What it does:** a person's name is shown as they entered it.
- **Rules and edge cases:**
  1. No automatic transliteration of names by default, tested.
  2. An optional second spelling is the person's own, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Search finds both, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** RMZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RMZ-004 Screen readers

- **Parent / sub-features:** Settings -> Language -> Transliteration
- **What it does:** readers use the right language.
- **Rules and edge cases:**
  1. Language tags are set, tested.
  2. No double reading, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. Fallback is the interface language, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** RMZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### RMZ-005 Reset

- **Parent / sub-features:** Settings -> Language -> Transliteration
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
- **Dependencies:** RMZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
