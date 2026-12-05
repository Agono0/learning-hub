# 13.459 Animation easing style (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: WSN-001+.

This file details the WSN block: how movement speeds up and slows down. Every entry follows the entry template.

### WSN-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Animation easing style
- **What it does:** easing is gentle, standard or linear.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; motion.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### WSN-002 Reduced motion

- **Parent / sub-features:** Settings -> Appearance -> Animation easing style
- **What it does:** reduced motion removes easing effects.
- **Rules and edge cases:**
  1. Instant changes replace motion, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; motion.
- **Dependencies:** WSN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reduced motion behavior (unit tests).
  - [ ] Reduced motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### WSN-003 Scope

- **Parent / sub-features:** Settings -> Appearance -> Animation easing style
- **What it does:** the style covers app animations.
- **Rules and edge cases:**
  1. System animations are untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; motion.
- **Dependencies:** WSN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### WSN-004 Timing

- **Parent / sub-features:** Settings -> Appearance -> Animation easing style
- **What it does:** duration is a separate setting.
- **Rules and edge cases:**
  1. Duration is not changed here, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; motion.
- **Dependencies:** WSN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Timing behavior (unit tests).
  - [ ] Timing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Motion direction follows the reading direction.

### WSN-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Animation easing style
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
- **Repo placement:** Settings -> Appearance; motion.
- **Dependencies:** WSN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
