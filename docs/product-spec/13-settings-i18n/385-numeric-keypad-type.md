# 13.385 Numeric keypad type (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZBG-002, ZBG-003, ZBG-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZBG block: which on-screen keys numeric fields show. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZBG-002 Digit sets

- **Parent / sub-features:** Settings -> Interface -> Number entry
- **What it does:** the pad follows the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets can be typed, tested.
  2. Output is cleaned, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digit sets behavior (unit tests).
  - [ ] Digit sets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### ZBG-003 Decimal and sign

- **Parent / sub-features:** Settings -> Interface -> Number entry
- **What it does:** decimal and minus keys appear when needed.
- **Rules and edge cases:**
  1. Keys follow the field's rule, tested.
  2. The decimal mark follows the number setting, tested.
  3. Tests cover each, tested.
  4. Help text names the keys, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Decimal and sign behavior (unit tests).
  - [ ] Decimal and sign display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### ZBG-004 Switch to full keyboard

- **Parent / sub-features:** Settings -> Interface -> Number entry
- **What it does:** the full keyboard is always one tap away.
- **Rules and edge cases:**
  1. A labeled key switches, tested.
  2. Typed text is kept, tested.
  3. Tests cover each, tested.
  4. Focus is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; touch.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Switch to full keyboard behavior (unit tests).
  - [ ] Switch to full keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
