# 13.252 Tooltip delay (detailed entries)

Header: repo checked at commit 4b77123. Template: `../00-entry-template.md`. Entry ids: ZDK-001+.

This file details the ZDK block: how fast hover and focus hints appear. Every entry follows the entry template.

### ZDK-001 Delay choices

- **Parent / sub-features:** Settings -> Accessibility -> Tooltips
- **What it does:** delay is short, standard or long.
- **Rules and edge cases:**
  1. Standard is the default, tested.
  2. Values are proposals [unverified], tested.
  3. The choice persists per device, tested.
  4. A preview button shows a hint, tested.
  5. Touch devices use long press, tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** the Settings reading options.
- **Acceptance:**
  - [ ] Delay choices behavior (unit tests).
  - [ ] Delay choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint text localizes.

### ZDK-002 Hint on focus

- **Parent / sub-features:** Settings -> Accessibility -> Tooltips
- **What it does:** hints appear on keyboard focus too.
- **Rules and edge cases:**
  1. Focus shows the same hint, tested.
  2. Escape hides it, tested.
  3. Hints never trap focus, tested.
  4. Screen readers get the name once, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** ZDK-001, the Settings reading options.
- **Acceptance:**
  - [ ] Hint on focus behavior (unit tests).
  - [ ] Hint on focus display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### ZDK-003 Hint persistence

- **Parent / sub-features:** Settings -> Accessibility -> Tooltips
- **What it does:** hints stay while the pointer rests on them.
- **Rules and edge cases:**
  1. Moving onto the hint keeps it open, tested.
  2. Leaving closes it after a short pause, tested.
  3. The hint never covers its target, tested.
  4. Tests cover movement, tested.
  5. Reduced motion removes fade, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** ZDK-001, the Settings reading options.
- **Acceptance:**
  - [ ] Hint persistence behavior (unit tests).
  - [ ] Hint persistence display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Placement flips in RTL.

### ZDK-004 Hints off mode

- **Parent / sub-features:** Settings -> Accessibility -> Tooltips
- **What it does:** hints can be turned off where labels are visible.
- **Rules and edge cases:**
  1. Off keeps accessible names, tested.
  2. Icon-only controls always keep hints, tested.
  3. The setting persists per device, tested.
  4. A note explains the rule, tested.
  5. Tests cover icon-only controls, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** ZDK-001, the Settings reading options.
- **Acceptance:**
  - [ ] Hints off mode behavior (unit tests).
  - [ ] Hints off mode display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note localizes.

### ZDK-005 Tooltip reset

- **Parent / sub-features:** Settings -> Accessibility -> Tooltips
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
- **Repo placement:** Settings -> Accessibility; all surfaces.
- **Dependencies:** ZDK-001, the Settings reading options.
- **Acceptance:**
  - [ ] Tooltip reset behavior (unit tests).
  - [ ] Tooltip reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
