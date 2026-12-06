# 13.393 Print page size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KQT-002, KQT-003, KQT-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KQT block: which paper size printouts use. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KQT-002 Regional default

- **Parent / sub-features:** Settings -> Data -> Printing
- **What it does:** a regional default is a proposal.
- **Rules and edge cases:**
  1. The default follows the locale [unverified], tested.
  2. The choice is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Regional default behavior (unit tests).
  - [ ] Regional default display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQT-003 Fit

- **Parent / sub-features:** Settings -> Data -> Printing
- **What it does:** content fits the paper without cuts.
- **Rules and edge cases:**
  1. Tables reflow or split by row, tested.
  2. Tests cover each, tested.
  3. Margins are kept, tested.
  4. Preview shows page breaks, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Fit behavior (unit tests).
  - [ ] Fit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KQT-004 Orientation

- **Parent / sub-features:** Settings -> Data -> Printing
- **What it does:** orientation is a choice.
- **Rules and edge cases:**
  1. Portrait is the default, tested.
  2. Wide tables suggest landscape in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; print.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Orientation behavior (unit tests).
  - [ ] Orientation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
