# 13.430 Kashida justification display (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Entry ids: JYD-001+.

This file details the JYD block: how justified Arabic lines are stretched. Every entry follows the entry template.

### JYD-001 Style choices

- **Parent / sub-features:** Settings -> Language -> Justification
- **What it does:** lines stretch by word gaps only, or with letter extension where supported.
- **Rules and edge cases:**
  1. Word gaps only is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### JYD-002 Support

- **Parent / sub-features:** Settings -> Language -> Justification
- **What it does:** support depends on the font and platform.
- **Rules and edge cases:**
  1. The note is plain text [unverified], tested.
  2. Fallback is word gaps, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** JYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Support behavior (unit tests).
  - [ ] Support display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Extension follows the font rules [unverified].

### JYD-003 Copy and search

- **Parent / sub-features:** Settings -> Language -> Justification
- **What it does:** stretching never changes the text.
- **Rules and edge cases:**
  1. Copy gives the plain text, tested.
  2. Search matches plain letters, tested.
  3. Tests cover each, tested.
  4. Screen readers hear the plain text, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** JYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Copy and search behavior (unit tests).
  - [ ] Copy and search display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text stays as typed.

### JYD-004 Narrow columns

- **Parent / sub-features:** Settings -> Language -> Justification
- **What it does:** narrow columns avoid stretching.
- **Rules and edge cases:**
  1. Left or start alignment is used, tested.
  2. The rule is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** JYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Narrow columns behavior (unit tests).
  - [ ] Narrow columns display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Alignment follows the reading direction.

### JYD-005 Reset

- **Parent / sub-features:** Settings -> Language -> Justification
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
- **Repo placement:** Settings -> Language; text.
- **Dependencies:** JYD-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
