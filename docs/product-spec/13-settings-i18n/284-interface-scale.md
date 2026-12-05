# 13.284 Interface scale (detailed entries)

Header: repo checked at commit cb770ae. Template: `../00-entry-template.md`. Entry ids: QTH-001+.

This file details the QTH block: scaling the whole interface, apart from text size. Every entry follows the entry template.

### QTH-001 Scale steps

- **Parent / sub-features:** Settings -> Interface -> Scale
- **What it does:** scale is ninety, one hundred, one hundred twenty-five or one hundred fifty percent.
- **Rules and edge cases:**
  1. One hundred is the default, tested.
  2. Values are proposals [unverified], tested.
  3. The choice persists per device, tested.
  4. A preview shows the effect, tested.
  5. Layouts never clip at any step, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Scale steps behavior (unit tests).
  - [ ] Scale steps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### QTH-002 Scale and text size

- **Parent / sub-features:** Settings -> Interface -> Scale
- **What it does:** interface scale and text size combine without overflow.
- **Rules and edge cases:**
  1. Combined values keep the layout intact, tested.
  2. A cap prevents unusable sizes, tested.
  3. The cap is documented, tested.
  4. Tests cover pairs, tested.
  5. Reset acts on each setting alone, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** QTH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scale and text size behavior (unit tests).
  - [ ] Scale and text size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QTH-003 Scale and touch targets

- **Parent / sub-features:** Settings -> Interface -> Scale
- **What it does:** targets keep their minimum size at every step.
- **Rules and edge cases:**
  1. Minimum target size holds at ninety percent, tested.
  2. Spacing grows with scale, tested.
  3. Tests cover each step, tested.
  4. Dense lists keep row height, tested.
  5. No hover-only controls, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** QTH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scale and touch targets behavior (unit tests).
  - [ ] Scale and touch targets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### QTH-004 Scale on small screens

- **Parent / sub-features:** Settings -> Interface -> Scale
- **What it does:** small screens may limit the top step.
- **Rules and edge cases:**
  1. The limit is shown in the picker, tested.
  2. The stored choice is kept, tested.
  3. Larger screens restore it, tested.
  4. Tests cover each size, tested.
  5. No horizontal scroll for page content, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** QTH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scale on small screens behavior (unit tests).
  - [ ] Scale on small screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### QTH-005 Scale reset

- **Parent / sub-features:** Settings -> Interface -> Scale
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
- **Repo placement:** Settings -> Interface; all surfaces.
- **Dependencies:** QTH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scale reset behavior (unit tests).
  - [ ] Scale reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
