# 13.455 Selection handle size (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: RLC-001+.

This file details the RLC block: how large selection handles are on touch screens. Every entry follows the entry template.

### RLC-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Selection handles
- **What it does:** handles are standard, large or extra large.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RLC-002 Touch targets

- **Parent / sub-features:** Settings -> Accessibility -> Selection handles
- **What it does:** handles meet the minimum target size.
- **Rules and edge cases:**
  1. Large sizes grow the target, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** RLC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Touch targets behavior (unit tests).
  - [ ] Touch targets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handles follow the selection direction.

### RLC-003 Text overlap

- **Parent / sub-features:** Settings -> Accessibility -> Selection handles
- **What it does:** handles never hide the selected text.
- **Rules and edge cases:**
  1. Position adjusts near edges, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** RLC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Text overlap behavior (unit tests).
  - [ ] Text overlap display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handles follow the selection direction.

### RLC-004 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Selection handles
- **What it does:** the setting covers app text only.
- **Rules and edge cases:**
  1. System fields are untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** RLC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Handles follow the selection direction.

### RLC-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Selection handles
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
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** RLC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
