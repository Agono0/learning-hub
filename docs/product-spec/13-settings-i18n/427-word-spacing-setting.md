# 13.427 Word spacing setting (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: FVZ-001+.

This file details the FVZ block: how much space sits between words. Every entry follows the entry template.

### FVZ-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Word spacing
- **What it does:** word spacing is standard, wide or wider.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FVZ-002 Readability

- **Parent / sub-features:** Settings -> Reading -> Word spacing
- **What it does:** wider spacing helps some readers.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Lines still wrap cleanly, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** FVZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Readability behavior (unit tests).
  - [ ] Readability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FVZ-003 Justified text

- **Parent / sub-features:** Settings -> Reading -> Word spacing
- **What it does:** spacing and alignment work together.
- **Rules and edge cases:**
  1. Justified text keeps even gaps, tested.
  2. Alignment follows the alignment setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** FVZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Justified text behavior (unit tests).
  - [ ] Justified text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment follows the reading direction.

### FVZ-004 Letter spacing

- **Parent / sub-features:** Settings -> Reading -> Word spacing
- **What it does:** word and letter spacing are separate.
- **Rules and edge cases:**
  1. Letter spacing never breaks Arabic joins, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Reset restores each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** FVZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Letter spacing behavior (unit tests).
  - [ ] Letter spacing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Joins stay intact.

### FVZ-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Word spacing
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
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** FVZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
