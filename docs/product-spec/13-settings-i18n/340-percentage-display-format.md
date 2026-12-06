# 13.340 Percentage display format (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BFL-002, BFL-003, BFL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BFL block: how percent values are written. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BFL-002 Sign position

- **Parent / sub-features:** Settings -> Interface -> Percent values
- **What it does:** the percent sign follows the locale.
- **Rules and edge cases:**
  1. Arabic shows the sign by locale rules [unverified], tested.
  2. Space rules follow the locale, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Sign position behavior (unit tests).
  - [ ] Sign position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sign position follows the locale.

### BFL-003 Decimals

- **Parent / sub-features:** Settings -> Interface -> Percent values
- **What it does:** decimals follow the number setting.
- **Rules and edge cases:**
  1. Decimal mark follows the setting, tested.
  2. Digits follow the numeral setting, tested.
  3. Rounding never hides a fail, tested.
  4. Tests cover each, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Decimals behavior (unit tests).
  - [ ] Decimals display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### BFL-004 Spoken form

- **Parent / sub-features:** Settings -> Interface -> Percent values
- **What it does:** percent values are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say percent, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Fractions are read as fractions, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; results.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.
