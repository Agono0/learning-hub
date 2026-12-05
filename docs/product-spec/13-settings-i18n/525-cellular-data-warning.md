# 13.525 Cellular data warning (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Entry ids: NWX-001+.

This file details the NWX block: whether a warning shows before heavy use on mobile data. Every entry follows the entry template.

### NWX-001 Style choices

- **Parent / sub-features:** Settings -> Performance -> Cellular data warning
- **What it does:** no warning, one warning per session or a warning per item.
- **Rules and edge cases:**
  1. One per session is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### NWX-002 Wording

- **Parent / sub-features:** Settings -> Performance -> Cellular data warning
- **What it does:** the warning is short and plain.
- **Rules and edge cases:**
  1. No fear wording, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** NWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Wording behavior (unit tests).
  - [ ] Wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### NWX-003 Control

- **Parent / sub-features:** Settings -> Performance -> Cellular data warning
- **What it does:** continue and wait are both plain buttons.
- **Rules and edge cases:**
  1. Keyboard use is complete, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** NWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Control behavior (unit tests).
  - [ ] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### NWX-004 Scope

- **Parent / sub-features:** Settings -> Performance -> Cellular data warning
- **What it does:** the warning covers app transfers.
- **Rules and edge cases:**
  1. System rules may differ, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** NWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Buttons follow the reading direction.

### NWX-005 Reset

- **Parent / sub-features:** Settings -> Performance -> Cellular data warning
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
- **Repo placement:** Settings -> Performance; data.
- **Dependencies:** NWX-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
