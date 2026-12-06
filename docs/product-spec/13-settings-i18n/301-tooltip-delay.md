# 13.301 Tooltip delay (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BNK-001, BNK-002, BNK-003, BNK-004, BNK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BNK block: how soon hover and focus hints appear. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BNK-001 Delay choices

- **Parent / sub-features:** Settings -> Interface -> Tooltips
- **What it does:** tooltips appear at once, after a short wait or after a long wait.
- **Rules and edge cases:**
  1. Short wait is the default, tested.
  2. Values are proposals [unverified], tested.
  3. The choice persists per device, tested.
  4. A preview control shows each, tested.
  5. Keyboard focus follows the same choice, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; hints.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Delay choices behavior (unit tests).
  - [ ] Delay choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tooltip placement follows the reading direction.

### BNK-002 Tooltip content

- **Parent / sub-features:** Settings -> Interface -> Tooltips
- **What it does:** tooltips hold short text only.
- **Rules and edge cases:**
  1. Text is plain, tested.
  2. Text localizes, tested.
  3. Key information is never only in a tooltip, tested.
  4. Tests cover each, tested.
  5. Screen readers hear the same text, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; hints.
- **Dependencies:** BNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tooltip content behavior (unit tests).
  - [ ] Tooltip content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### BNK-003 Dismissal

- **Parent / sub-features:** Settings -> Interface -> Tooltips
- **What it does:** tooltips can be dismissed.
- **Rules and edge cases:**
  1. Escape closes a tooltip, tested.
  2. Moving the pointer onto it keeps it open, tested.
  3. It never covers the control, tested.
  4. Tests cover each, tested.
  5. Focus is not moved, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; hints.
- **Dependencies:** BNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dismissal behavior (unit tests).
  - [ ] Dismissal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placement follows the reading direction.

### BNK-004 Touch devices

- **Parent / sub-features:** Settings -> Interface -> Tooltips
- **What it does:** touch devices show hints on long press.
- **Rules and edge cases:**
  1. Long press shows the hint, tested.
  2. Tap acts on the control, tested.
  3. Hints can be turned off, tested.
  4. Tests cover each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; hints.
- **Dependencies:** BNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch devices behavior (unit tests).
  - [ ] Touch devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### BNK-005 Tooltip reset

- **Parent / sub-features:** Settings -> Interface -> Tooltips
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
- **Repo placement:** Settings -> Interface; hints.
- **Dependencies:** BNK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tooltip reset behavior (unit tests).
  - [ ] Tooltip reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
