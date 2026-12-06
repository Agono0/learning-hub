# 13.634 Settings search language (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SNG-002, SNG-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SNG block: which languages settings search matches. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SNG-002 Matching

- **Parent / sub-features:** Settings -> Language -> Settings search language
- **What it does:** matching ignores marks by default.
- **Rules and edge cases:**
  1. Rule follows the diacritic setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Matching behavior (unit tests).
  - [ ] Matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### SNG-003 Names

- **Parent / sub-features:** Settings -> Language -> Settings search language
- **What it does:** results show the name in the app language.
- **Rules and edge cases:**
  1. No mixed labels, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; settings.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].
