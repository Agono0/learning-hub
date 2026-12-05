# 13.414 Inline validation timing (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: LTZ-001+.

This file details the LTZ block: when fields check what was typed. Every entry follows the entry template.

### LTZ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Validation
- **What it does:** checks run on leaving a field, while typing after a pause or on submit.
- **Rules and edge cases:**
  1. On leaving a field is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LTZ-002 Calm wording

- **Parent / sub-features:** Settings -> Interface -> Validation
- **What it does:** messages are not shown mid-word.
- **Rules and edge cases:**
  1. A pause rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Messages are plain, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LTZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Calm wording behavior (unit tests).
  - [ ] Calm wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LTZ-003 Screen readers

- **Parent / sub-features:** Settings -> Interface -> Validation
- **What it does:** messages are linked to fields.
- **Rules and edge cases:**
  1. Spoken once, tested.
  2. Fixing clears the message, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LTZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### LTZ-004 Arabic input

- **Parent / sub-features:** Settings -> Interface -> Validation
- **What it does:** composition is never interrupted.
- **Rules and edge cases:**
  1. Checks wait for the end of composition, tested.
  2. Tests cover each, tested.
  3. Mixed scripts behave the same, tested.
  4. No lost text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LTZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic input behavior (unit tests).
  - [ ] Arabic input display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Composition is respected.

### LTZ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Validation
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** LTZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
