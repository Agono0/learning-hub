# 13.403 Duration format (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: WKG-001+.

This file details the WKG block: how lengths of time are written. Every entry follows the entry template.

### WKG-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Durations
- **What it does:** durations show as 1h 30m, 1:30 or in words.
- **Rules and edge cases:**
  1. In words is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### WKG-002 Units

- **Parent / sub-features:** Settings -> Language -> Durations
- **What it does:** unit words localize.
- **Rules and edge cases:**
  1. Plural forms follow the platform rules [unverified], tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** WKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Units behavior (unit tests).
  - [ ] Units display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### WKG-003 Spoken form

- **Parent / sub-features:** Settings -> Language -> Durations
- **What it does:** durations are spoken in words.
- **Rules and edge cases:**
  1. Screen readers say hours and minutes, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. No duplicate reading, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** WKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### WKG-004 Timers

- **Parent / sub-features:** Settings -> Language -> Durations
- **What it does:** exam timers keep their own display rules.
- **Rules and edge cases:**
  1. Timer display follows the exam setting, tested.
  2. This setting covers lists and summaries, tested.
  3. Tests cover each, tested.
  4. The rule is stated in text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** WKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Timers behavior (unit tests).
  - [ ] Timers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### WKG-005 Reset

- **Parent / sub-features:** Settings -> Language -> Durations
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
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** WKG-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
