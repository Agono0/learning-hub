# 13.692 Screen edge back gesture (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Entry ids: POV-001+.

This file details the POV block: whether a swipe from the edge goes back. Every entry follows the entry template.

### POV-001 Style choices

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
- **What it does:** off or on.
- **Rules and edge cases:**
  1. On is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### POV-002 Conflict

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
- **What it does:** the gesture does not clash with the system.
- **Rules and edge cases:**
  1. The system gesture wins, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** POV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Conflict behavior (unit tests).
  - [ ] Conflict display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Edge is the reading start side.

### POV-003 Errors

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
- **What it does:** a button back is always available.
- **Rules and edge cases:**
  1. A labelled button exists, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** POV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Errors behavior (unit tests).
  - [ ] Errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Edge is the reading start side.

### POV-004 Mirroring

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
- **What it does:** the edge follows the reading direction.
- **Rules and edge cases:**
  1. Mirroring is tested, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** POV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mirroring behavior (unit tests).
  - [ ] Mirroring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Edge is the reading start side.

### POV-005 Reset

- **Parent / sub-features:** Settings -> Accessibility -> Screen edge back gesture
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
- **Repo placement:** Settings -> Accessibility; gestures.
- **Dependencies:** POV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
