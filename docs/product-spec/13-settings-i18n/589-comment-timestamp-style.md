# 13.589 Comment timestamp style (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: RJB-001+.

This file details the RJB block: how comment times are written. Every entry follows the entry template.

### RJB-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Comment timestamp style
- **What it does:** relative, exact or both.
- **Rules and edge cases:**
  1. Relative is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; comments.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RJB-002 Wording

- **Parent / sub-features:** Settings -> Language -> Comment timestamp style
- **What it does:** relative wording follows its setting.
- **Rules and edge cases:**
  1. Wording is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; comments.
- **Dependencies:** RJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits keep their own direction.

### RJB-003 Exact time

- **Parent / sub-features:** Settings -> Language -> Comment timestamp style
- **What it does:** exact time is always on focus.
- **Rules and edge cases:**
  1. Time zone label follows its setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; comments.
- **Dependencies:** RJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Exact time behavior (unit tests).
  - [ ] Exact time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits keep their own direction.

### RJB-004 Digits

- **Parent / sub-features:** Settings -> Language -> Comment timestamp style
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; comments.
- **Dependencies:** RJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits keep their own direction.

### RJB-005 Reset

- **Parent / sub-features:** Settings -> Language -> Comment timestamp style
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
- **Repo placement:** Settings -> Language; comments.
- **Dependencies:** RJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
