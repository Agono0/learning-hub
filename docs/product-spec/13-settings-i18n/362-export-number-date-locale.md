# 13.362 Export number and date locale (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: QLX-001+.

This file details the QLX block: which number and date forms exported files use. Every entry follows the entry template.

### QLX-001 Style choices

- **Parent / sub-features:** Settings -> Data -> Export formats
- **What it does:** exports use the app locale, a neutral machine form or both.
- **Rules and edge cases:**
  1. Both is the default, tested.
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

### QLX-002 Machine form

- **Parent / sub-features:** Settings -> Data -> Export formats
- **What it does:** the neutral form is always included.
- **Rules and edge cases:**
  1. Dates use a standard form, tested.
  2. Numbers use a plain digit form, tested.
  3. Tests cover each, tested.
  4. Headers state the form, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** QLX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Machine form behavior (unit tests).
  - [ ] Machine form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QLX-003 Readable form

- **Parent / sub-features:** Settings -> Data -> Export formats
- **What it does:** the readable form follows the settings.
- **Rules and edge cases:**
  1. Digit set follows the numeral setting, tested.
  2. Dates follow the date format, tested.
  3. Tests cover each, tested.
  4. Preview shows a sample, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** QLX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Readable form behavior (unit tests).
  - [ ] Readable form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QLX-004 Encoding

- **Parent / sub-features:** Settings -> Data -> Export formats
- **What it does:** files open correctly in common tools.
- **Rules and edge cases:**
  1. Text uses a standard encoding, tested.
  2. Arabic text keeps its order, tested.
  3. Tests cover each, tested.
  4. The file says what it holds, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Data; export.
- **Dependencies:** QLX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Encoding behavior (unit tests).
  - [ ] Encoding display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order is kept.

### QLX-005 Reset

- **Parent / sub-features:** Settings -> Data -> Export formats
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
- **Dependencies:** QLX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
