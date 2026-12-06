# 13.482 Score decimal places (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DFQ-002, DFQ-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DFQ block: how many decimals scores show. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DFQ-002 Rounding

- **Parent / sub-features:** Settings -> Language -> Score decimal places
- **What it does:** rounding is stated in text.
- **Rules and edge cases:**
  1. Raw values stay available, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; scores.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Rounding behavior (unit tests).
  - [ ] Rounding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Decimal mark follows the locale.

### DFQ-003 Digits

- **Parent / sub-features:** Settings -> Language -> Score decimal places
- **What it does:** digits and the decimal mark follow the locale.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; scores.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Decimal mark follows the locale.
