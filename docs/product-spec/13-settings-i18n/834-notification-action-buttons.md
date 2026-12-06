# 13.834 Notification action buttons (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: EXX-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the EXX block: how many action buttons a notice shows. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### EXX-002 Errors

- **Parent / sub-features:** Settings -> Notifications -> Notification action buttons
- **What it does:** destructive actions are not offered here.
- **Rules and edge cases:**
  1. Only safe actions are listed, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; notices.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Errors behavior (unit tests).
  - [ ] Errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons run in reading order.
