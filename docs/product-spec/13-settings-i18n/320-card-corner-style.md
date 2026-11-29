# 13.320 Card corner style (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Entry ids: BCW-001+.

This file details the BCW block: how card corners and edges look. Every entry follows the entry template.

### BCW-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Cards
- **What it does:** cards have sharp, rounded or very rounded corners.
- **Rules and edge cases:**
  1. Rounded is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BCW-002 Edge cue

- **Parent / sub-features:** Settings -> Interface -> Cards
- **What it does:** card edges show by line or shadow.
- **Rules and edge cases:**
  1. Edge is visible without shadow, tested.
  2. Contrast meets the minimum, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** BCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Edge cue behavior (unit tests).
  - [ ] Edge cue display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BCW-003 Card click area

- **Parent / sub-features:** Settings -> Interface -> Cards
- **What it does:** the whole card can be the target.
- **Rules and edge cases:**
  1. One main target per card, tested.
  2. Nested actions stay separate, tested.
  3. Tests cover each, tested.
  4. Focus ring follows the shape, tested.
  5. Screen readers hear one name, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** BCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Card click area behavior (unit tests).
  - [ ] Card click area display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BCW-004 Card order

- **Parent / sub-features:** Settings -> Interface -> Cards
- **What it does:** cards follow the reading direction.
- **Rules and edge cases:**
  1. Grids fill from the reading start side, tested.
  2. Order matches focus order, tested.
  3. Tests cover each, tested.
  4. Reflow keeps order, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** BCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Card order behavior (unit tests).
  - [ ] Card order display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Grids mirror.

### BCW-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Cards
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
- **Dependencies:** BCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
