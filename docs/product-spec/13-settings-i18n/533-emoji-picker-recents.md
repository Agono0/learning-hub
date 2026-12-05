# 13.533 Emoji picker recents (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: FTN-001+.

This file details the FTN block: how recent emoji show in the picker. Every entry follows the entry template.

### FTN-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Emoji picker recents
- **What it does:** recents show, are limited to a few or are hidden.
- **Rules and edge cases:**
  1. Limited is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FTN-002 Privacy

- **Parent / sub-features:** Settings -> Appearance -> Emoji picker recents
- **What it does:** recents stay on the device.
- **Rules and edge cases:**
  1. Clearing data resets them, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; input.
- **Dependencies:** FTN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### FTN-003 Glyphs

- **Parent / sub-features:** Settings -> Appearance -> Emoji picker recents
- **What it does:** missing glyphs fall back cleanly.
- **Rules and edge cases:**
  1. The emoji policy applies, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; input.
- **Dependencies:** FTN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Glyphs behavior (unit tests).
  - [ ] Glyphs display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### FTN-004 Keyboard

- **Parent / sub-features:** Settings -> Appearance -> Emoji picker recents
- **What it does:** the picker works by keyboard.
- **Rules and edge cases:**
  1. Search by name works, tested.
  2. Screen readers hear names, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; input.
- **Dependencies:** FTN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order follows the reading direction.

### FTN-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Emoji picker recents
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
- **Repo placement:** Settings -> Appearance; input.
- **Dependencies:** FTN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
