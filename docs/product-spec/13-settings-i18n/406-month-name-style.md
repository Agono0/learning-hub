# 13.406 Month name style (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: BPL-001+.

This file details the BPL block: how month names are written. Every entry follows the entry template.

### BPL-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Month names
- **What it does:** months show as full names, short names or numbers.
- **Rules and edge cases:**
  1. Full names is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BPL-002 Calendar systems

- **Parent / sub-features:** Settings -> Language -> Month names
- **What it does:** names follow the chosen calendar.
- **Rules and edge cases:**
  1. Gregorian and Hijri names are separate, tested.
  2. Names are proposals [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** BPL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Calendar systems behavior (unit tests).
  - [ ] Calendar systems display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BPL-003 Regional names

- **Parent / sub-features:** Settings -> Language -> Month names
- **What it does:** regional spellings are a choice.
- **Rules and edge cases:**
  1. The choice is the learner's, tested.
  2. Fallback is the standard spelling, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** BPL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Regional names behavior (unit tests).
  - [ ] Regional names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Spellings follow the locale [unverified].

### BPL-004 Spoken form

- **Parent / sub-features:** Settings -> Language -> Month names
- **What it does:** months are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say the name, tested.
  2. Tests cover each, tested.
  3. No number reading, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** BPL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BPL-005 Reset

- **Parent / sub-features:** Settings -> Language -> Month names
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
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** BPL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
