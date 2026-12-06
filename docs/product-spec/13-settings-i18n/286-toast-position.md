# 13.286 Toast position (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SWB-001, SWB-002, SWB-003, SWB-004, SWB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SWB block: where short messages appear on screen. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SWB-001 Position choices

- **Parent / sub-features:** Settings -> Interface -> Toasts
- **What it does:** messages show at the top, the bottom or near the action.
- **Rules and edge cases:**
  1. Bottom is the default on phones, tested.
  2. Top is the default on desktop, tested.
  3. The choice persists per device, tested.
  4. A preview button shows each, tested.
  5. Messages never cover primary controls, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; messages.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Position choices behavior (unit tests).
  - [ ] Position choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Corner positions mirror in RTL.

### SWB-002 Stacking

- **Parent / sub-features:** Settings -> Interface -> Toasts
- **What it does:** several messages stack in order.
- **Rules and edge cases:**
  1. At most three show at once, tested.
  2. Older ones fold into a count, tested.
  3. The count is text, tested.
  4. Tests cover each, tested.
  5. Dismiss clears the top message first, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; messages.
- **Dependencies:** SWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Stacking behavior (unit tests).
  - [ ] Stacking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SWB-003 Safe areas

- **Parent / sub-features:** Settings -> Interface -> Toasts
- **What it does:** messages respect device safe areas.
- **Rules and edge cases:**
  1. Notches and bars are avoided, tested.
  2. Keyboards never hide messages, tested.
  3. Tests cover small screens, tested.
  4. Landscape is tested, tested.
  5. Zoom keeps messages readable, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; messages.
- **Dependencies:** SWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Safe areas behavior (unit tests).
  - [ ] Safe areas display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SWB-004 Message focus

- **Parent / sub-features:** Settings -> Interface -> Toasts
- **What it does:** messages never take focus.
- **Rules and edge cases:**
  1. Polite announcements are used, tested.
  2. Action buttons are reachable by keyboard, tested.
  3. Escape dismisses the top message, tested.
  4. Tests cover each, tested.
  5. Messages pause on focus, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; messages.
- **Dependencies:** SWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Message focus behavior (unit tests).
  - [ ] Message focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.

### SWB-005 Toast reset

- **Parent / sub-features:** Settings -> Interface -> Toasts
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
- **Repo placement:** Settings -> Interface; messages.
- **Dependencies:** SWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Toast reset behavior (unit tests).
  - [ ] Toast reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
