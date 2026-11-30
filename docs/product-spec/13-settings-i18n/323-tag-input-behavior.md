# 13.323 Tag input behavior (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Entry ids: GKT-001+.

This file details the GKT block: how tags are typed and added. Every entry follows the entry template.

### GKT-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Tag fields
- **What it does:** tags are added by Enter, by comma or by both.
- **Rules and edge cases:**
  1. Both is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### GKT-002 Arabic comma

- **Parent / sub-features:** Settings -> Interface -> Tag fields
- **What it does:** the Arabic comma counts as a separator.
- **Rules and edge cases:**
  1. Both comma forms work, tested.
  2. Pasted lists are split, tested.
  3. Tests cover each, tested.
  4. Duplicates are merged, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** GKT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Arabic comma behavior (unit tests).
  - [ ] Arabic comma display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic comma is read [unverified].

### GKT-003 Tag removal

- **Parent / sub-features:** Settings -> Interface -> Tag fields
- **What it does:** tags can be removed by keyboard.
- **Rules and edge cases:**
  1. Backspace selects then removes, tested.
  2. Each tag has a text name for remove, tested.
  3. Tests cover each, tested.
  4. Undo is offered, tested.
  5. Focus is kept, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** GKT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tag removal behavior (unit tests).
  - [ ] Tag removal display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tag order follows the reading direction.

### GKT-004 Tag limits

- **Parent / sub-features:** Settings -> Interface -> Tag fields
- **What it does:** limits are shown.
- **Rules and edge cases:**
  1. Limit is text, tested.
  2. Reaching it is announced, tested.
  3. Tests cover each, tested.
  4. Digits follow the numeral setting, tested.
  5. Nothing is dropped silently, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** GKT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Tag limits behavior (unit tests).
  - [ ] Tag limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the numeral setting.

### GKT-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Tag fields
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
- **Repo placement:** Settings -> Interface; forms.
- **Dependencies:** GKT-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
