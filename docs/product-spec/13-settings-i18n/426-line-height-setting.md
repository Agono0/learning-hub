# 13.426 Line height setting (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: DTX-001+.

This file details the DTX block: how much space sits between lines of text. Every entry follows the entry template.

### DTX-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Line height
- **What it does:** line height is tight, standard or loose.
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

### DTX-002 Arabic text

- **Parent / sub-features:** Settings -> Reading -> Line height
- **What it does:** Arabic text needs room for marks above and below letters.
- **Rules and edge cases:**
  1. Tight never clips marks, tested.
  2. Standard is tested with marks, tested.
  3. Tests cover each, tested.
  4. Preview uses Arabic and Latin text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** DTX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Spacing suits Arabic marks.

### DTX-003 Mixed scripts

- **Parent / sub-features:** Settings -> Reading -> Line height
- **What it does:** mixed lines keep an even rhythm.
- **Rules and edge cases:**
  1. Latin and Arabic share one height, tested.
  2. No line jumps, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** DTX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed scripts behavior (unit tests).
  - [ ] Mixed scripts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DTX-004 Limits

- **Parent / sub-features:** Settings -> Reading -> Line height
- **What it does:** extreme values are stopped.
- **Rules and edge cases:**
  1. Limits are stated in text, tested.
  2. Tests cover each, tested.
  3. Zoom keeps it usable, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; text.
- **Dependencies:** DTX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DTX-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Line height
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
- **Dependencies:** DTX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
