# 13.293 Pinned items limit (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CKP-001, CKP-002, CKP-003, CKP-004, CKP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CKP block: how many items a learner can pin. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CKP-001 Pin limit

- **Parent / sub-features:** Settings -> Interface -> Pins
- **What it does:** up to twelve items can be pinned.
- **Rules and edge cases:**
  1. The limit is a proposal [unverified], tested.
  2. Reaching it shows a plain message, tested.
  3. Unpin is one action, tested.
  4. Pins persist per account on the device by default, tested.
  5. Tests cover the limit, tested.
- **Data:** Local list.
- **API and events:** Local persistence; no network calls.
- **UI:** Message.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Pin limit behavior (unit tests).
  - [ ] Pin limit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Message localizes.

### CKP-002 Pin order

- **Parent / sub-features:** Settings -> Interface -> Pins
- **What it does:** pins can be reordered.
- **Rules and edge cases:**
  1. Reorder by buttons and drag, tested.
  2. Keyboard reorder works, tested.
  3. The order persists, tested.
  4. Tests cover each, tested.
  5. Reset restores the order, tested.
- **Data:** Local order.
- **API and events:** Local persistence; no network calls.
- **UI:** Reorder list.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** CKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pin order behavior (unit tests).
  - [ ] Pin order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order mirrors in RTL.

### CKP-003 Pin visibility

- **Parent / sub-features:** Settings -> Interface -> Pins
- **What it does:** pins follow role limits.
- **Rules and edge cases:**
  1. A lost role hides the pin without deleting it, tested.
  2. Hidden pins return with the role, tested.
  3. Tests cover roles, tested.
  4. No data from other workspaces (ARE-585), tested.
  5. Hidden pins are not counted toward the limit, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** CKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pin visibility behavior (unit tests).
  - [ ] Pin visibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CKP-004 Pin sync

- **Parent / sub-features:** Settings -> Interface -> Pins
- **What it does:** pins stay on the device in this entry.
- **Rules and edge cases:**
  1. No sync, tested.
  2. Help text says so, tested.
  3. Clearing data clears pins, tested.
  4. Tests assert no network use, tested.
  5. A future sync needs its own decision, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** CKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pin sync behavior (unit tests).
  - [ ] Pin sync display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### CKP-005 Pins reset

- **Parent / sub-features:** Settings -> Interface -> Pins
- **What it does:** one action clears pins and restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It asks once because pins are lost, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Interface; home surfaces.
- **Dependencies:** CKP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pins reset behavior (unit tests).
  - [ ] Pins reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
