# 13.531 Dictation language choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BQK-002, BQK-003, BQK-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BQK block: which language speech typing listens for. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BQK-002 Support

- **Parent / sub-features:** Settings -> Language -> Dictation language choice
- **What it does:** support depends on the device.
- **Rules and edge cases:**
  1. Unsupported languages say so, tested.
  2. The note is plain text [unverified], tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the typed text.

### BQK-003 Privacy

- **Parent / sub-features:** Settings -> Language -> Dictation language choice
- **What it does:** the setting does not turn dictation on.
- **Rules and edge cases:**
  1. Dictation stays opt in, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the typed text.

### BQK-004 Mixed text

- **Parent / sub-features:** Settings -> Language -> Dictation language choice
- **What it does:** switching languages mid text is allowed.
- **Rules and edge cases:**
  1. Direction follows the typed text, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the typed text.
