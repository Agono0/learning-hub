# 13.416 Search match highlight (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NWC-002, NWC-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NWC block: how matched words show in results. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NWC-002 Not color alone

- **Parent / sub-features:** Settings -> Search -> Highlights
- **What it does:** highlights do not rely on color.
- **Rules and edge cases:**
  1. Weight or underline carries meaning, tested.
  2. Contrast is kept, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NWC-003 Arabic matching

- **Parent / sub-features:** Settings -> Search -> Highlights
- **What it does:** highlights cover the matched letters.
- **Rules and edge cases:**
  1. Marks on letters are included, tested.
  2. Joined letters are not split [unverified], tested.
  3. Tests cover each, tested.
  4. Direction is kept, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; results.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Arabic matching behavior (unit tests).
  - [ ] Arabic matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Highlights follow Arabic joins.
