# 13.359 Gender neutral wording choice (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: MGH-001+.

This file details the MGH block: how the app words sentences that address the person. Every entry follows the entry template.

### MGH-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Wording
- **What it does:** wording is neutral, masculine or feminine where the language needs a form.
- **Rules and edge cases:**
  1. Neutral is the default, tested.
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

### MGH-002 Neutral forms

- **Parent / sub-features:** Settings -> Language -> Wording
- **What it does:** neutral forms are always available.
- **Rules and edge cases:**
  1. Forms avoid gendered verbs where possible, tested.
  2. Where not possible, plural or a label is used, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** MGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Neutral forms behavior (unit tests).
  - [ ] Neutral forms display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Forms follow the language rules.

### MGH-003 Own choice

- **Parent / sub-features:** Settings -> Language -> Wording
- **What it does:** only the learner's own choice is used.
- **Rules and edge cases:**
  1. No guessing from names, tested.
  2. The choice is private, tested.
  3. Tests cover each, tested.
  4. It can be changed any time, tested.
  5. It is never shared, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** MGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Own choice behavior (unit tests).
  - [ ] Own choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MGH-004 Other people

- **Parent / sub-features:** Settings -> Language -> Wording
- **What it does:** wording about other people stays neutral.
- **Rules and edge cases:**
  1. Teacher and classmate wording is neutral, tested.
  2. Names are shown as entered, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. No inferred gender, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** MGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Other people behavior (unit tests).
  - [ ] Other people display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MGH-005 Reset

- **Parent / sub-features:** Settings -> Language -> Wording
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
- **Dependencies:** MGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
