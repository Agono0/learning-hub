# 13.255 Banner display duration (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: DTH-001, DTH-002, DTH-003, DTH-004, DTH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the DTH block: how long short status messages stay on screen. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### DTH-001 Duration choices

- **Parent / sub-features:** Settings -> Accessibility -> Messages
- **What it does:** messages stay short, standard, long or until dismissed.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Until dismissed is always available, tested.
  3. Values are proposals [unverified], tested.
  4. The choice persists per device, tested.
  5. A preview message shows each, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Duration choices behavior (unit tests).
  - [ ] Duration choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### DTH-002 Messages with actions

- **Parent / sub-features:** Settings -> Accessibility -> Messages
- **What it does:** messages with an undo or action stay longer.
- **Rules and edge cases:**
  1. Action messages keep at least ten seconds, a proposal [unverified], tested.
  2. Focus on a message pauses its timer, tested.
  3. Hover pauses the timer, tested.
  4. Dismiss is always visible, tested.
  5. Tests cover pause, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** DTH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Messages with actions behavior (unit tests).
  - [ ] Messages with actions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons mirror in RTL.

### DTH-003 Message history

- **Parent / sub-features:** Settings -> Accessibility -> Messages
- **What it does:** missed messages can be read again.
- **Rules and edge cases:**
  1. A short list holds the last ten, tested.
  2. The list is local and clears on sign-out, tested.
  3. Clear is one action, tested.
  4. Screen readers reach the list, tested.
  5. Tests cover the cap, tested.
- **Data:** Local list with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** List.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** DTH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Message history behavior (unit tests).
  - [ ] Message history display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DTH-004 Message announcement

- **Parent / sub-features:** Settings -> Accessibility -> Messages
- **What it does:** screen readers hear messages once.
- **Rules and edge cases:**
  1. Polite live regions are used for status, tested.
  2. Errors use assertive regions, tested.
  3. No message repeats on refresh, tested.
  4. Tests cover each kind, tested.
  5. Messages never steal focus, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** DTH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Message announcement behavior (unit tests).
  - [ ] Message announcement display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.

### DTH-005 Message settings reset

- **Parent / sub-features:** Settings -> Accessibility -> Messages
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
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** DTH-001, the Settings reading options.
- **Acceptance:**
  - [ ] Message settings reset behavior (unit tests).
  - [ ] Message settings reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
