# 13.629 Settings search result style (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Entry ids: MHZ-001+.

This file details the MHZ block: how settings search results look. Every entry follows the entry template.

### MHZ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
- **What it does:** names only, names with path or names with a short note.
- **Rules and edge cases:**
  1. Names with path is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MHZ-002 Matching

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
- **What it does:** matches follow the diacritic rule.
- **Rules and edge cases:**
  1. Rule is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** MHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Matching behavior (unit tests).
  - [ ] Matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Path separator follows the reading direction [unverified].

### MHZ-003 Highlight

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
- **What it does:** matches highlight the whole word.
- **Rules and edge cases:**
  1. Highlight follows the match highlight setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** MHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Highlight behavior (unit tests).
  - [ ] Highlight display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Path separator follows the reading direction [unverified].

### MHZ-004 Keyboard

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
- **What it does:** results open by keyboard.
- **Rules and edge cases:**
  1. Focus lands on the setting, tested.
  2. Screen readers hear the path, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** MHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Path separator follows the reading direction [unverified].

### MHZ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Settings search result style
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
- **Repo placement:** Settings -> Reading; settings.
- **Dependencies:** MHZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
