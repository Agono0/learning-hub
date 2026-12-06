# 13.491 Diacritic insensitive search (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RXY-002, RXY-003, RXY-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RXY block: whether marks on letters matter in search. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RXY-002 Matching

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
- **What it does:** typing without marks finds marked text.
- **Rules and edge cases:**
  1. Typing marks narrows results, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Matching behavior (unit tests).
  - [ ] Matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### RXY-003 Letter variants

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
- **What it does:** common variants match.
- **Rules and edge cases:**
  1. The variant list is documented [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Letter variants behavior (unit tests).
  - [ ] Letter variants display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].

### RXY-004 Highlighting

- **Parent / sub-features:** Settings -> Language -> Diacritic insensitive search
- **What it does:** matches highlight the whole word.
- **Rules and edge cases:**
  1. Highlight follows the match highlight setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; search.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Highlighting behavior (unit tests).
  - [ ] Highlighting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Matching follows Arabic letter rules [unverified].
