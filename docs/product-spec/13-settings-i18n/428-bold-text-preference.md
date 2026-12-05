# 13.428 Bold text preference (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: GWB-001+.

This file details the GWB block: whether body text is heavier. Every entry follows the entry template.

### GWB-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
- **What it does:** bold text is off, medium or heavy.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GWB-002 System setting

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
- **What it does:** the system bold setting is followed.
- **Rules and edge cases:**
  1. The app can override, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** GWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] System setting behavior (unit tests).
  - [ ] System setting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GWB-003 Arabic weights

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
- **What it does:** Arabic faces have fewer weights.
- **Rules and edge cases:**
  1. Fallback weights are tested [unverified], tested.
  2. Marks stay readable, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** GWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic weights behavior (unit tests).
  - [ ] Arabic weights display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Weights suit Arabic faces.

### GWB-004 Layout

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
- **What it does:** heavier text never clips.
- **Rules and edge cases:**
  1. Widths grow, tested.
  2. Tests cover each, tested.
  3. Zoom keeps it usable, tested.
  4. Truncation is the last resort, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** GWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Layout behavior (unit tests).
  - [ ] Layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GWB-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Bold text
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
- **Repo placement:** Settings -> Accessibility; text.
- **Dependencies:** GWB-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
