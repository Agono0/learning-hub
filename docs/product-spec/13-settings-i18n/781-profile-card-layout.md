# 13.781 Profile card layout (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RRJ-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RRJ block: how the profile card is laid out. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RRJ-002 Privacy

- **Parent / sub-features:** Settings -> Home -> Profile card layout
- **What it does:** the card shows only chosen fields.
- **Rules and edge cases:**
  1. Fields are user chosen, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Home; profile.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Photo sits on the reading start side.
