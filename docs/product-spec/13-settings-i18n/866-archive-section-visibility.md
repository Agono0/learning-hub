# 13.866 Archive section visibility (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GQA-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GQA block: whether an archive section shows in lists. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GQA-002 Access

- **Parent / sub-features:** Settings -> Library -> Archive section visibility
- **What it does:** archived items stay reachable.
- **Rules and edge cases:**
  1. A labelled link exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Library; archive.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
