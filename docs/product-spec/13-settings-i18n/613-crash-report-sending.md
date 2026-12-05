# 13.613 Crash report sending (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Entry ids: MGZ-001+.

This file details the MGZ block: whether crash details are sent. Every entry follows the entry template.

### MGZ-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
- **What it does:** never, ask each time or send automatically.
- **Rules and edge cases:**
  1. Ask each time is the default, tested.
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

### MGZ-002 Choice

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
- **What it does:** sending is opt in.
- **Rules and edge cases:**
  1. Ask each time is the default, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** MGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MGZ-003 Content

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
- **What it does:** the report holds no user content.
- **Rules and edge cases:**
  1. The list of fields is shown, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** MGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MGZ-004 Recovery

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
- **What it does:** the app recovers either way.
- **Rules and edge cases:**
  1. Drafts are kept, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; diagnostics.
- **Dependencies:** MGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Recovery behavior (unit tests).
  - [ ] Recovery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### MGZ-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> Crash report sending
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
- **Dependencies:** MGZ-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
