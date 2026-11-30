# 13.449 Zoom step size (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Entry ids: KEW-001+.

This file details the KEW block: how much each zoom step changes size. Every entry follows the entry template.

### KEW-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
- **What it does:** a step is small, medium or large.
- **Rules and edge cases:**
  1. Medium is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### KEW-002 Keys and gestures

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
- **What it does:** all zoom inputs use the step.
- **Rules and edge cases:**
  1. Keyboard shortcuts use it, tested.
  2. Pinch zoom stays smooth, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** KEW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Keys and gestures behavior (unit tests).
  - [ ] Keys and gestures display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KEW-003 Limits

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
- **What it does:** zoom stops at stated limits.
- **Rules and edge cases:**
  1. Limits are stated in text, tested.
  2. Reset returns to the default, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** KEW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KEW-004 Memory

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
- **What it does:** zoom memory is separate.
- **Rules and edge cases:**
  1. Per-surface memory is untouched, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** KEW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Memory behavior (unit tests).
  - [ ] Memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### KEW-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Zoom step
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
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** KEW-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
