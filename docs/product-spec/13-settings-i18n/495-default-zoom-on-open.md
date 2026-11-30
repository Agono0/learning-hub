# 13.495 Default zoom on open (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: WCD-001+.

This file details the WCD block: what zoom a document starts at. Every entry follows the entry template.

### WCD-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Default zoom on open
- **What it does:** zoom is fit width, fit page or the last used value.
- **Rules and edge cases:**
  1. Fit width is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; documents.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### WCD-002 Memory

- **Parent / sub-features:** Settings -> Reading -> Default zoom on open
- **What it does:** last used follows the zoom memory setting.
- **Rules and edge cases:**
  1. Memory stays separate, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; documents.
- **Dependencies:** WCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WCD-003 Small screens

- **Parent / sub-features:** Settings -> Reading -> Default zoom on open
- **What it does:** fit width is tested on small screens.
- **Rules and edge cases:**
  1. No sideways scrolling for text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; documents.
- **Dependencies:** WCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Small screens behavior (unit tests).
  - [ ] Small screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WCD-004 Presets

- **Parent / sub-features:** Settings -> Reading -> Default zoom on open
- **What it does:** presets follow the zoom presets.
- **Rules and edge cases:**
  1. The list stays the same, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; documents.
- **Dependencies:** WCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Presets behavior (unit tests).
  - [ ] Presets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WCD-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Default zoom on open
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
- **Repo placement:** Settings -> Reading; documents.
- **Dependencies:** WCD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
