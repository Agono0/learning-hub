# 13.407 Weekday label length (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: CQM-001+.

This file details the CQM block: how weekday names are cut. Every entry follows the entry template.

### CQM-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Weekdays
- **What it does:** weekdays show in full, short or as one letter.
- **Rules and edge cases:**
  1. Short is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CQM-002 Clarity

- **Parent / sub-features:** Settings -> Language -> Weekdays
- **What it does:** short forms stay unambiguous.
- **Rules and edge cases:**
  1. One-letter forms are never used alone for screen readers, tested.
  2. Full name is the accessible name, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** CQM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### CQM-003 Week start

- **Parent / sub-features:** Settings -> Language -> Weekdays
- **What it does:** order follows the week start setting.
- **Rules and edge cases:**
  1. Order is stated in text, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Grids mirror in right-to-left locales, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** CQM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Week start behavior (unit tests).
  - [ ] Week start display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grids mirror.

### CQM-004 Width

- **Parent / sub-features:** Settings -> Language -> Weekdays
- **What it does:** labels fit the cell.
- **Rules and edge cases:**
  1. No clipping, tested.
  2. Wrap or switch form, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** CQM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Width behavior (unit tests).
  - [ ] Width display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CQM-005 Reset

- **Parent / sub-features:** Settings -> Language -> Weekdays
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
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** CQM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
