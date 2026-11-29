# 13.503 Pinch zoom limits (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Entry ids: GNP-001+.

This file details the GNP block: how far pinch zoom may go. Every entry follows the entry template.

### GNP-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Pinch zoom limits
- **What it does:** limits are standard, wide or unlimited where the device allows.
- **Rules and edge cases:**
  1. Wide is the default, tested.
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

### GNP-002 Floor

- **Parent / sub-features:** Settings -> Accessibility -> Pinch zoom limits
- **What it does:** the zoom floor never blocks text size needs.
- **Rules and edge cases:**
  1. Large zoom is always allowed, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** GNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Floor behavior (unit tests).
  - [ ] Floor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GNP-003 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Pinch zoom limits
- **What it does:** one action returns to the default.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** GNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GNP-004 Scope

- **Parent / sub-features:** Settings -> Accessibility -> Pinch zoom limits
- **What it does:** the setting covers app content.
- **Rules and edge cases:**
  1. System zoom is untouched, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; zoom.
- **Dependencies:** GNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GNP-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Pinch zoom limits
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
- **Dependencies:** GNP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
