# 13.824 Field copy button (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NWF-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NWF block: whether read only fields show a copy button. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NWF-002 Feedback

- **Parent / sub-features:** Settings -> Forms -> Field copy button
- **What it does:** a copy gives a short plain confirmation.
- **Rules and edge cases:**
  1. The confirmation follows the toast settings, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Forms; fields.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Feedback behavior (unit tests).
  - [ ] Feedback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.
