# 13.540 Animation speed scale (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: NCW-001+.

This file details the NCW block: how fast interface animation runs. Every entry follows the entry template.

### NCW-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Animation speed scale
- **What it does:** slow, standard or fast.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; motion.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NCW-002 Reduced motion

- **Parent / sub-features:** Settings -> Accessibility -> Animation speed scale
- **What it does:** reduced motion overrides speed.
- **Rules and edge cases:**
  1. Instant changes replace motion, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; motion.
- **Dependencies:** NCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reduced motion behavior (unit tests).
  - [ ] Reduced motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### NCW-003 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Animation speed scale
- **What it does:** the setting covers app animation.
- **Rules and edge cases:**
  1. System animation is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; motion.
- **Dependencies:** NCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### NCW-004 Easing

- **Parent / sub-features:** Settings -> Accessibility -> Animation speed scale
- **What it does:** easing style stays separate.
- **Rules and edge cases:**
  1. Style is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; motion.
- **Dependencies:** NCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Easing behavior (unit tests).
  - [ ] Easing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### NCW-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Animation speed scale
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
- **Repo placement:** Settings -> Accessibility; motion.
- **Dependencies:** NCW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
