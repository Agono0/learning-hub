# 13.509 Welcome back message (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: PWX-001+.

This file details the PWX block: whether a greeting shows when you return. Every entry follows the entry template.

### PWX-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Welcome back message
- **What it does:** a greeting shows, shows once per day or is hidden.
- **Rules and edge cases:**
  1. Once per day is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PWX-002 Tone

- **Parent / sub-features:** Settings -> Appearance -> Welcome back message
- **What it does:** wording is short and plain.
- **Rules and edge cases:**
  1. No streak pressure, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** PWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tone behavior (unit tests).
  - [ ] Tone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### PWX-003 Language

- **Parent / sub-features:** Settings -> Appearance -> Welcome back message
- **What it does:** the greeting follows the app language.
- **Rules and edge cases:**
  1. Honorific style follows its setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** PWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### PWX-004 Screen readers

- **Parent / sub-features:** Settings -> Appearance -> Welcome back message
- **What it does:** the greeting is not announced on every load.
- **Rules and edge cases:**
  1. Politeness follows its setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** PWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### PWX-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Welcome back message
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
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** PWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
