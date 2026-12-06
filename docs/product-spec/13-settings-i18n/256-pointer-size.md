# 13.256 Pointer size (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FPW-001, FPW-002, FPW-003, FPW-004, FPW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the FPW block: how large the in-app pointer hints are. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FPW-001 Pointer hint size

- **Parent / sub-features:** Settings -> Accessibility -> Pointer
- **What it does:** the pointer highlight is off, standard or large.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The highlight is an in-app ring, not the system pointer, tested.
  3. The choice persists per device, tested.
  4. A preview area shows each size, tested.
  5. The ring never hides the target, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Pointer hint size behavior (unit tests).
  - [ ] Pointer hint size display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FPW-002 Pointer hint color

- **Parent / sub-features:** Settings -> Accessibility -> Pointer
- **What it does:** the ring color comes from a short fixed list.
- **Rules and edge cases:**
  1. Four colors; values are proposals [unverified], tested.
  2. Each keeps contrast above the minimum, tested.
  3. Names are text, tested.
  4. The choice persists per device, tested.
  5. Dark variants exist, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** FPW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Pointer hint color behavior (unit tests).
  - [ ] Pointer hint color display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Names localize.

### FPW-003 Click feedback

- **Parent / sub-features:** Settings -> Accessibility -> Pointer
- **What it does:** a click shows a brief ring.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. Reduced motion shows a static ring, tested.
  3. No sound is added, tested.
  4. The ring is not announced, tested.
  5. Tests cover each mode, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** FPW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Click feedback behavior (unit tests).
  - [ ] Click feedback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FPW-004 Pointer and zoom

- **Parent / sub-features:** Settings -> Accessibility -> Pointer
- **What it does:** the ring scales with zoom.
- **Rules and edge cases:**
  1. Ring size follows interface zoom, tested.
  2. A cap keeps it usable, tested.
  3. The cap is documented, tested.
  4. Tests cover the range, tested.
  5. The ring ignores content zoom, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** FPW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Pointer and zoom behavior (unit tests).
  - [ ] Pointer and zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### FPW-005 Pointer reset

- **Parent / sub-features:** Settings -> Accessibility -> Pointer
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
- **Repo placement:** Settings -> Accessibility; pointer devices.
- **Dependencies:** FPW-001, the Settings reading options.
- **Acceptance:**
  - [ ] Pointer reset behavior (unit tests).
  - [ ] Pointer reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
