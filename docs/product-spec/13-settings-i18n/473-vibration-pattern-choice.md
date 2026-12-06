# 13.473 Vibration pattern choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NRD-002, NRD-003. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the NRD block: which vibration pattern marks an alert. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NRD-002 Device support

- **Parent / sub-features:** Settings -> Accessibility -> Vibration pattern choice
- **What it does:** support depends on the device.
- **Rules and edge cases:**
  1. Unsupported devices show nothing, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; alerts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Device support behavior (unit tests).
  - [ ] Device support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### NRD-003 Not alone

- **Parent / sub-features:** Settings -> Accessibility -> Vibration pattern choice
- **What it does:** vibration is never the only cue.
- **Rules and edge cases:**
  1. A visual cue is also shown, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; alerts.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Not alone behavior (unit tests).
  - [ ] Not alone display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.
