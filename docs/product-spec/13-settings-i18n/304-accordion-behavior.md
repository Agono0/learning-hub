# 13.304 Accordion behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GXM-001, GXM-002, GXM-003, GXM-004, GXM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the GXM block: how collapsible sections open and close. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GXM-001 Open mode

- **Parent / sub-features:** Settings -> Interface -> Accordions
- **What it does:** accordions open one section at a time or many.
- **Rules and edge cases:**
  1. Many at a time is the default, tested.
  2. One at a time is available, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Every mode works by keyboard, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Open mode behavior (unit tests).
  - [ ] Open mode display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arrow icon mirrors with the reading direction.

### GXM-002 Default state

- **Parent / sub-features:** Settings -> Interface -> Accordions
- **What it does:** sections start open, closed or as last left.
- **Rules and edge cases:**
  1. As last left is the default, tested.
  2. The state persists per device, tested.
  3. Tests cover each, tested.
  4. Reset restores the default, tested.
  5. Help text explains, tested.
- **Data:** State per device.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GXM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Default state behavior (unit tests).
  - [ ] Default state display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### GXM-003 Accordion keyboard use

- **Parent / sub-features:** Settings -> Interface -> Accordions
- **What it does:** sections work by keyboard.
- **Rules and edge cases:**
  1. Enter or Space toggles, tested.
  2. Arrow keys move between headers, tested.
  3. Focus ring is visible, tested.
  4. Headers are spoken as expanded or collapsed, tested.
  5. Tests cover each key, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GXM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accordion keyboard use behavior (unit tests).
  - [ ] Accordion keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Icon mirrors.

### GXM-004 Motion

- **Parent / sub-features:** Settings -> Interface -> Accordions
- **What it does:** opening and closing follow the motion setting.
- **Rules and edge cases:**
  1. Reduced motion removes the animation, tested.
  2. State changes are instant then, tested.
  3. Tests cover each, tested.
  4. Content never jumps focus, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GXM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### GXM-005 Accordion reset

- **Parent / sub-features:** Settings -> Interface -> Accordions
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
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GXM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Accordion reset behavior (unit tests).
  - [ ] Accordion reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
