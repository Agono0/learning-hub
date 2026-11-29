# 13.488 Text only mode (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: LRS-001+.

This file details the LRS block: whether decorative media is hidden. Every entry follows the entry template.

### LRS-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Text only mode
- **What it does:** media shows, loads on tap, or is hidden.
- **Rules and edge cases:**
  1. Shows is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; display.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LRS-002 Content

- **Parent / sub-features:** Settings -> Performance -> Text only mode
- **What it does:** meaningful images keep their text alternative.
- **Rules and edge cases:**
  1. Alternatives show in place, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; display.
- **Dependencies:** LRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LRS-003 Data

- **Parent / sub-features:** Settings -> Performance -> Text only mode
- **What it does:** the mode reduces data use.
- **Rules and edge cases:**
  1. No silent downgrade, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; display.
- **Dependencies:** LRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Data behavior (unit tests).
  - [ ] Data display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LRS-004 Scope

- **Parent / sub-features:** Settings -> Performance -> Text only mode
- **What it does:** the mode covers display only.
- **Rules and edge cases:**
  1. Stored files are unchanged, tested.
  2. Reset restores the default, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; display.
- **Dependencies:** LRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LRS-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Text only mode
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
- **Repo placement:** Settings -> Performance; display.
- **Dependencies:** LRS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
