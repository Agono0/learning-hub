# 13.498 Date input order hint (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Entry ids: ZGH-001+.

This file details the ZGH block: how a date field shows its expected order. Every entry follows the entry template.

### ZGH-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Date input order hint
- **What it does:** a hint shows day, month and year order, or an example date.
- **Rules and edge cases:**
  1. Example date is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### ZGH-002 Locale

- **Parent / sub-features:** Settings -> Language -> Date input order hint
- **What it does:** the order follows the locale.
- **Rules and edge cases:**
  1. The hint is localized, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** ZGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Locale behavior (unit tests).
  - [ ] Locale display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order keeps its own direction.

### ZGH-003 Digits

- **Parent / sub-features:** Settings -> Language -> Date input order hint
- **What it does:** both digit sets are accepted.
- **Rules and edge cases:**
  1. Entry is normalized, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** ZGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Digits behavior (unit tests).
  - [ ] Digits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order keeps its own direction.

### ZGH-004 Errors

- **Parent / sub-features:** Settings -> Language -> Date input order hint
- **What it does:** a wrong order gets a plain message.
- **Rules and edge cases:**
  1. The message names the expected order, tested.
  2. Screen readers hear it, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** ZGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Errors behavior (unit tests).
  - [ ] Errors display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Order keeps its own direction.

### ZGH-005 Reset

- **Parent / sub-features:** Settings -> Language -> Date input order hint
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
- **Repo placement:** Settings -> Language; dates.
- **Dependencies:** ZGH-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
