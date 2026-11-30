# 13.283 Icon style choice (detailed entries)

Header: repo checked at commit cb770ae. Template: `../00-entry-template.md`. Entry ids: PSF-001+.

This file details the PSF block: outline or filled icons, with or without text. Every entry follows the entry template.

### PSF-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Icons
- **What it does:** icons are outline or filled.
- **Rules and edge cases:**
  1. Outline is the default, tested.
  2. Filled marks selected items only where chosen, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Icons never carry meaning alone, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Directional icons mirror in RTL.

### PSF-002 Icon size

- **Parent / sub-features:** Settings -> Interface -> Icons
- **What it does:** icons are standard or large.
- **Rules and edge cases:**
  1. Large meets the touch target minimum, tested.
  2. Large pairs with larger text, tested.
  3. The choice persists per device, tested.
  4. Tests cover each, tested.
  5. Icons keep their contrast, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** PSF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Icon size behavior (unit tests).
  - [ ] Icon size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PSF-003 Icon text pairing

- **Parent / sub-features:** Settings -> Interface -> Icons
- **What it does:** icons can always show a text label.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. On shows a label beside each icon, tested.
  3. Labels never truncate without a tooltip, tested.
  4. Tests cover each, tested.
  5. Screen readers read the label once, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** PSF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Icon text pairing behavior (unit tests).
  - [ ] Icon text pairing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels localize.

### PSF-004 Icon mirroring

- **Parent / sub-features:** Settings -> Interface -> Icons
- **What it does:** only directional icons mirror in right-to-left layouts.
- **Rules and edge cases:**
  1. A fixed list of directional icons mirrors, tested.
  2. Others never mirror, tested.
  3. The list is documented, tested.
  4. Tests cover each icon, tested.
  5. Logos never mirror, tested.
- **Data:** Icon list.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** PSF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Icon mirroring behavior (unit tests).
  - [ ] Icon mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring follows the documented list.

### PSF-005 Icon style reset

- **Parent / sub-features:** Settings -> Interface -> Icons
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
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** PSF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Icon style reset behavior (unit tests).
  - [ ] Icon style reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
