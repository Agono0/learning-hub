# 13.408 All day label (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Entry ids: DRN-001+.

This file details the DRN block: how events without times are labelled. Every entry follows the entry template.

### DRN-001 Style choices

- **Parent / sub-features:** Settings -> Language -> All-day events
- **What it does:** they say all day, show no time or show a mark.
- **Rules and edge cases:**
  1. Says all day is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### DRN-002 Wording

- **Parent / sub-features:** Settings -> Language -> All-day events
- **What it does:** the label is plain.
- **Rules and edge cases:**
  1. Text localizes, tested.
  2. Spoken in words, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** DRN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### DRN-003 Multi-day

- **Parent / sub-features:** Settings -> Language -> All-day events
- **What it does:** multi-day events say the range.
- **Rules and edge cases:**
  1. Start and end dates are text, tested.
  2. Format follows the date format, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** DRN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Multi-day behavior (unit tests).
  - [ ] Multi-day display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### DRN-004 Time zones

- **Parent / sub-features:** Settings -> Language -> All-day events
- **What it does:** all-day events keep their date in every zone.
- **Rules and edge cases:**
  1. The date does not shift, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** DRN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Time zones behavior (unit tests).
  - [ ] Time zones display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### DRN-005 Reset

- **Parent / sub-features:** Settings -> Language -> All-day events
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
- **Repo placement:** Settings -> Language; calendar.
- **Dependencies:** DRN-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
