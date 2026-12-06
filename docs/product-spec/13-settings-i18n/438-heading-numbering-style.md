# 13.438 Heading numbering style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SJN-002, SJN-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SJN block: whether headings show numbers. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SJN-002 Digits

- **Parent / sub-features:** Settings -> Reading -> Heading numbers
- **What it does:** numbers follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Separators follow the locale, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### SJN-003 Arabic letters

- **Parent / sub-features:** Settings -> Reading -> Heading numbers
- **What it does:** letter forms are an option.
- **Rules and edge cases:**
  1. Arabic letters follow their usual order [unverified], tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Fallback is digits, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic letters behavior (unit tests).
  - [ ] Arabic letters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Letters follow the language rules [unverified].
