# 13.718 Icon label gap (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RQF-002, RQF-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RQF block: the space between an icon and its text. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RQF-002 Zoom

- **Parent / sub-features:** Settings -> Layout -> Icon label gap
- **What it does:** zoom keeps the layout usable.
- **Rules and edge cases:**
  1. No overlap or clipped text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Layout; buttons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Gap sits between icon and text in reading order.

### RQF-003 Limits

- **Parent / sub-features:** Settings -> Layout -> Icon label gap
- **What it does:** values stay inside a safe range.
- **Rules and edge cases:**
  1. The range is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Layout; buttons.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Gap sits between icon and text in reading order.
