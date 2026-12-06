# 13.353 Greeting and honorific style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FYK-002, FYK-003, FYK-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FYK block: how the app addresses the person. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Time of day behavior (unit tests).
  - [ ] Time of day display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
