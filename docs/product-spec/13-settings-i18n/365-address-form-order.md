# 13.365 Address form order (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: TVC-001+.

This file details the TVC block: the order of address fields in forms. Every entry follows the entry template.

### TVC-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Address forms
- **What it does:** fields follow the local order, the app order or a single text box.
- **Rules and edge cases:**
  1. Local order is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### TVC-002 Field names

- **Parent / sub-features:** Settings -> Language -> Address forms
- **What it does:** field names are plain words.
- **Rules and edge cases:**
  1. Names localize, tested.
  2. Optional fields say optional, tested.
  3. Tests cover each, tested.
  4. Help text explains, tested.
  5. No field is assumed to exist everywhere, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** TVC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Field names behavior (unit tests).
  - [ ] Field names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TVC-003 Single box

- **Parent / sub-features:** Settings -> Language -> Address forms
- **What it does:** a single box always exists.
- **Rules and edge cases:**
  1. Paste keeps the text, tested.
  2. Order is kept, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** TVC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Single box behavior (unit tests).
  - [ ] Single box display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### TVC-004 Digits and direction

- **Parent / sub-features:** Settings -> Language -> Address forms
- **What it does:** mixed text keeps its order.
- **Rules and edge cases:**
  1. Digits in either set are read, tested.
  2. Latin parts stay in order, tested.
  3. Tests cover each, tested.
  4. Postal rules are proposals [unverified], tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** TVC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits and direction behavior (unit tests).
  - [ ] Digits and direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mixed text keeps its order.

### TVC-005 Reset

- **Parent / sub-features:** Settings -> Language -> Address forms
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
- **Repo placement:** Settings -> Language; forms.
- **Dependencies:** TVC-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
