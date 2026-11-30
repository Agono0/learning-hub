# 13.350 Offline indicator style (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: NRZ-001+.

This file details the NRZ block: how the app shows it is offline. Every entry follows the entry template.

### NRZ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Connection
- **What it does:** offline shows a banner, a small icon with text, or nothing until needed.
- **Rules and edge cases:**
  1. Small icon with text is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NRZ-002 Indicator text

- **Parent / sub-features:** Settings -> Interface -> Connection
- **What it does:** state is text.
- **Rules and edge cases:**
  1. Text says offline or online, tested.
  2. Text localizes, tested.
  3. Tests cover each, tested.
  4. Screen readers hear changes once, tested.
  5. Color is not the only cue, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** NRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Indicator text behavior (unit tests).
  - [ ] Indicator text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NRZ-003 What still works

- **Parent / sub-features:** Settings -> Interface -> Connection
- **What it does:** the indicator says what works offline.
- **Rules and edge cases:**
  1. A short list is available, tested.
  2. Pending changes show as a count, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** NRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] What still works behavior (unit tests).
  - [ ] What still works display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### NRZ-004 Return online

- **Parent / sub-features:** Settings -> Interface -> Connection
- **What it does:** coming back online is calm.
- **Rules and edge cases:**
  1. Sync status shows as text, tested.
  2. Conflicts ask first, tested.
  3. Tests cover each, tested.
  4. No data is lost, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** NRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Return online behavior (unit tests).
  - [ ] Return online display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### NRZ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Connection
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
- **Repo placement:** Settings -> Interface; feedback.
- **Dependencies:** NRZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
