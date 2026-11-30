# 13.626 Export reminder wording (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Entry ids: JDW-001+.

This file details the JDW block: how the reminder to export is phrased. Every entry follows the entry template.

### JDW-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Export reminder wording
- **What it does:** short or with the date of the last export.
- **Rules and edge cases:**
  1. With the date is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; backup.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JDW-002 Dates

- **Parent / sub-features:** Settings -> Language -> Export reminder wording
- **What it does:** dates follow the date settings.
- **Rules and edge cases:**
  1. Digits follow the numeral setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; backup.
- **Dependencies:** JDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dates behavior (unit tests).
  - [ ] Dates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### JDW-003 Honesty

- **Parent / sub-features:** Settings -> Language -> Export reminder wording
- **What it does:** the text states only what is known.
- **Rules and edge cases:**
  1. No data counts are guessed, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; backup.
- **Dependencies:** JDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### JDW-004 Screen readers

- **Parent / sub-features:** Settings -> Language -> Export reminder wording
- **What it does:** the reminder is announced politely.
- **Rules and edge cases:**
  1. Announcement follows the politeness setting, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; backup.
- **Dependencies:** JDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text follows the reading direction.

### JDW-005 Reset

- **Parent / sub-features:** Settings -> Language -> Export reminder wording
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
- **Repo placement:** Settings -> Language; backup.
- **Dependencies:** JDW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
