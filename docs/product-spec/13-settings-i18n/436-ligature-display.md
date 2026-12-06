# 13.436 Ligature display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QGL-002, QGL-003, QGL-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QGL block: whether joined letter forms are used. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QGL-002 Not changing text

- **Parent / sub-features:** Settings -> Language -> Ligatures
- **What it does:** ligatures are display only.
- **Rules and edge cases:**
  1. Copy gives plain letters, tested.
  2. Search matches plain letters, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not changing text behavior (unit tests).
  - [ ] Not changing text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text stays as typed.

### QGL-003 Fonts

- **Parent / sub-features:** Settings -> Language -> Ligatures
- **What it does:** support depends on the font.
- **Rules and edge cases:**
  1. Fallback is standard forms [unverified], tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Fonts behavior (unit tests).
  - [ ] Fonts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Forms follow the font rules [unverified].

### QGL-004 Readability

- **Parent / sub-features:** Settings -> Language -> Ligatures
- **What it does:** off is available for learners who prefer it.
- **Rules and edge cases:**
  1. The choice persists per device, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Help text explains, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
