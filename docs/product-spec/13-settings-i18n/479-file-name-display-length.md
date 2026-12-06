# 13.479 File name display length (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZAM-002, ZAM-003, ZAM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZAM block: how long file names are shown. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZAM-002 Extension

- **Parent / sub-features:** Settings -> Reading -> File name display length
- **What it does:** the extension is always kept.
- **Rules and edge cases:**
  1. Short forms never hide it, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Extension behavior (unit tests).
  - [ ] Extension display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### ZAM-003 Mixed text

- **Parent / sub-features:** Settings -> Reading -> File name display length
- **What it does:** Arabic names keep their order.
- **Rules and edge cases:**
  1. Direction isolation applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### ZAM-004 Full name

- **Parent / sub-features:** Settings -> Reading -> File name display length
- **What it does:** the full name is always reachable.
- **Rules and edge cases:**
  1. Tooltip or detail shows it, tested.
  2. Screen readers hear it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; files.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Full name behavior (unit tests).
  - [ ] Full name display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.
