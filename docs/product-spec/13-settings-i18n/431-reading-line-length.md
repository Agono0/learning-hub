# 13.431 Reading line length (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: KZF-001+.

This file details the KZF block: how wide a line of text may get. Every entry follows the entry template.

### KZF-001 Style choices

- **Parent / sub-features:** Settings -> Reading -> Line length
- **What it does:** lines are narrow, standard or full width.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KZF-002 Large screens

- **Parent / sub-features:** Settings -> Reading -> Line length
- **What it does:** wide screens keep readable lines.
- **Rules and edge cases:**
  1. Margins grow, not the line, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** KZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Large screens behavior (unit tests).
  - [ ] Large screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KZF-003 Units

- **Parent / sub-features:** Settings -> Reading -> Line length
- **What it does:** width is set in characters, not pixels.
- **Rules and edge cases:**
  1. The note is plain text, tested.
  2. Arabic and Latin widths are tested, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** KZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Units behavior (unit tests).
  - [ ] Units display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### KZF-004 Tables and code

- **Parent / sub-features:** Settings -> Reading -> Line length
- **What it does:** tables and code use their own width rules.
- **Rules and edge cases:**
  1. Tables scroll or reflow, tested.
  2. Code keeps its wrap setting, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** KZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tables and code behavior (unit tests).
  - [ ] Tables and code display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KZF-005 Reset

- **Parent / sub-features:** Settings -> Reading -> Line length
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
- **Repo placement:** Settings -> Reading; layout.
- **Dependencies:** KZF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
