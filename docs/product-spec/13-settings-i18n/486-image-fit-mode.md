# 13.486 Image fit mode (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: JNP-001+.

This file details the JNP block: how images fit their frames. Every entry follows the entry template.

### JNP-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Image fit mode
- **What it does:** images fit whole, fill the frame or show at actual size.
- **Rules and edge cases:**
  1. Fit whole is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; images.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JNP-002 Content

- **Parent / sub-features:** Settings -> Reading -> Image fit mode
- **What it does:** fitting never hides key content.
- **Rules and edge cases:**
  1. Fit whole is the safe default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; images.
- **Dependencies:** JNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JNP-003 Zoom

- **Parent / sub-features:** Settings -> Reading -> Image fit mode
- **What it does:** zoom is always available.
- **Rules and edge cases:**
  1. Zoom follows the image zoom setting, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; images.
- **Dependencies:** JNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Zoom behavior (unit tests).
  - [ ] Zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JNP-004 Alt text

- **Parent / sub-features:** Settings -> Reading -> Image fit mode
- **What it does:** the text alternative is unchanged.
- **Rules and edge cases:**
  1. Screen readers hear it, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; images.
- **Dependencies:** JNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Alt text behavior (unit tests).
  - [ ] Alt text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### JNP-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Image fit mode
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
- **Repo placement:** Settings -> Reading; images.
- **Dependencies:** JNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
