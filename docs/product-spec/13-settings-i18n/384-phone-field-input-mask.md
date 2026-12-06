# 13.384 Phone field input mask (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YZF-002, YZF-003, YZF-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YZF block: how phone numbers are typed and shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YZF-002 Digits

- **Parent / sub-features:** Settings -> Language -> Phone fields
- **What it does:** both digit sets are read.
- **Rules and edge cases:**
  1. Output follows the numeral setting, tested.
  2. Tests cover each, tested.
  3. Paste is cleaned, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### YZF-003 Country codes

- **Parent / sub-features:** Settings -> Language -> Phone fields
- **What it does:** country codes are explicit.
- **Rules and edge cases:**
  1. The code is a separate field or a plus sign, tested.
  2. No guessing from the device, tested.
  3. Tests cover each, tested.
  4. Examples follow the locale, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Country codes behavior (unit tests).
  - [ ] Country codes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### YZF-004 Direction

- **Parent / sub-features:** Settings -> Language -> Phone fields
- **What it does:** numbers keep left to right order inside Arabic text.
- **Rules and edge cases:**
  1. Isolation marks are used, tested.
  2. Copy keeps the order, tested.
  3. Tests cover each, tested.
  4. Spoken digit by digit, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Direction behavior (unit tests).
  - [ ] Direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers keep their order.
