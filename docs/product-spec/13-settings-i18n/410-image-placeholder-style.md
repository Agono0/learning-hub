# 13.410 Image placeholder style (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: GTQ-001+.

This file details the GTQ block: what shows while an image loads. Every entry follows the entry template.

### GTQ-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Images
- **What it does:** placeholders are blank, a blurred preview or a colored box.
- **Rules and edge cases:**
  1. Colored box is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GTQ-002 Alt text

- **Parent / sub-features:** Settings -> Interface -> Images
- **What it does:** alt text shows if loading fails.
- **Rules and edge cases:**
  1. Text is the alt text, tested.
  2. Tests cover each, tested.
  3. Retry is a labeled button, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** GTQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Alt text behavior (unit tests).
  - [ ] Alt text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GTQ-003 Motion

- **Parent / sub-features:** Settings -> Interface -> Images
- **What it does:** fade-in follows the motion setting.
- **Rules and edge cases:**
  1. Reduced motion removes it, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No layout jump, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** GTQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GTQ-004 Data saver

- **Parent / sub-features:** Settings -> Interface -> Images
- **What it does:** data saver keeps placeholders.
- **Rules and edge cases:**
  1. Images load on request, tested.
  2. A text button loads them, tested.
  3. Tests cover each, tested.
  4. Size is stated in text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** GTQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Data saver behavior (unit tests).
  - [ ] Data saver display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### GTQ-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Images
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
- **Repo placement:** Settings -> Interface; images.
- **Dependencies:** GTQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
