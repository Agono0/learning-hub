# 13.562 Read receipt visibility (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Entry ids: CSL-001+.

This file details the CSL block: whether others can see that you read something. Every entry follows the entry template.

### CSL-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
- **What it does:** receipts are off, on for chosen people or on for all.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### CSL-002 Choice

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
- **What it does:** receipts are opt in.
- **Rules and edge cases:**
  1. Off is the default, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** CSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Choice behavior (unit tests).
  - [ ] Choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CSL-003 Reciprocity

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
- **What it does:** the rule is stated plainly.
- **Rules and edge cases:**
  1. No hidden exceptions, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** CSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reciprocity behavior (unit tests).
  - [ ] Reciprocity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CSL-004 Change

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
- **What it does:** changes apply to new items only.
- **Rules and edge cases:**
  1. Past receipts are unchanged, tested.
  2. Help text explains, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** CSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Change behavior (unit tests).
  - [ ] Change display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### CSL-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> Read receipt visibility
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
- **Repo placement:** Settings -> Privacy; sharing.
- **Dependencies:** CSL-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
