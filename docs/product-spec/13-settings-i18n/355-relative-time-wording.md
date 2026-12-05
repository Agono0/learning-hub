# 13.355 Relative time wording (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Entry ids: HBV-001+.

This file details the HBV block: how ago and in wording is written. Every entry follows the entry template.

### HBV-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Relative times
- **What it does:** times show as relative words, exact times or both.
- **Rules and edge cases:**
  1. Both is the default, tested.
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

### HBV-002 Wording

- **Parent / sub-features:** Settings -> Language -> Relative times
- **What it does:** relative words are plain.
- **Rules and edge cases:**
  1. Words localize, tested.
  2. Plural forms follow the platform rules [unverified], tested.
  3. Tests cover each, tested.
  4. Old items switch to dates, tested.
  5. Preview shows each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** HBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HBV-003 Exact time on demand

- **Parent / sub-features:** Settings -> Language -> Relative times
- **What it does:** exact time is always reachable.
- **Rules and edge cases:**
  1. Hover, focus or a tap shows it, tested.
  2. Screen readers hear both, tested.
  3. Tests cover each, tested.
  4. Format follows the time format setting, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** HBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Exact time on demand behavior (unit tests).
  - [ ] Exact time on demand display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HBV-004 Update rate

- **Parent / sub-features:** Settings -> Language -> Relative times
- **What it does:** relative text updates slowly.
- **Rules and edge cases:**
  1. Updates do not steal focus, tested.
  2. No flashing, tested.
  3. Tests cover each, tested.
  4. Reduced motion is respected, tested.
  5. Spoken once, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; time.
- **Dependencies:** HBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Update rate behavior (unit tests).
  - [ ] Update rate display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HBV-005 Reset

- **Parent / sub-features:** Settings -> Language -> Relative times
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
- **Dependencies:** HBV-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
