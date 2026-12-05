# 13.541 Focus outline offset (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: PDX-001+.

This file details the PDX block: how far the focus outline sits from an element. Every entry follows the entry template.

### PDX-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
- **What it does:** tight, standard or wide.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### PDX-002 Clipping

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
- **What it does:** the outline is never cut off.
- **Rules and edge cases:**
  1. Containers leave room, tested.
  2. Tests cover edges, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** PDX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clipping behavior (unit tests).
  - [ ] Clipping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PDX-003 Contrast

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
- **What it does:** the outline keeps contrast.
- **Rules and edge cases:**
  1. Both themes are tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** PDX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PDX-004 Thickness

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
- **What it does:** thickness stays a separate setting.
- **Rules and edge cases:**
  1. Thickness is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** PDX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Thickness behavior (unit tests).
  - [ ] Thickness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### PDX-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Focus outline offset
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
- **Repo placement:** Settings -> Accessibility; focus.
- **Dependencies:** PDX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
