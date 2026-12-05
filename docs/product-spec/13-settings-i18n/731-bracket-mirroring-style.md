# 13.731 Bracket mirroring style (detailed entries)

Header: repo checked at commit 7c3c275. Template: `../00-entry-template.md`. Entry ids: QRW-001+.

This file details the QRW block: how brackets show in mixed direction text. Every entry follows the entry template.

### QRW-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Bracket mirroring style
- **What it does:** follow the text or follow the interface.
- **Rules and edge cases:**
  1. Follow the text is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; mixed text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QRW-002 Correctness

- **Parent / sub-features:** Settings -> Language -> Bracket mirroring style
- **What it does:** brackets pair visually with their content.
- **Rules and edge cases:**
  1. Mixed direction samples are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; mixed text.
- **Dependencies:** QRW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Correctness behavior (unit tests).
  - [ ] Correctness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Brackets mirror with the surrounding text direction.

### QRW-003 Screen readers

- **Parent / sub-features:** Settings -> Language -> Bracket mirroring style
- **What it does:** the choice is read as intended.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; mixed text.
- **Dependencies:** QRW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Brackets mirror with the surrounding text direction.

### QRW-004 Scope

- **Parent / sub-features:** Settings -> Language -> Bracket mirroring style
- **What it does:** the setting is separate from the app language.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; mixed text.
- **Dependencies:** QRW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Brackets mirror with the surrounding text direction.

### QRW-005 Reset

- **Parent / sub-features:** Settings -> Language -> Bracket mirroring style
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
- **Repo placement:** Settings -> Language; mixed text.
- **Dependencies:** QRW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
