# 13.690 Tab switch animation (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Entry ids: LII-001+.

This file details the LII block: how views change when tabs switch. Every entry follows the entry template.

### LII-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Tab switch animation
- **What it does:** none, fade or slide.
- **Rules and edge cases:**
  1. Fade is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LII-002 Motion

- **Parent / sub-features:** Settings -> Appearance -> Tab switch animation
- **What it does:** reduced motion removes sliding.
- **Rules and edge cases:**
  1. A plain switch is used, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** LII-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slides run along the reading direction.

### LII-003 Focus

- **Parent / sub-features:** Settings -> Appearance -> Tab switch animation
- **What it does:** focus moves to the new view.
- **Rules and edge cases:**
  1. Focus is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** LII-001, the Settings interface options.
- **Acceptance:**
  - [ ] Focus behavior (unit tests).
  - [ ] Focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slides run along the reading direction.

### LII-004 Mirroring

- **Parent / sub-features:** Settings -> Appearance -> Tab switch animation
- **What it does:** sliding follows the reading direction.
- **Rules and edge cases:**
  1. Mirroring is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** LII-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Slides run along the reading direction.

### LII-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Tab switch animation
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
- **Repo placement:** Settings -> Appearance; navigation.
- **Dependencies:** LII-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
