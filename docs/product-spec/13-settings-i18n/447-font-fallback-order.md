# 13.447 Font fallback order (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: HCU-001+.

This file details the HCU block: which fonts fill in for missing letters. Every entry follows the entry template.

### HCU-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Font fallback
- **What it does:** fallback uses the system order or prefers the app Arabic face.
- **Rules and edge cases:**
  1. System order is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HCU-002 Missing letters

- **Parent / sub-features:** Settings -> Language -> Font fallback
- **What it does:** no empty boxes appear.
- **Rules and edge cases:**
  1. A last-resort face is always set, tested.
  2. Tests cover rare letters, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** HCU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Missing letters behavior (unit tests).
  - [ ] Missing letters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Faces suit Arabic letters.

### HCU-003 Marks

- **Parent / sub-features:** Settings -> Language -> Font fallback
- **What it does:** marks sit correctly on fallback faces.
- **Rules and edge cases:**
  1. Tashkeel is tested with each face, tested.
  2. Line height allows marks, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** HCU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Faces suit Arabic letters.

### HCU-004 Consistency

- **Parent / sub-features:** Settings -> Language -> Font fallback
- **What it does:** faces match in size.
- **Rules and edge cases:**
  1. Size adjusts per face, tested.
  2. Preview shows mixed text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** HCU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Consistency behavior (unit tests).
  - [ ] Consistency display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Faces suit Arabic letters.

### HCU-005 Reset

- **Parent / sub-features:** Settings -> Language -> Font fallback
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
- **Repo placement:** Settings -> Language; fonts.
- **Dependencies:** HCU-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
