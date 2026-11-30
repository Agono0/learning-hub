# 13.466 Scroll edge fade (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: FHW-001+.

This file details the FHW block: whether scroll areas fade at the edges. Every entry follows the entry template.

### FHW-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Scroll edge fade
- **What it does:** edges fade or show a hard cut.
- **Rules and edge cases:**
  1. Fade is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; scroll areas.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### FHW-002 Clarity

- **Parent / sub-features:** Settings -> Accessibility -> Scroll edge fade
- **What it does:** fade hints that more content exists.
- **Rules and edge cases:**
  1. A cue is never the only signal, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scroll areas.
- **Dependencies:** FHW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Clarity behavior (unit tests).
  - [ ] Clarity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fade edges follow the scroll direction.

### FHW-003 Contrast

- **Parent / sub-features:** Settings -> Accessibility -> Scroll edge fade
- **What it does:** faded text stays readable at rest.
- **Rules and edge cases:**
  1. Fade covers only the edge, tested.
  2. Zoom keeps it usable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scroll areas.
- **Dependencies:** FHW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fade edges follow the scroll direction.

### FHW-004 Motion

- **Parent / sub-features:** Settings -> Accessibility -> Scroll edge fade
- **What it does:** fade never animates.
- **Rules and edge cases:**
  1. No flashing, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; scroll areas.
- **Dependencies:** FHW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fade edges follow the scroll direction.

### FHW-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Scroll edge fade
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
- **Repo placement:** Settings -> Accessibility; scroll areas.
- **Dependencies:** FHW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
