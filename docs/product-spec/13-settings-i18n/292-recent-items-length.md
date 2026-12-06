# 13.292 Recent items list length (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZGT-001, ZGT-002, ZGT-003, ZGT-004, ZGT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZGT block: how many recent items the home screen lists. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZGT-001 List length choices

- **Parent / sub-features:** Settings -> Interface -> Recent items
- **What it does:** the list shows five, ten or twenty items.
- **Rules and edge cases:**
  1. Ten is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Older items are never deleted by the setting, tested.
  5. The list can be turned off, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] List length choices behavior (unit tests).
  - [ ] List length choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### ZGT-002 Recent items privacy

- **Parent / sub-features:** Settings -> Interface -> Recent items
- **What it does:** recent items stay on the device.
- **Rules and edge cases:**
  1. No server holds the list, tested.
  2. Clear is one action, tested.
  3. Items respect role limits when shown, tested.
  4. Tests assert no network use, tested.
  5. Help text says so, tested.
- **Data:** Local list.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** ZGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Recent items privacy behavior (unit tests).
  - [ ] Recent items privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### ZGT-003 Recent items content

- **Parent / sub-features:** Settings -> Interface -> Recent items
- **What it does:** each item shows a title and a type.
- **Rules and edge cases:**
  1. Types have text names, tested.
  2. Long titles truncate with a tooltip, tested.
  3. Deleted items disappear on refresh, tested.
  4. Tests cover each, tested.
  5. Screen readers read both, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** ZGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Recent items content behavior (unit tests).
  - [ ] Recent items content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Truncation follows direction.

### ZGT-004 Pinned versus recent

- **Parent / sub-features:** Settings -> Interface -> Recent items
- **What it does:** pinned items sit above recent items.
- **Rules and edge cases:**
  1. Pinned items are never counted in the recent length, tested.
  2. Order is stated in help, tested.
  3. Tests cover each, tested.
  4. Unpin is one action, tested.
  5. Keyboard reorder works, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** ZGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pinned versus recent behavior (unit tests).
  - [ ] Pinned versus recent display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZGT-005 Recent items reset

- **Parent / sub-features:** Settings -> Interface -> Recent items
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
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** ZGT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Recent items reset behavior (unit tests).
  - [ ] Recent items reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
