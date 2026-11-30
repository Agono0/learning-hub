# 13.366 Caption background style (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: CTW-001+.

This file details the CTW block: how captions sit against the picture. Every entry follows the entry template.

### CTW-001 Style choices

- **Parent / sub-features:** Settings -> Media -> Captions
- **What it does:** captions use no background, a soft box or a solid box.
- **Rules and edge cases:**
  1. Soft box is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CTW-002 Contrast

- **Parent / sub-features:** Settings -> Media -> Captions
- **What it does:** captions keep enough contrast.
- **Rules and edge cases:**
  1. Solid box guarantees contrast, tested.
  2. Contrast is checked against the minimum, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** CTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CTW-003 Position

- **Parent / sub-features:** Settings -> Media -> Captions
- **What it does:** captions stay clear of controls.
- **Rules and edge cases:**
  1. Captions move up when controls show, tested.
  2. They never cover key text, tested.
  3. Tests cover each, tested.
  4. Position follows the caption position setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** CTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Position behavior (unit tests).
  - [ ] Position display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CTW-004 Right to left text

- **Parent / sub-features:** Settings -> Media -> Captions
- **What it does:** Arabic captions keep their order.
- **Rules and edge cases:**
  1. Lines align to the reading start side, tested.
  2. Mixed script lines keep order, tested.
  3. Tests cover each, tested.
  4. Punctuation stays in place, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** CTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Right to left text behavior (unit tests).
  - [ ] Right to left text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment follows the writing direction.

### CTW-005 Reset

- **Parent / sub-features:** Settings -> Media -> Captions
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
- **Repo placement:** Settings -> Media; captions.
- **Dependencies:** CTW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
