# 13.409 Countdown format (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: FSP-001+.

This file details the FSP block: how time left until something is shown. Every entry follows the entry template.

### FSP-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Countdowns
- **What it does:** countdowns show days and hours, only days or words.
- **Rules and edge cases:**
  1. Days and hours is the default, tested.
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

### FSP-002 Spoken form

- **Parent / sub-features:** Settings -> Language -> Countdowns
- **What it does:** countdowns are spoken in words.
- **Rules and edge cases:**
  1. Updates are announced at set steps, tested.
  2. Tests cover each, tested.
  3. Words localize, tested.
  4. No per-second speech, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** FSP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Spoken form behavior (unit tests).
  - [ ] Spoken form display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FSP-003 Digits

- **Parent / sub-features:** Settings -> Language -> Countdowns
- **What it does:** digits follow the numeral setting.
- **Rules and edge cases:**
  1. Both digit sets work, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. Plural forms follow the platform rules [unverified], tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** FSP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### FSP-004 End of count

- **Parent / sub-features:** Settings -> Language -> Countdowns
- **What it does:** the end state is clear.
- **Rules and edge cases:**
  1. Text says it has started or passed, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No negative numbers, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** FSP-001, the Settings interface options.
- **Acceptance:**
  - [ ] End of count behavior (unit tests).
  - [ ] End of count display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### FSP-005 Reset

- **Parent / sub-features:** Settings -> Language -> Countdowns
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
- **Dependencies:** FSP-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
