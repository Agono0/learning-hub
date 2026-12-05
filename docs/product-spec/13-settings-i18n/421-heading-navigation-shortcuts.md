# 13.421 Heading navigation shortcuts (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Entry ids: VDK-001+.

This file details the VDK block: how learners jump between headings. Every entry follows the entry template.

### VDK-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Headings
- **What it does:** shortcuts are off, on or on with an outline panel.
- **Rules and edge cases:**
  1. On with an outline panel is the default, tested.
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

### VDK-002 Outline panel

- **Parent / sub-features:** Settings -> Accessibility -> Headings
- **What it does:** the outline is a text list.
- **Rules and edge cases:**
  1. Levels are shown by indent, tested.
  2. Indent follows the reading direction, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** VDK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Outline panel behavior (unit tests).
  - [ ] Outline panel display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Indent mirrors.

### VDK-003 Keys

- **Parent / sub-features:** Settings -> Accessibility -> Headings
- **What it does:** keys are stated in words.
- **Rules and edge cases:**
  1. Next and previous heading, tested.
  2. Tests cover each, tested.
  3. Keys follow the platform [unverified], tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** VDK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keys behavior (unit tests).
  - [ ] Keys display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VDK-004 Real headings

- **Parent / sub-features:** Settings -> Accessibility -> Headings
- **What it does:** pages use real headings.
- **Rules and edge cases:**
  1. Levels do not skip, tested.
  2. Tests cover each, tested.
  3. Screen readers hear levels, tested.
  4. Words localize, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; navigation.
- **Dependencies:** VDK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Real headings behavior (unit tests).
  - [ ] Real headings display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### VDK-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Headings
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
- **Dependencies:** VDK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
