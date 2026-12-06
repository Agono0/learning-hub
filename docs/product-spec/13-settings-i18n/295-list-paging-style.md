# 13.295 List paging style (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FMS-001, FMS-002, FMS-003, FMS-004, FMS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FMS block: pages or endless scrolling for long lists. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FMS-001 Paging choice

- **Parent / sub-features:** Settings -> Interface -> Long lists
- **What it does:** lists use pages or load more on scroll.
- **Rules and edge cases:**
  1. Pages are the default, tested.
  2. Load more is an option, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Keyboard users can always reach the footer, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; long lists.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Paging choice behavior (unit tests).
  - [ ] Paging choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Page controls mirror in RTL.

### FMS-002 Page size

- **Parent / sub-features:** Settings -> Interface -> Long lists
- **What it does:** a page holds twenty-five, fifty or one hundred rows.
- **Rules and edge cases:**
  1. Fifty is the default, tested.
  2. Values are proposals [unverified], tested.
  3. The choice persists per device, tested.
  4. Tests cover each, tested.
  5. Large pages keep scroll position, tested.
- **Data:** Per-device size.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Interface; long lists.
- **Dependencies:** FMS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Page size behavior (unit tests).
  - [ ] Page size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### FMS-003 Position keeping

- **Parent / sub-features:** Settings -> Interface -> Long lists
- **What it does:** going back returns to the same place.
- **Rules and edge cases:**
  1. Scroll and page are restored, tested.
  2. Restore is local, tested.
  3. Tests cover each, tested.
  4. Deleted rows do not break restore, tested.
  5. Screen readers hear the restored place, tested.
- **Data:** Local values.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; long lists.
- **Dependencies:** FMS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Position keeping behavior (unit tests).
  - [ ] Position keeping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FMS-004 Counts and status

- **Parent / sub-features:** Settings -> Interface -> Long lists
- **What it does:** lists show the total and the shown range.
- **Rules and edge cases:**
  1. Counts are text, tested.
  2. Range updates on paging, tested.
  3. Loading state is clear, tested.
  4. Tests cover each, tested.
  5. Screen readers hear the range, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; long lists.
- **Dependencies:** FMS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Counts and status behavior (unit tests).
  - [ ] Counts and status display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### FMS-005 Paging reset

- **Parent / sub-features:** Settings -> Interface -> Long lists
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Interface; long lists.
- **Dependencies:** FMS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Paging reset behavior (unit tests).
  - [ ] Paging reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
