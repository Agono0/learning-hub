# 13.404 File size units (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YMJ-002, YMJ-003, YMJ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YMJ block: how file sizes are written. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YMJ-002 Digits

- **Parent / sub-features:** Settings -> Language -> File sizes
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Decimal mark follows the number setting, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Rounding is stated, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### YMJ-003 Unit names

- **Parent / sub-features:** Settings -> Language -> File sizes
- **What it does:** unit names are explained.
- **Rules and edge cases:**
  1. A short note says what each means, tested.
  2. Names localize, tested.
  3. Tests cover each, tested.
  4. Spoken in words, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Unit names behavior (unit tests).
  - [ ] Unit names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YMJ-004 Limits

- **Parent / sub-features:** Settings -> Language -> File sizes
- **What it does:** limits show in the same units.
- **Rules and edge cases:**
  1. Upload limits use the same unit, tested.
  2. Tests cover each, tested.
  3. Errors name the limit, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; data.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
