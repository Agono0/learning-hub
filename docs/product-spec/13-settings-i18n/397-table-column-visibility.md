# 13.397 Table column visibility (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: PCX-001+.

This file details the PCX block: which columns a table shows. Every entry follows the entry template.

### PCX-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Table columns
- **What it does:** tables show all columns, a compact set or a saved choice.
- **Rules and edge cases:**
  1. A saved choice is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PCX-002 Menu

- **Parent / sub-features:** Settings -> Interface -> Table columns
- **What it does:** a text menu lists columns.
- **Rules and edge cases:**
  1. Each has a checkbox, tested.
  2. Required columns cannot be hidden, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** PCX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Menu behavior (unit tests).
  - [ ] Menu display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### PCX-003 Persistence

- **Parent / sub-features:** Settings -> Interface -> Table columns
- **What it does:** the choice persists per table.
- **Rules and edge cases:**
  1. Per device, tested.
  2. Cleared with one action, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** PCX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Persistence behavior (unit tests).
  - [ ] Persistence display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PCX-004 Print

- **Parent / sub-features:** Settings -> Interface -> Table columns
- **What it does:** printing follows the choice.
- **Rules and edge cases:**
  1. Hidden columns do not print, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** PCX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PCX-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Table columns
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
- **Repo placement:** Settings -> Interface; tables.
- **Dependencies:** PCX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
