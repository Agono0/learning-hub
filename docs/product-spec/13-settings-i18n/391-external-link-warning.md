# 13.391 External link warning (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Entry ids: HNR-001+.

This file details the HNR block: what happens before a link leaves the app. Every entry follows the entry template.

### HNR-001 Style choices

- **Parent / sub-features:** Settings -> Privacy -> External links
- **What it does:** links open at once, show the address first or ask once per site.
- **Rules and edge cases:**
  1. Show the address first is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

### HNR-002 Address text

- **Parent / sub-features:** Settings -> Privacy -> External links
- **What it does:** the full address is shown as text.
- **Rules and edge cases:**
  1. Long addresses wrap, tested.
  2. The domain is highlighted by shape, not color alone, tested.
  3. Tests cover each, tested.
  4. Copy is offered, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** HNR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Address text behavior (unit tests).
  - [ ] Address text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Addresses stay left to right.

### HNR-003 Trusted list

- **Parent / sub-features:** Settings -> Privacy -> External links
- **What it does:** the learner can trust a site.
- **Rules and edge cases:**
  1. The list is local, tested.
  2. Entries can be removed, tested.
  3. Tests cover each, tested.
  4. No list is shared, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** HNR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Trusted list behavior (unit tests).
  - [ ] Trusted list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Text localizes.

### HNR-004 Open in choice

- **Parent / sub-features:** Settings -> Privacy -> External links
- **What it does:** the link open choice still applies.
- **Rules and edge cases:**
  1. In app or browser follows the open in setting, tested.
  2. Tests cover each, tested.
  3. Preview shows each, tested.
  4. No data is sent by the warning, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** HNR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Open in choice behavior (unit tests).
  - [ ] Open in choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### HNR-005 Reset

- **Parent / sub-features:** Settings -> Privacy -> External links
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
- **Repo placement:** Settings -> Privacy; links.
- **Dependencies:** HNR-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
