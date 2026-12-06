# 13.444 Small caps display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: EZR-003, EZR-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the EZR block: whether some labels use small capital letters. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### EZR-003 Search and copy

- **Parent / sub-features:** Settings -> Reading -> Small caps
- **What it does:** text stays as typed.
- **Rules and edge cases:**
  1. Copy gives the original case, tested.
  2. Search ignores display case, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Search and copy behavior (unit tests).
  - [ ] Search and copy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic is never changed.

### EZR-004 Fonts

- **Parent / sub-features:** Settings -> Reading -> Small caps
- **What it does:** faces without small caps fall back cleanly.
- **Rules and edge cases:**
  1. No faux small caps [unverified], tested.
  2. Tests cover the fallback, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Fonts behavior (unit tests).
  - [ ] Fonts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic is never changed.
