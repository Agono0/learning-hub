# 13.257 Focus ring thickness (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GSB-001, GSB-002, GSB-003, GSB-004, GSB-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GSB block: how thick the keyboard focus outline is. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GSB-001 Thickness choices

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** thickness is standard, thick or extra thick.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Extra thick is at least four pixels, a proposal [unverified], tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. The ring never clips, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Thickness choices behavior (unit tests).
  - [ ] Thickness choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GSB-002 Focus ring color

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** the ring color follows the theme or a chosen color.
- **Rules and edge cases:**
  1. Follow theme is the default, tested.
  2. Chosen colors keep contrast above the minimum, tested.
  3. The ring has two tones for any background, tested.
  4. Names are text, tested.
  5. Tests cover each theme, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** GSB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Focus ring color behavior (unit tests).
  - [ ] Focus ring color display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### GSB-003 Focus ring on custom controls

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** custom controls draw the same ring.
- **Rules and edge cases:**
  1. Every focusable control shows it, tested.
  2. No control removes it, tested.
  3. Tests list controls without a ring, tested.
  4. Failures are bugs, stated, tested.
  5. The ring follows shape, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** GSB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Focus ring on custom controls behavior (unit tests).
  - [ ] Focus ring on custom controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ring follows the control shape in RTL.

### GSB-004 Focus order help

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
- **What it does:** a help line explains the focus order.
- **Rules and edge cases:**
  1. The line is in help text, tested.
  2. It lists the main regions, tested.
  3. It lists shortcuts to move between regions, tested.
  4. It stays current with the layout, tested.
  5. Tests check the list, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** GSB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Focus order help behavior (unit tests).
  - [ ] Focus order help display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### GSB-005 Focus ring reset

- **Parent / sub-features:** Settings -> Accessibility -> Focus ring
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
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** GSB-001, the Settings reading options.
- **Acceptance:**
  - [ ] Focus ring reset behavior (unit tests).
  - [ ] Focus ring reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
