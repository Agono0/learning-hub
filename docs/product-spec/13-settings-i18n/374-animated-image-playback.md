# 13.374 Animated image playback (detailed entries)

Header: repo checked at commit f242682. Template: `../00-entry-template.md`. Entry ids: MPX-001+.

This file details the MPX block: how moving images behave. Every entry follows the entry template.

### MPX-001 Style choices

- **Parent / sub-features:** Settings -> Media -> Animated images
- **What it does:** animations play, play once or stay still until chosen.
- **Rules and edge cases:**
  1. Play once is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Media; images.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### MPX-002 Controls

- **Parent / sub-features:** Settings -> Media -> Animated images
- **What it does:** each image has a play control.
- **Rules and edge cases:**
  1. Control has a text name, tested.
  2. State is spoken, tested.
  3. Tests cover each, tested.
  4. Keyboard use is complete, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; images.
- **Dependencies:** MPX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Controls behavior (unit tests).
  - [ ] Controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### MPX-003 Motion setting

- **Parent / sub-features:** Settings -> Media -> Animated images
- **What it does:** reduced motion wins.
- **Rules and edge cases:**
  1. Still is used when reduced motion is on, tested.
  2. Choice is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; images.
- **Dependencies:** MPX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Motion setting behavior (unit tests).
  - [ ] Motion setting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MPX-004 Flashing

- **Parent / sub-features:** Settings -> Media -> Animated images
- **What it does:** fast flashing is never allowed to play.
- **Rules and edge cases:**
  1. Limits are stated [unverified], tested.
  2. Content that exceeds them stays still, tested.
  3. Tests cover each, tested.
  4. The learner is told why, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Media; images.
- **Dependencies:** MPX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Flashing behavior (unit tests).
  - [ ] Flashing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MPX-005 Reset

- **Parent / sub-features:** Settings -> Media -> Animated images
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
- **Repo placement:** Settings -> Media; images.
- **Dependencies:** MPX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
