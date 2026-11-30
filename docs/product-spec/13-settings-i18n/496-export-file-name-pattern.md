# 13.496 Export file name pattern (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: XDF-001+.

This file details the XDF block: how exported files are named. Every entry follows the entry template.

### XDF-001 Style choices

- **Parent / sub-features:** Settings -> Data -> Export file name pattern
- **What it does:** names use the title, the date or both.
- **Rules and edge cases:**
  1. Title and date is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### XDF-002 Characters

- **Parent / sub-features:** Settings -> Data -> Export file name pattern
- **What it does:** names stay safe for every system.
- **Rules and edge cases:**
  1. Unsafe characters are replaced, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** XDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Characters behavior (unit tests).
  - [ ] Characters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### XDF-003 Language

- **Parent / sub-features:** Settings -> Data -> Export file name pattern
- **What it does:** Arabic titles stay readable.
- **Rules and edge cases:**
  1. Names keep Arabic letters, tested.
  2. Digits follow the numeral setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** XDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### XDF-004 Length

- **Parent / sub-features:** Settings -> Data -> Export file name pattern
- **What it does:** long names are shortened safely.
- **Rules and edge cases:**
  1. The extension is kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** XDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Length behavior (unit tests).
  - [ ] Length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names are isolated from surrounding text.

### XDF-005 Reset

- **Parent / sub-features:** Settings -> Data -> Export file name pattern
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
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** XDF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
