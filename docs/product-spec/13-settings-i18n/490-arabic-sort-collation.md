# 13.490 Arabic sort collation (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QWX-002, QWX-003, QWX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QWX block: how Arabic words are ordered in lists. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QWX-002 Rules

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
- **What it does:** the rule set is stated in text.
- **Rules and edge cases:**
  1. Letter variants are grouped as the locale does [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Rules behavior (unit tests).
  - [ ] Rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### QWX-003 Marks

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
- **What it does:** marks do not change the order.
- **Rules and edge cases:**
  1. Tashkeel is ignored in sorting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].

### QWX-004 Mixed text

- **Parent / sub-features:** Settings -> Language -> Arabic sort collation
- **What it does:** Latin and Arabic sort in stated groups.
- **Rules and edge cases:**
  1. Group order is stated, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; sorting.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the locale [unverified].
