# 13.511 Quick language switch (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: RYZ-001+.

This file details the RYZ block: whether a fast language toggle is shown. Every entry follows the entry template.

### RYZ-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Quick language switch
- **What it does:** the toggle is hidden or shown in the header.
- **Rules and edge cases:**
  1. Hidden is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RYZ-002 Languages

- **Parent / sub-features:** Settings -> Language -> Quick language switch
- **What it does:** the toggle lists chosen languages only.
- **Rules and edge cases:**
  1. The list comes from the language settings, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** RYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Languages behavior (unit tests).
  - [ ] Languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout mirrors at once.

### RYZ-003 Names

- **Parent / sub-features:** Settings -> Language -> Quick language switch
- **What it does:** each language shows in its own script.
- **Rules and edge cases:**
  1. Names are not translated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** RYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Names behavior (unit tests).
  - [ ] Names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout mirrors at once.

### RYZ-004 State

- **Parent / sub-features:** Settings -> Language -> Quick language switch
- **What it does:** switching keeps the current page.
- **Rules and edge cases:**
  1. Direction updates at once, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** RYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] State behavior (unit tests).
  - [ ] State display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout mirrors at once.

### RYZ-005 Reset

- **Parent / sub-features:** Settings -> Language -> Quick language switch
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
- **Repo placement:** Settings -> Language; language.
- **Dependencies:** RYZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
