# 13.353 Greeting and honorific style (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: FYK-001+.

This file details the FYK block: how the app addresses the person. Every entry follows the entry template.

### FYK-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Greetings
- **What it does:** greetings use the first name, a formal form or no name.
- **Rules and edge cases:**
  1. First name is the default, tested.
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

### FYK-002 Name source

- **Parent / sub-features:** Settings -> Language -> Greetings
- **What it does:** the name is the learner's own entry.
- **Rules and edge cases:**
  1. No guessing from the account name, tested.
  2. Empty name shows a neutral greeting, tested.
  3. Tests cover each, tested.
  4. Order follows the name order setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** FYK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Name source behavior (unit tests).
  - [ ] Name source display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FYK-003 Formal form

- **Parent / sub-features:** Settings -> Language -> Greetings
- **What it does:** formal wording is optional.
- **Rules and edge cases:**
  1. It is a choice, tested.
  2. Titles are the learner's own entry, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. No gender is assumed, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** FYK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Formal form behavior (unit tests).
  - [ ] Formal form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FYK-004 Time of day

- **Parent / sub-features:** Settings -> Language -> Greetings
- **What it does:** greetings follow local time.
- **Rules and edge cases:**
  1. Wording follows the time zone setting, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Greeting can be turned off, tested.
  5. Spoken once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; wording.
- **Dependencies:** FYK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Time of day behavior (unit tests).
  - [ ] Time of day display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FYK-005 Reset

- **Parent / sub-features:** Settings -> Language -> Greetings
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
- **Dependencies:** FYK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
