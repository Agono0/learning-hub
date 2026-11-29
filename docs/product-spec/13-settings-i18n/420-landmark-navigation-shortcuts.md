# 13.420 Landmark navigation shortcuts (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: TCJ-001+.

This file details the TCJ block: how learners jump between page regions. Every entry follows the entry template.

### TCJ-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
- **What it does:** shortcuts are off, on or on with a visible menu.
- **Rules and edge cases:**
  1. On with a visible menu is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TCJ-002 Region names

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
- **What it does:** regions have plain names.
- **Rules and edge cases:**
  1. Names localize, tested.
  2. Names are unique on a page, tested.
  3. Tests cover each, tested.
  4. Spoken once, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** TCJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Region names behavior (unit tests).
  - [ ] Region names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TCJ-003 Shortcut text

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
- **What it does:** keys are named in words.
- **Rules and edge cases:**
  1. Keys follow the platform [unverified], tested.
  2. The list is text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** TCJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Shortcut text behavior (unit tests).
  - [ ] Shortcut text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TCJ-004 Skip links

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
- **What it does:** skip links agree with the shortcuts.
- **Rules and edge cases:**
  1. The first stop is a skip link, tested.
  2. It is visible on focus, tested.
  3. Tests cover each, tested.
  4. Order is stated, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** TCJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Skip links behavior (unit tests).
  - [ ] Skip links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Link side follows the reading direction.

### TCJ-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Landmarks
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
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** TCJ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
