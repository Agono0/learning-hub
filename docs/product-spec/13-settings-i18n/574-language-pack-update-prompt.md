# 13.574 Language pack update prompt (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Entry ids: SJB-001+.

This file details the SJB block: whether updated language packs are offered. Every entry follows the entry template.

### SJB-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Language pack update prompt
- **What it does:** ask first, update on Wi-Fi or never.
- **Rules and edge cases:**
  1. Ask first is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; packs.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SJB-002 Size

- **Parent / sub-features:** Settings -> Language -> Language pack update prompt
- **What it does:** the size is shown before asking.
- **Rules and edge cases:**
  1. Units follow the file size units setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; packs.
- **Dependencies:** SJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SJB-003 Safety

- **Parent / sub-features:** Settings -> Language -> Language pack update prompt
- **What it does:** the old pack works until the update ends.
- **Rules and edge cases:**
  1. No half updated state, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; packs.
- **Dependencies:** SJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Safety behavior (unit tests).
  - [ ] Safety display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SJB-004 Notice

- **Parent / sub-features:** Settings -> Language -> Language pack update prompt
- **What it does:** a plain line says what changed.
- **Rules and edge cases:**
  1. Details are optional, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; packs.
- **Dependencies:** SJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Notice behavior (unit tests).
  - [ ] Notice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SJB-005 Reset

- **Parent / sub-features:** Settings -> Language -> Language pack update prompt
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
- **Repo placement:** Settings -> Language; packs.
- **Dependencies:** SJB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
