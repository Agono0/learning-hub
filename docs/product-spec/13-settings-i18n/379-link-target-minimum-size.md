# 13.379 Link target minimum size (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: SVD-001+.

This file details the SVD block: how large links and small buttons are to tap. Every entry follows the entry template.

### SVD-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
- **What it does:** targets are standard, larger or largest.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SVD-002 Inline links

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
- **What it does:** inline links gain padding, not font size.
- **Rules and edge cases:**
  1. Layout stays stable, tested.
  2. Spacing between links grows, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** SVD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Inline links behavior (unit tests).
  - [ ] Inline links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SVD-003 Dense lists

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
- **What it does:** dense lists keep target gaps.
- **Rules and edge cases:**
  1. Rows keep the minimum, tested.
  2. No overlap, tested.
  3. Tests cover each, tested.
  4. Zoom keeps it usable, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** SVD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Dense lists behavior (unit tests).
  - [ ] Dense lists display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SVD-004 Pointer devices

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
- **What it does:** pointer users can keep compact targets.
- **Rules and edge cases:**
  1. The choice is per input type, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. The choice persists per device, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** SVD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Pointer devices behavior (unit tests).
  - [ ] Pointer devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### SVD-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Link targets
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
- **Repo placement:** Settings -> Accessibility; touch.
- **Dependencies:** SVD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
