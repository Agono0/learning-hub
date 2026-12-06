# 13.434 Mixed script font pairing (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NDJ-002, NDJ-003, NDJ-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NDJ block: how Arabic and Latin fonts are matched in one line. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NDJ-002 Height match

- **Parent / sub-features:** Settings -> Language -> Font pairing
- **What it does:** Latin letters match the Arabic size.
- **Rules and edge cases:**
  1. Scale adjustment is tested, tested.
  2. Lines keep one height, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Height match behavior (unit tests).
  - [ ] Height match display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Sizes are balanced.

### NDJ-003 Digits

- **Parent / sub-features:** Settings -> Language -> Font pairing
- **What it does:** digits keep the chosen set and style.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NDJ-004 Missing glyphs

- **Parent / sub-features:** Settings -> Language -> Font pairing
- **What it does:** missing glyphs fall back safely.
- **Rules and edge cases:**
  1. No empty boxes in tests, tested.
  2. Fallback order is listed, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Missing glyphs behavior (unit tests).
  - [ ] Missing glyphs display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
