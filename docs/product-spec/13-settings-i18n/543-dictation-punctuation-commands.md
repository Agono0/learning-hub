# 13.543 Dictation punctuation commands (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: RGZ-001+.

This file details the RGZ block: whether spoken punctuation words insert marks. Every entry follows the entry template.

### RGZ-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
- **What it does:** commands are off, on or auto.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RGZ-002 Languages

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
- **What it does:** command words follow the dictation language.
- **Rules and edge cases:**
  1. Arabic command words are proposals [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** RGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Languages behavior (unit tests).
  - [ ] Languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Arabic punctuation style.

### RGZ-003 Risk

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
- **What it does:** accidental marks are avoided.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. Undo removes a mark in one step, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** RGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Risk behavior (unit tests).
  - [ ] Risk display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Arabic punctuation style.

### RGZ-004 Marks

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
- **What it does:** Arabic punctuation marks are used.
- **Rules and edge cases:**
  1. Mark choice follows the punctuation style, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** RGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marks follow the Arabic punctuation style.

### RGZ-005 Reset

- **Parent / sub-features:** Settings -> Language -> Dictation punctuation commands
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
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** RGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
