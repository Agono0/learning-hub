# 13.241 Math rendering size (detailed entries)

Header: repo checked at commit 2b62fde. Template: `../00-entry-template.md`. Entry ids: MCR-001+.

This file details the MCR block: how large formulas show next to body text. Every entry follows the entry template.

### MCR-001 Math size choices

- **Parent / sub-features:** Settings -> Reading -> Math
- **What it does:** formula size is smaller, same or larger than body text.
- **Rules and edge cases:**
  1. Same is the default, tested.
  2. Size applies to formulas only, tested.
  3. It persists per device, tested.
  4. A preview formula shows the choice, tested.
  5. Large formulas never overflow the screen, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Math size choices behavior (unit tests).
  - [ ] Math size choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Formulas stay left to right inside right-to-left text.

### MCR-002 Math overflow

- **Parent / sub-features:** Settings -> Reading -> Math
- **What it does:** wide formulas scroll or wrap by choice.
- **Rules and edge cases:**
  1. Scroll is the default, tested.
  2. Wrap breaks only at safe points, tested.
  3. The choice persists per device, tested.
  4. A preview shows each, tested.
  5. Tests cover long formulas, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** MCR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Math overflow behavior (unit tests).
  - [ ] Math overflow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scroll starts at the left edge for formulas.

### MCR-003 Math text alternative

- **Parent / sub-features:** Settings -> Reading -> Math
- **What it does:** formulas expose a text reading for screen readers.
- **Rules and edge cases:**
  1. Every formula carries a text alternative where the author gave one, tested.
  2. Missing alternatives show a neutral notice on request, tested.
  3. The notice never blocks reading, tested.
  4. Alternatives follow ARE-326 for exams only where they apply, tested.
  5. Tests cover each state, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** MCR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Math text alternative behavior (unit tests).
  - [ ] Math text alternative display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### MCR-004 Math digits

- **Parent / sub-features:** Settings -> Reading -> Math
- **What it does:** formula digits follow the numeral setting where safe.
- **Rules and edge cases:**
  1. Digits inside formulas stay as authored by default, tested.
  2. A choice can map digits to the locale set, tested.
  3. Variables and symbols are never mapped, tested.
  4. The preview shows both, tested.
  5. Tests cover mixed content, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** MCR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Math digits behavior (unit tests).
  - [ ] Math digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Eastern Arabic digits are an option, not a default [unverified].

### MCR-005 Math settings reset

- **Parent / sub-features:** Settings -> Reading -> Math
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
- **Repo placement:** Settings -> Reading; reading surfaces.
- **Dependencies:** MCR-001, the Settings reading options.
- **Acceptance:**
  - [ ] Math settings reset behavior (unit tests).
  - [ ] Math settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
