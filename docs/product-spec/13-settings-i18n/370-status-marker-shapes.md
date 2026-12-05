# 13.370 Status marker shapes (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: HKP-001+.

This file details the HKP block: how success, warning and error are told apart. Every entry follows the entry template.

### HKP-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
- **What it does:** markers use color with shapes, shapes only, or color with text.
- **Rules and edge cases:**
  1. Color with shapes is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HKP-002 Not color alone

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
- **What it does:** every status has a shape and a word.
- **Rules and edge cases:**
  1. Shapes differ in outline, tested.
  2. Words localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** HKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Not color alone behavior (unit tests).
  - [ ] Not color alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HKP-003 Color vision

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
- **What it does:** palettes are checked for common color vision types.
- **Rules and edge cases:**
  1. Checks are listed in text, tested.
  2. Pairs keep distinct lightness, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** HKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Color vision behavior (unit tests).
  - [ ] Color vision display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HKP-004 Spoken form

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
- **What it does:** status is spoken as a word.
- **Rules and edge cases:**
  1. Screen readers say the word first, tested.
  2. No shape names are read, tested.
  3. Tests cover each, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** HKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HKP-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Status markers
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
- **Repo placement:** Settings -> Accessibility; color.
- **Dependencies:** HKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
