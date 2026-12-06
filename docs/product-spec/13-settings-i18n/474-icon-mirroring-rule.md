# 13.474 Icon mirroring rule (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: TVG-002, TVG-003, TVG-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the TVG block: which icons flip in right-to-left layouts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### TVG-002 Directional icons

- **Parent / sub-features:** Settings -> Language -> Icon mirroring rule
- **What it does:** arrows and back marks mirror.
- **Rules and edge cases:**
  1. The list of mirrored icons is documented, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; icons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Directional icons behavior (unit tests).
  - [ ] Directional icons display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TVG-003 Fixed icons

- **Parent / sub-features:** Settings -> Language -> Icon mirroring rule
- **What it does:** clocks, logos and media marks stay fixed.
- **Rules and edge cases:**
  1. The rule is stated in text [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; icons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Fixed icons behavior (unit tests).
  - [ ] Fixed icons display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TVG-004 Consistency

- **Parent / sub-features:** Settings -> Language -> Icon mirroring rule
- **What it does:** one rule covers the whole app.
- **Rules and edge cases:**
  1. New icons declare their type, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; icons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.
