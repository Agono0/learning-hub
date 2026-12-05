# 13.566 Font download prompt (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Entry ids: JYR-001+.

This file details the JYR block: whether a missing font may be fetched. Every entry follows the entry template.

### JYR-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Font download prompt
- **What it does:** ask first, fetch on Wi-Fi or never.
- **Rules and edge cases:**
  1. Ask first is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; fonts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JYR-002 Size

- **Parent / sub-features:** Settings -> Performance -> Font download prompt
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
- **Repo placement:** Settings -> Performance; fonts.
- **Dependencies:** JYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Size behavior (unit tests).
  - [ ] Size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JYR-003 Fallback

- **Parent / sub-features:** Settings -> Performance -> Font download prompt
- **What it does:** the fallback face works meanwhile.
- **Rules and edge cases:**
  1. No empty boxes, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; fonts.
- **Dependencies:** JYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Fallback behavior (unit tests).
  - [ ] Fallback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JYR-004 Privacy

- **Parent / sub-features:** Settings -> Performance -> Font download prompt
- **What it does:** only the font name is requested.
- **Rules and edge cases:**
  1. No account data is sent, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; fonts.
- **Dependencies:** JYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JYR-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Font download prompt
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
- **Repo placement:** Settings -> Performance; fonts.
- **Dependencies:** JYR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
