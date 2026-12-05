# 13.855 Search voice input button (detailed entries)

Header: repo checked at commit 628e723. Template: `../00-entry-template.md`. Entry ids: SOM-001+.

This file details the SOM block: whether a voice button shows in search. Every entry follows the entry template.

### SOM-001 Style choices

- **Parent / sub-features:** Settings -> Search -> Search voice input button
- **What it does:** hidden or shown.
- **Rules and edge cases:**
  1. Hidden is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Search; matching.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### SOM-002 Support

- **Parent / sub-features:** Settings -> Search -> Search voice input button
- **What it does:** it shows only where voice input exists.
- **Rules and edge cases:**
  1. Support is checked [unverified], tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; matching.
- **Dependencies:** SOM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### SOM-003 Screen readers

- **Parent / sub-features:** Settings -> Search -> Search voice input button
- **What it does:** results and counts are announced politely.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; matching.
- **Dependencies:** SOM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Screen readers behavior (unit tests).
  - [ ] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### SOM-004 Scope

- **Parent / sub-features:** Settings -> Search -> Search voice input button
- **What it does:** the setting is separate from the search scope default.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Search; matching.
- **Dependencies:** SOM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Button sits on the reading end side.

### SOM-005 Reset

- **Parent / sub-features:** Settings -> Search -> Search voice input button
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
- **Repo placement:** Settings -> Search; matching.
- **Dependencies:** SOM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
