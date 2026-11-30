# 13.531 Dictation language choice (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Entry ids: BQK-001+.

This file details the BQK block: which language speech typing listens for. Every entry follows the entry template.

### BQK-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Dictation language choice
- **What it does:** dictation follows the app language, the field language or asks each time.
- **Rules and edge cases:**
  1. Field language is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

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
- **Dependencies:** BQK-001, the Settings interface options.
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
- **Dependencies:** BQK-001, the Settings interface options.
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
- **Dependencies:** BQK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Mixed text behavior (unit tests).
  - [ ] Mixed text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction follows the typed text.

### BQK-005 Reset

- **Parent / sub-features:** Settings -> Language -> Dictation language choice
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
- **Repo placement:** Settings -> Language; input.
- **Dependencies:** BQK-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
