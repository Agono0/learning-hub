# 13.344 Sticky header behavior (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Entry ids: GKR-001+.

This file details the GKR block: whether headers stay in view while scrolling. Every entry follows the entry template.

### GKR-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Headers
- **What it does:** headers stay, hide on scroll down or scroll away.
- **Rules and edge cases:**
  1. Hide on scroll down is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GKR-002 Header keyboard use

- **Parent / sub-features:** Settings -> Interface -> Headers
- **What it does:** headers stay reachable by keyboard.
- **Rules and edge cases:**
  1. Focus never lands under a hidden header, tested.
  2. Skip link is available, tested.
  3. Tests cover each, tested.
  4. Focus ring is visible, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GKR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Header keyboard use behavior (unit tests).
  - [ ] Header keyboard use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tab order follows the reading direction.

### GKR-003 Return to top

- **Parent / sub-features:** Settings -> Interface -> Headers
- **What it does:** the way back to the top is clear.
- **Rules and edge cases:**
  1. A text button is available, tested.
  2. Scrolling up shows the header, tested.
  3. Tests cover each, tested.
  4. The button has a text name, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GKR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Return to top behavior (unit tests).
  - [ ] Return to top display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GKR-004 Motion

- **Parent / sub-features:** Settings -> Interface -> Headers
- **What it does:** hiding follows the motion setting.
- **Rules and edge cases:**
  1. Reduced motion removes the slide, tested.
  2. The state still changes, tested.
  3. Tests cover each, tested.
  4. No flashing, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GKR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion behavior (unit tests).
  - [ ] Motion display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### GKR-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Headers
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
- **Repo placement:** Settings -> Interface; layout.
- **Dependencies:** GKR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
