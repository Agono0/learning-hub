# 13.651 Home background image (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Entry ids: BXQ-001+.

This file details the BXQ block: whether the home screen has a background picture. Every entry follows the entry template.

### BXQ-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Home background image
- **What it does:** none, a plain tint or a chosen picture.
- **Rules and edge cases:**
  1. None is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### BXQ-002 Contrast

- **Parent / sub-features:** Settings -> Appearance -> Home background image
- **What it does:** text keeps contrast over any picture.
- **Rules and edge cases:**
  1. A scrim is applied when needed, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** BXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Contrast behavior (unit tests).
  - [ ] Contrast display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BXQ-003 Privacy

- **Parent / sub-features:** Settings -> Appearance -> Home background image
- **What it does:** the picture stays on the device.
- **Rules and edge cases:**
  1. Clearing data resets it, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** BXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BXQ-004 Performance

- **Parent / sub-features:** Settings -> Appearance -> Home background image
- **What it does:** large pictures are resized.
- **Rules and edge cases:**
  1. Size limits are stated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** BXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Performance behavior (unit tests).
  - [ ] Performance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### BXQ-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Home background image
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
- **Repo placement:** Settings -> Appearance; home.
- **Dependencies:** BXQ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
