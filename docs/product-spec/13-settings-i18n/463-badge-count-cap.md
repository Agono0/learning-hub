# 13.463 Badge count cap (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BDS-002, BDS-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BDS block: where a badge number stops growing. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BDS-002 Digits

- **Parent / sub-features:** Settings -> Notifications -> Badge count cap
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Plus sign is localized, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; badges.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Plus sign placement follows the direction.

### BDS-004 Width

- **Parent / sub-features:** Settings -> Notifications -> Badge count cap
- **What it does:** wide numbers never clip.
- **Rules and edge cases:**
  1. Badges grow or truncate cleanly, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Notifications; badges.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Width behavior (unit tests).
  - [ ] Width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Plus sign placement follows the direction.
