# 13.377 Screen reader verbosity (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: QSB-001+.

This file details the QSB block: how much detail screen readers hear. Every entry follows the entry template.

### QSB-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
- **What it does:** verbosity is short, standard or detailed.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### QSB-002 Short form

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
- **What it does:** short form keeps names and states.
- **Rules and edge cases:**
  1. Hints and positions are trimmed, tested.
  2. Names never go, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** QSB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Short form behavior (unit tests).
  - [ ] Short form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### QSB-003 Detailed form

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
- **What it does:** detailed form adds hints and position.
- **Rules and edge cases:**
  1. Count and position are spoken, tested.
  2. Hints are plain, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** QSB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Detailed form behavior (unit tests).
  - [ ] Detailed form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### QSB-004 Language

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
- **What it does:** speech uses the right language tags.
- **Rules and edge cases:**
  1. Arabic and English parts are tagged, tested.
  2. Digits are read as numbers, tested.
  3. Tests cover each, tested.
  4. Fallback is the interface language, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** QSB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tags follow the text language.

### QSB-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Screen reader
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
- **Repo placement:** Settings -> Accessibility; speech.
- **Dependencies:** QSB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
