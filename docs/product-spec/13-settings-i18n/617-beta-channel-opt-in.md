# 13.617 Beta channel opt in (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Entry ids: RLF-001+.

This file details the RLF block: whether early versions are offered. Every entry follows the entry template.

### RLF-001 Style choices

- **Parent / sub-features:** Settings -> Help -> Beta channel opt in
- **What it does:** stable only or early versions too.
- **Rules and edge cases:**
  1. Stable only is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Help; updates.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### RLF-002 Risk

- **Parent / sub-features:** Settings -> Help -> Beta channel opt in
- **What it does:** a plain note names the risk.
- **Rules and edge cases:**
  1. Switching back is one action, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; updates.
- **Dependencies:** RLF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Risk behavior (unit tests).
  - [ ] Risk display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RLF-003 Data

- **Parent / sub-features:** Settings -> Help -> Beta channel opt in
- **What it does:** data stays safe across channels.
- **Rules and edge cases:**
  1. Backups are suggested before switching, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; updates.
- **Dependencies:** RLF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Data behavior (unit tests).
  - [ ] Data display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RLF-004 Scope

- **Parent / sub-features:** Settings -> Help -> Beta channel opt in
- **What it does:** the setting covers app updates.
- **Rules and edge cases:**
  1. Update release settings stay separate, tested.
  2. The scope is stated in text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Help; updates.
- **Dependencies:** RLF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Scope behavior (unit tests).
  - [ ] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### RLF-005 Reset

- **Parent / sub-features:** Settings -> Help -> Beta channel opt in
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
- **Repo placement:** Settings -> Help; updates.
- **Dependencies:** RLF-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
