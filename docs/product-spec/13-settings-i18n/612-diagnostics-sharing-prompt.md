# 13.612 Diagnostics sharing prompt (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Entry ids: LFY-001+.

This file details the LFY block: whether the app asks to share technical details. Every entry follows the entry template.

### LFY-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
- **What it does:** never ask, ask on problems or ask once a month.
- **Rules and edge cases:**
  1. Ask on problems is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### LFY-002 Choice

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
- **What it does:** sharing is opt in.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** LFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LFY-003 Content

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
- **What it does:** the prompt lists what would be sent.
- **Rules and edge cases:**
  1. No account content is included, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** LFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LFY-004 Control

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
- **What it does:** one action turns sharing off.
- **Rules and edge cases:**
  1. Past data handling is stated, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** LFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### LFY-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> Diagnostics sharing prompt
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
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** LFY-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
