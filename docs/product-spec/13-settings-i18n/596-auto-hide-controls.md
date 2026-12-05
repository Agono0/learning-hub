# 13.596 Auto hide controls (detailed entries)

Header: repo checked at commit 9c036d3. Template: `../00-entry-template.md`. Entry ids: HZS-001+.

This file details the HZS block: whether on-screen controls fade when idle. Every entry follows the entry template.

### HZS-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Auto hide controls
- **What it does:** never, after a pause or while reading.
- **Rules and edge cases:**
  1. Never is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; controls.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HZS-002 Access

- **Parent / sub-features:** Settings -> Accessibility -> Auto hide controls
- **What it does:** controls return on any input.
- **Rules and edge cases:**
  1. Keyboard focus shows them, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; controls.
- **Dependencies:** HZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HZS-003 Screen readers

- **Parent / sub-features:** Settings -> Accessibility -> Auto hide controls
- **What it does:** hidden controls stay in reading order.
- **Rules and edge cases:**
  1. They are not removed from the page, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; controls.
- **Dependencies:** HZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HZS-004 Motion

- **Parent / sub-features:** Settings -> Accessibility -> Auto hide controls
- **What it does:** fading respects reduced motion.
- **Rules and edge cases:**
  1. The rule is stated in text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; controls.
- **Dependencies:** HZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HZS-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Auto hide controls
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
- **Repo placement:** Settings -> Accessibility; controls.
- **Dependencies:** HZS-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
