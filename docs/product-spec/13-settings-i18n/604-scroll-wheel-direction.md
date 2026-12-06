# 13.604 Scroll wheel direction (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RKC-003, RKC-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RKC block: which way content moves with the wheel. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RKC-003 Horizontal

- **Parent / sub-features:** Settings -> Accessibility -> Scroll wheel direction
- **What it does:** horizontal scroll follows the same choice.
- **Rules and edge cases:**
  1. Mirrored layouts are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Horizontal behavior (unit tests).
  - [ ] Horizontal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Horizontal scroll respects the reading direction [unverified].

### RKC-004 Preview

- **Parent / sub-features:** Settings -> Accessibility -> Scroll wheel direction
- **What it does:** a test area shows the direction.
- **Rules and edge cases:**
  1. The test area logs nothing, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Preview behavior (unit tests).
  - [ ] Preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Horizontal scroll respects the reading direction [unverified].
