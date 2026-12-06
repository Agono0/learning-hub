# 13.374 Animated image playback (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: MPX-002, MPX-003, MPX-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the MPX block: how moving images behave. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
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
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Flashing behavior (unit tests).
  - [ ] Flashing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
