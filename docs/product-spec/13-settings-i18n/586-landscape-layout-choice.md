# 13.586 Landscape layout choice (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Entry ids: NFX-001+.

This file details the NFX block: how screens lay out when turned sideways. Every entry follows the entry template.

### NFX-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
- **What it does:** same as portrait, wider columns or two panes.
- **Rules and edge cases:**
  1. Wider columns is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NFX-002 Orientation

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
- **What it does:** the orientation lock stays separate.
- **Rules and edge cases:**
  1. Lock is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** NFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Orientation behavior (unit tests).
  - [ ] Orientation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Panes follow the reading direction.

### NFX-003 Keyboard

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
- **What it does:** the on-screen keyboard never hides the field.
- **Rules and edge cases:**
  1. Fields scroll into view, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** NFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Panes follow the reading direction.

### NFX-004 Text

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
- **What it does:** line length stays within the line length setting.
- **Rules and edge cases:**
  1. Limit is not changed here, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** NFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Text behavior (unit tests).
  - [ ] Text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Panes follow the reading direction.

### NFX-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Landscape layout choice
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
- **Repo placement:** Settings -> Appearance; layout.
- **Dependencies:** NFX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
