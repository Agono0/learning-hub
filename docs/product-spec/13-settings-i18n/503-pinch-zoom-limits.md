# 13.503 Pinch zoom limits (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GNP-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GNP block: how far pinch zoom may go. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GNP-002 Floor

- **Parent / sub-features:** Settings -> Accessibility -> Pinch zoom limits
- **What it does:** the zoom floor never blocks text size needs.
- **Rules and edge cases:**
  1. Large zoom is always allowed, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Floor behavior (unit tests).
  - [ ] Floor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
