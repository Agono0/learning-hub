# 13.462 Carousel snap behavior (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: ZWR-001+.

This file details the ZWR block: whether swipe rows stop on each item. Every entry follows the entry template.

### ZWR-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Carousel snap behavior
- **What it does:** carousels snap to items or scroll freely.
- **Rules and edge cases:**
  1. Snap to items is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; carousels.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZWR-002 Keyboard

- **Parent / sub-features:** Settings -> Accessibility -> Carousel snap behavior
- **What it does:** items are reachable by keyboard.
- **Rules and edge cases:**
  1. Arrow keys move one item, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; carousels.
- **Dependencies:** ZWR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Swipe direction follows the reading direction.

### ZWR-003 Screen readers

- **Parent / sub-features:** Settings -> Accessibility -> Carousel snap behavior
- **What it does:** position is announced.
- **Rules and edge cases:**
  1. Counts are correct, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; carousels.
- **Dependencies:** ZWR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Swipe direction follows the reading direction.

### ZWR-004 Motion

- **Parent / sub-features:** Settings -> Accessibility -> Carousel snap behavior
- **What it does:** reduced motion removes animated snapping.
- **Rules and edge cases:**
  1. Jumps are instant, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; carousels.
- **Dependencies:** ZWR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Swipe direction follows the reading direction.

### ZWR-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Carousel snap behavior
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
- **Repo placement:** Settings -> Accessibility; carousels.
- **Dependencies:** ZWR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
